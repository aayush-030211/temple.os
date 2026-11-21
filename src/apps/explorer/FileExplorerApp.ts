import { BaseApp } from '../../core/app-framework/BaseApp';
import { AppContext, VFSNode } from '../../types/os.types';

export class FileExplorerApp extends BaseApp {
  private currentPath = '/home/user';
  private history: string[] = ['/home/user'];
  private historyIndex = 0;
  private breadcrumbsEl!: HTMLElement;
  private mainPane!: HTMLElement;
  private unwatchVFS: (() => void) | null = null;

  constructor(ctx: AppContext) {
    super(ctx);
  }

  public init(): void {
    this.unwatchVFS = this.ctx.events.on('vfs:changed', () => this.refresh());
  }

  public mount(parent: HTMLElement): void {
    const wrapper = document.createElement('div');
    wrapper.className = 'app-explorer';

    const toolbar = document.createElement('div');
    toolbar.className = 'os-explorer-toolbar';

    const navButtons = document.createElement('div');
    navButtons.className = 'os-explorer-nav';

    const backBtn = document.createElement('button');
    backBtn.textContent = '←';
    backBtn.title = 'Back';
    backBtn.onclick = () => this.goBack();

    const forwardBtn = document.createElement('button');
    forwardBtn.textContent = '→';
    forwardBtn.title = 'Forward';
    forwardBtn.onclick = () => this.goForward();

    const upBtn = document.createElement('button');
    upBtn.textContent = '↑';
    upBtn.title = 'Up';
    upBtn.onclick = () => this.goUp();

    navButtons.append(backBtn, forwardBtn, upBtn);

    this.breadcrumbsEl = document.createElement('div');
    this.breadcrumbsEl.className = 'os-explorer-breadcrumbs';

    toolbar.append(navButtons, this.breadcrumbsEl);

    const body = document.createElement('div');
    body.className = 'os-explorer-body';

    const sidebar = document.createElement('div');
    sidebar.className = 'os-explorer-sidebar';
    this.renderSidebar(sidebar);

    this.mainPane = document.createElement('div');
    this.mainPane.className = 'os-explorer-grid';

    body.append(sidebar, this.mainPane);
    wrapper.append(toolbar, body);
    parent.appendChild(wrapper);
    this.rootElement = wrapper;

    this.render();
  }

  private renderSidebar(sidebar: HTMLElement): void {
    const bookmarks = [
      { name: 'Desktop', path: '/home/user/desktop', icon: '🖥️' },
      { name: 'Documents', path: '/home/user/documents', icon: '📄' },
      { name: 'Downloads', path: '/home/user/downloads', icon: '📥' },
    ];

    const label = document.createElement('div');
    label.className = 'os-explorer-sidebar-title';
    label.textContent = 'FAVORITES';
    sidebar.appendChild(label);

    for (const b of bookmarks) {
      const item = document.createElement('div');
      item.className = 'os-explorer-sidebar-item';
      item.textContent = `${b.icon} ${b.name}`;
      item.onclick = () => this.navigateTo(b.path);
      sidebar.appendChild(item);
    }
  }

  private navigateTo(pathStr: string): void {
    const norm = this.ctx.vfs.normalize(pathStr);
    if (this.currentPath === norm) return;
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(norm);
    this.historyIndex++;
    this.currentPath = norm;
    this.render();
  }

  private goBack(): void {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.currentPath = this.history[this.historyIndex];
      this.render();
    }
  }

  private goForward(): void {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.currentPath = this.history[this.historyIndex];
      this.render();
    }
  }

  private goUp(): void {
    const parentPath = this.ctx.vfs.join(this.currentPath, '..');
    this.navigateTo(parentPath);
  }

  private refresh(): void {
    this.render();
  }

  private render(): void {
    this.breadcrumbsEl.textContent = this.currentPath;
    this.mainPane.textContent = '';

    const nodes = this.ctx.vfs.list(this.currentPath);
    if (nodes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'os-explorer-empty';
      empty.textContent = 'Folder is empty';
      this.mainPane.appendChild(empty);
      return;
    }

    for (const node of nodes) {
      const card = document.createElement('div');
      card.className = 'os-explorer-card';

      const icon = document.createElement('div');
      icon.className = 'os-explorer-icon';
      icon.textContent = node.type === 'directory' ? '📁' : this.getFileIcon(node.name);

      const label = document.createElement('div');
      label.className = 'os-explorer-label';
      label.textContent = node.name;

      card.append(icon, label);

      card.addEventListener('dblclick', () => {
        if (node.type === 'directory') {
          this.navigateTo(node.path);
        } else {
          this.openFile(node);
        }
      });

      this.mainPane.appendChild(card);
    }
  }

  private getFileIcon(name: string): string {
    if (name.endsWith('.txt') || name.endsWith('.md')) return '📄';
    if (name.endsWith('.js') || name.endsWith('.ts')) return '📜';
    if (name.endsWith('.mp3') || name.endsWith('.wav')) return '🎵';
    return '📎';
  }

  private openFile(node: VFSNode): void {
    if (node.name.match(/\.(txt|md|js|json)$/)) {
      this.ctx.wm.create('editor');
    } else if (node.name.match(/\.(mp3|wav|ogg)$/)) {
      this.ctx.wm.create('media');
    }
  }

  public override destroy(): void {
    if (this.unwatchVFS) this.unwatchVFS();
    super.destroy();
  }
}

