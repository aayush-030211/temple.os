import { IEventBus, IWindowManager, WindowOptions, WindowState } from '../../types/os.types';
import { OSWindow } from './OSWindow';

export class WindowManager implements IWindowManager {
  private readonly windows = new Map<string, OSWindow>();
  private readonly stack: string[] = [];
  private getDockBounds: ((appId: string) => DOMRect | null) | null = null;
  private idCounter = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly events: IEventBus
  ) {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.handleViewportResize());
    }
  }

  public setDockBoundsProvider(provider: (appId: string) => DOMRect | null): void {
    this.getDockBounds = provider;
  }

  public create(appId: string, options: Partial<WindowOptions> = {}): WindowState {
    const id = `w_${appId}_${++this.idCounter}_${Date.now()}`;
    const fullOptions: WindowOptions = {
      appId,
      title: options.title ?? appId.toUpperCase(),
      icon: options.icon ?? '🗂️',
      defaultPosition: options.defaultPosition ?? this.computeCascadedPosition(),
      defaultSize: options.defaultSize ?? { width: 680, height: 440 },
      minSize: options.minSize ?? { width: 320, height: 200 },
      resizable: options.resizable ?? true,
    };

    const win = new OSWindow(id, appId, fullOptions, {
      onFocus: (winId) => this.focus(winId),
      onMinimize: (winId) => this.minimize(winId),
      onToggleMaximize: (winId) => this.toggleMaximize(winId),
      onClose: (winId) => this.close(winId),
    });

    this.windows.set(id, win);
    this.stack.push(id);
    this.container.appendChild(win.element);
    this.rebalanceZStack();
    this.focus(id);

    this.events.emit('window:opened', { windowId: id, appId });
    return { ...win.state };
  }

  public focus(id: string): void {
    const win = this.windows.get(id);
    if (!win) return;

    if (win.state.status === 'minimized') {
      this.restore(id);
      return;
    }

    const idx = this.stack.indexOf(id);
    if (idx !== -1) {
      this.stack.splice(idx, 1);
      this.stack.push(id);
    }

    this.rebalanceZStack();
    for (const [wId, w] of this.windows.entries()) {
      w.setFocused(wId === id);
    }
    this.events.emit('window:focused', { windowId: id, appId: win.appId });
  }

  public minimize(id: string): void {
    const win = this.windows.get(id);
    if (!win || win.state.status === 'minimized') return;

    const dockRect = this.getDockBounds ? this.getDockBounds(win.appId) : null;
    win.animateMinimize(dockRect, () => {
      this.events.emit('window:minimized', { windowId: id });
      this.focusFallback();
    });
  }

  public restore(id: string): void {
    const win = this.windows.get(id);
    if (!win || win.state.status !== 'minimized') return;

    win.animateRestore(() => {
      this.focus(id);
      this.events.emit('window:restored', { windowId: id });
    });
  }

  public toggleMaximize(id: string): void {
    const win = this.windows.get(id);
    if (!win) return;

    if (win.state.status === 'maximized') {
      if (win.state.restoreRect) {
        win.state.position = { ...win.state.restoreRect };
        win.state.size = {
          width: win.state.restoreRect.width,
          height: win.state.restoreRect.height,
        };
      }
      win.state.status = 'normal';
      win.element.classList.remove('os-maximized');
      win.applyTransform();
      this.events.emit('window:restored', { windowId: id });
    } else {
      win.state.restoreRect = {
        x: win.state.position.x,
        y: win.state.position.y,
        width: win.state.size.width,
        height: win.state.size.height,
      };
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
      win.state.position = { x: 0, y: 0 };
      win.state.size = {
        width: vw,
        height: Math.max(300, vh - 64),
      };
      win.state.status = 'maximized';
      win.element.classList.add('os-maximized');
      win.applyTransform();
      this.events.emit('window:maximized', { windowId: id });
    }
  }

  public close(id: string): void {
    const win = this.windows.get(id);
    if (!win) return;

    win.element.style.transition = 'opacity 160ms ease, transform 160ms ease';
    win.element.style.opacity = '0';
    win.element.style.transform += ' scale(0.92)';

    const teardown = () => {
      win.destroy();
      this.windows.delete(id);
      const idx = this.stack.indexOf(id);
      if (idx !== -1) {
        this.stack.splice(idx, 1);
      }
      this.events.emit('window:closed', { windowId: id, appId: win.appId });
      this.focusFallback();
    };

    setTimeout(teardown, 160);
  }

  public cycleFocus(): void {
    const candidates = this.stack.filter((id) => {
      const w = this.windows.get(id);
      return w && w.state.status !== 'minimized';
    });
    if (candidates.length <= 1) return;
    const nextId = candidates[0];
    this.focus(nextId);
  }

  public getState(id: string): WindowState | undefined {
    const win = this.windows.get(id);
    return win ? { ...win.state } : undefined;
  }

  public list(): WindowState[] {
    return Array.from(this.windows.values()).map((w) => ({ ...w.state }));
  }

  public getWindowElement(id: string): OSWindow | undefined {
    return this.windows.get(id);
  }

  private focusFallback(): void {
    const topId = this.stack
      .slice()
      .reverse()
      .find((id) => {
        const w = this.windows.get(id);
        return w && w.state.status !== 'minimized';
      });

    if (topId) {
      this.focus(topId);
    }
  }

  private rebalanceZStack(): void {
    const baseZ = 100;
    this.stack.forEach((winId, index) => {
      const win = this.windows.get(winId);
      if (win) {
        win.setZIndex(baseZ + index);
      }
    });
  }

  private computeCascadedPosition(): { x: number; y: number } {
    const offset = (this.windows.size % 8) * 28;
    return {
      x: 70 + offset,
      y: 40 + offset,
    };
  }

  private handleViewportResize(): void {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    for (const win of this.windows.values()) {
      if (win.state.status === 'maximized') {
        win.state.size = { width: vw, height: Math.max(300, vh - 64) };
        win.applyTransform();
      } else {
        const clampedX = Math.max(0, Math.min(win.state.position.x, vw - 64));
        const clampedY = Math.max(0, Math.min(win.state.position.y, vh - 40));
        win.state.position.x = clampedX;
        win.state.position.y = clampedY;
        win.applyTransform();
      }
    }
  }
}

