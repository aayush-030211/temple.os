import { Rect, Size, WindowOptions, WindowState } from '../../types/os.types';

export class OSWindow {
  public readonly element: HTMLElement;
  public readonly contentContainer: HTMLElement;
  private readonly titleBar: HTMLElement;
  private readonly titleElement: HTMLElement;
  private readonly abortController = new AbortController();

  public state: WindowState;
  private readonly minSize: Size;
  private isPointerDown = false;
  private isResizing = false;
  private resizeDirection = '';
  private startPointer = { x: 0, y: 0 };
  private startRect: Rect = { x: 0, y: 0, width: 0, height: 0 };
  private rafId: number | null = null;
  private targetRect: Rect = { x: 0, y: 0, width: 0, height: 0 };

  constructor(
    public readonly id: string,
    public readonly appId: string,
    private readonly options: WindowOptions,
    private readonly callbacks: {
      onFocus: (id: string) => void;
      onMinimize: (id: string) => void;
      onToggleMaximize: (id: string) => void;
      onClose: (id: string) => void;
    }
  ) {
    this.minSize = options.minSize ?? { width: 320, height: 200 };
    const defaultPos = options.defaultPosition ?? { x: 80, y: 60 };
    const defaultSize = options.defaultSize ?? { width: 640, height: 420 };

    this.state = {
      id,
      appId,
      title: options.title,
      position: { ...defaultPos },
      size: { ...defaultSize },
      zIndex: 100,
      status: 'normal',
      isFocused: false,
    };

    this.element = document.createElement('div');
    this.element.className = 'os-window';
    this.element.id = `win-${id}`;
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'false');
    this.element.setAttribute('aria-labelledby', `title-${id}`);

    this.titleBar = document.createElement('div');
    this.titleBar.className = 'os-window-titlebar';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'os-window-titlegroup';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'os-window-icon';
    iconSpan.textContent = options.icon ?? '🗂️';

    this.titleElement = document.createElement('span');
    this.titleElement.id = `title-${id}`;
    this.titleElement.className = 'os-window-title';
    this.titleElement.textContent = this.state.title;

    titleGroup.append(iconSpan, this.titleElement);

    const controls = document.createElement('div');
    controls.className = 'os-window-controls';

    const minBtn = document.createElement('button');
    minBtn.className = 'os-window-btn os-window-btn-minimize';
    minBtn.title = 'Minimize';
    minBtn.setAttribute('aria-label', 'Minimize window');

    const maxBtn = document.createElement('button');
    maxBtn.className = 'os-window-btn os-window-btn-maximize';
    maxBtn.title = 'Maximize';
    maxBtn.setAttribute('aria-label', 'Maximize window');

    const closeBtn = document.createElement('button');
    closeBtn.className = 'os-window-btn os-window-btn-close';
    closeBtn.title = 'Close';
    closeBtn.setAttribute('aria-label', 'Close window');

    controls.append(minBtn, maxBtn, closeBtn);
    this.titleBar.append(titleGroup, controls);

    this.contentContainer = document.createElement('div');
    this.contentContainer.className = 'os-window-content';

    this.element.append(this.titleBar, this.contentContainer);

    if (this.options.resizable !== false) {
      this.attachResizeHandles();
    }

