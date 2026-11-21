import { AppRegistry } from '../../core/app-framework/AppRegistry';

export class StartMenu {
  public readonly element: HTMLElement;
  private readonly searchInput: HTMLInputElement;
  private readonly gridEl: HTMLElement;
  private isOpen = false;

  constructor(
    private readonly registry: AppRegistry,
    private readonly onLaunch: (appId: string) => void
  ) {
    this.element = document.createElement('div');
    this.element.className = 'os-start-menu os-hidden';

    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.className = 'os-start-search';
    this.searchInput.placeholder = 'Search apps...';

    this.gridEl = document.createElement('div');
    this.gridEl.className = 'os-start-grid';

    this.element.append(this.searchInput, this.gridEl);
    this.bindEvents();
    this.renderGrid();
  }

  public toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  public open(): void {
    this.isOpen = true;
    this.element.classList.remove('os-hidden');
    this.searchInput.value = '';
    this.renderGrid();
    setTimeout(() => this.searchInput.focus(), 50);
  }

  public close(): void {
    this.isOpen = false;
    this.element.classList.add('os-hidden');
  }

  private bindEvents(): void {
    this.searchInput.addEventListener('input', () => {
      this.renderGrid(this.searchInput.value.trim().toLowerCase());
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('pointerdown', (e) => {
        if (!this.isOpen) return;
        if (!this.element.contains(e.target as Node) && !(e.target as HTMLElement).closest('.os-dock-launcher')) {
          this.close();
        }
      });
    }
  }

  private renderGrid(filter = ''): void {
    this.gridEl.textContent = '';
    const apps = this.registry.list().filter((a) => a.title.toLowerCase().includes(filter));

    for (const app of apps) {
      const card = document.createElement('button');
      card.className = 'os-start-card';

      const icon = document.createElement('span');
      icon.className = 'os-start-icon';
      icon.textContent = app.icon;

      const title = document.createElement('span');
      title.className = 'os-start-title';
      title.textContent = app.title;

      card.append(icon, title);
      card.onclick = () => {
        this.onLaunch(app.id);
        this.close();
      };

      this.gridEl.appendChild(card);
    }
  }
}