    this.bindEvents(minBtn, maxBtn, closeBtn);
    this.applyTransform();
  }

  public setTitle(newTitle: string): void {
    this.state.title = newTitle;
    this.titleElement.textContent = newTitle;
  }

  public setFocused(focused: boolean): void {
    this.state.isFocused = focused;
    if (focused) {
      this.element.classList.add('os-focused');
    } else {
      this.element.classList.remove('os-focused');
    }
  }

  public setZIndex(zIndex: number): void {
    this.state.zIndex = zIndex;
    this.element.style.zIndex = `${zIndex}`;
  }

  public applyTransform(): void {
    const { x, y } = this.state.position;
    const { width, height } = this.state.size;
    this.element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.element.style.width = `${width}px`;
    this.element.style.height = `${height}px`;
  }

  private attachResizeHandles(): void {
    const directions = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    for (const dir of directions) {
      const handle = document.createElement('div');
      handle.className = `os-resize-handle os-resize-${dir}`;
      handle.dataset.direction = dir;
      this.element.appendChild(handle);
    }
  }

  private bindEvents(minBtn: HTMLButtonElement, maxBtn: HTMLButtonElement, closeBtn: HTMLButtonElement): void {
    const signal = this.abortController.signal;

    this.element.addEventListener('pointerdown', () => this.callbacks.onFocus(this.id), { signal });

    minBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onMinimize(this.id);
    }, { signal });

    maxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleMaximize(this.id);
    }, { signal });

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose(this.id);
    }, { signal });

    this.titleBar.addEventListener('dblclick', () => {
      this.callbacks.onToggleMaximize(this.id);
    }, { signal });

    this.titleBar.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.os-window-btn')) return;
      if (this.state.status === 'maximized') return;

      this.isPointerDown = true;
      this.isResizing = false;
      this.startPointer = { x: e.clientX, y: e.clientY };
      this.startRect = {
        x: this.state.position.x,
        y: this.state.position.y,
        width: this.state.size.width,
        height: this.state.size.height,
      };
      this.targetRect = { ...this.startRect };
      this.titleBar.setPointerCapture(e.pointerId);
    }, { signal });

    this.titleBar.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown || this.isResizing) return;
      const dx = e.clientX - this.startPointer.x;
      const dy = e.clientY - this.startPointer.y;

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      const clampedX = Math.max(0, Math.min(this.startRect.x + dx, viewportWidth - 64));
      const clampedY = Math.max(0, Math.min(this.startRect.y + dy, viewportHeight - 40));

      this.targetRect.x = clampedX;
      this.targetRect.y = clampedY;
      this.scheduleTransform();
    }, { signal });

    const endDrag = (e: PointerEvent) => {
      if (!this.isPointerDown || this.isResizing) return;
      this.isPointerDown = false;
      try {
        if (this.titleBar.hasPointerCapture(e.pointerId)) {
          this.titleBar.releasePointerCapture(e.pointerId);
        }
      } catch {}
      this.commitTransform();
    };

    this.titleBar.addEventListener('pointerup', endDrag, { signal });
    this.titleBar.addEventListener('pointercancel', endDrag, { signal });

    this.element.addEventListener('pointerdown', (e) => {
      const handle = (e.target as HTMLElement).closest('.os-resize-handle') as HTMLElement;
      if (!handle || this.state.status === 'maximized') return;

      this.isPointerDown = true;
      this.isResizing = true;
      this.resizeDirection = handle.dataset.direction || '';
      this.startPointer = { x: e.clientX, y: e.clientY };
      this.startRect = {
        x: this.state.position.x,
        y: this.state.position.y,
        width: this.state.size.width,
        height: this.state.size.height,
      };
      this.targetRect = { ...this.startRect };
      handle.setPointerCapture(e.pointerId);
      e.stopPropagation();
    }, { signal });

    this.element.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown || !this.isResizing) return;
      const dx = e.clientX - this.startPointer.x;
      const dy = e.clientY - this.startPointer.y;
      this.calculateResize(dx, dy);
      this.scheduleTransform();
    }, { signal });

    const endResize = (e: PointerEvent) => {
      if (!this.isPointerDown || !this.isResizing) return;
      this.isPointerDown = false;
      this.isResizing = false;
      const handle = (e.target as HTMLElement).closest('.os-resize-handle') as HTMLElement;
      if (handle) {
        try {
          if (handle.hasPointerCapture(e.pointerId)) {
            handle.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }
      this.commitTransform();
    };

    this.element.addEventListener('pointerup', endResize, { signal });
    this.element.addEventListener('pointercancel', endResize, { signal });
  }

  private calculateResize(dx: number, dy: number): void {
    const dir = this.resizeDirection;
    let { x, y, width, height } = this.startRect;
    const minW = this.minSize.width;
    const minH = this.minSize.height;

    if (dir.includes('e')) {
      width = Math.max(minW, width + dx);
    }
    if (dir.includes('s')) {
      height = Math.max(minH, height + dy);
    }
    if (dir.includes('w')) {
      const maxW = x + width;
      const potentialW = width - dx;
      if (potentialW >= minW) {
        x += dx;
        width = potentialW;
      } else {
        x = maxW - minW;
        width = minW;
      }
    }
    if (dir.includes('n')) {
      const maxH = y + height;
      const potentialH = height - dy;
      if (potentialH >= minH) {
        y += dy;
        height = potentialH;
      } else {
        y = maxH - minH;
        height = minH;
      }
    }

    this.targetRect = { x, y, width, height };
  }

  private scheduleTransform(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.state.position.x = this.targetRect.x;
      this.state.position.y = this.targetRect.y;
      this.state.size.width = this.targetRect.width;
      this.state.size.height = this.targetRect.height;
      this.applyTransform();
      this.rafId = null;
    });
  }

  private commitTransform(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.state.position.x = this.targetRect.x;
    this.state.position.y = this.targetRect.y;
    this.state.size.width = this.targetRect.width;
    this.state.size.height = this.targetRect.height;
    this.applyTransform();
  }

  public animateMinimize(dockRect: DOMRect | null, onComplete: () => void): void {
    this.state.status = 'minimized';
    if (!dockRect || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      this.element.style.display = 'none';
      onComplete();
      return;
    }

    const targetX = dockRect.left + dockRect.width / 2 - this.state.size.width / 2;
    const targetY = dockRect.top - this.state.size.height / 2;

    this.element.style.transition = 'transform 260ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 260ms ease';
    this.element.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(0.18)`;
    this.element.style.opacity = '0';

    const onEnd = () => {
      this.element.removeEventListener('transitionend', onEnd);
      this.element.style.display = 'none';
      this.element.style.transition = '';
      onComplete();
    };

    this.element.addEventListener('transitionend', onEnd);
    setTimeout(onEnd, 300);
  }

  public animateRestore(onComplete: () => void): void {
    this.state.status = 'normal';
    this.element.style.display = 'flex';

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.applyTransform();
      this.element.style.opacity = '1';
      onComplete();
      return;
    }

    this.element.style.opacity = '0';
    this.element.style.transform = `translate3d(${this.state.position.x}px, ${this.state.position.y + 24}px, 0) scale(0.95)`;

    requestAnimationFrame(() => {
      this.element.style.transition = 'transform 220ms cubic-bezier(0.1, 0.9, 0.2, 1), opacity 220ms ease';
      this.applyTransform();
      this.element.style.opacity = '1';

      const onEnd = () => {
        this.element.removeEventListener('transitionend', onEnd);
        this.element.style.transition = '';
        onComplete();
      };
      this.element.addEventListener('transitionend', onEnd);
      setTimeout(onEnd, 260);
    });
  }

  public destroy(): void {
    this.abortController.abort();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.element.remove();
  }
}

