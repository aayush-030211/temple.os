import { AppRegistry } from '../../core/app-framework/AppRegistry';
import { IEventBus, IWindowManager } from '../../types/os.types';
import { StartMenu } from './StartMenu';
import { SystemTray } from './SystemTray';

export class Dock {
  public readonly element: HTMLElement;
  private readonly iconMap = new Map<string, HTMLElement>();
  private startMenu: StartMenu;
  private tray: SystemTray;

  constructor(
    private readonly container: HTMLElement,
    private readonly wm: IWindowManager,
    private readonly registry: AppRegistry,
    private readonly events: IEventBus
  ) {
    this.element = document.createElement('div');
    this.element.className = 'os-dock-container';

    this.startMenu = new StartMenu(this.registry, (appId) => this.registry.launch(appId));
    this.tray = new SystemTray(this.events);

    this.render();
    this.bindEvents();
    this.container.appendChild(this.startMenu.element);
    this.container.appendChild(this.element);

    this.wm.setDockBoundsProvider((appId) => this.getIconRect(appId));
  }

  public getIconRect(appId: string): DOMRect | null {
    const el = this.iconMap.get(appId);
    return el ? el.getBoundingClientRect() : null;
  }

  private render(): void {
    this.element.textContent = '';

    const launcherBtn = document.createElement('button');
    launcherBtn.className = 'os-dock-item os-dock-launcher';
    launcherBtn.textContent = '⚡';
    launcherBtn.title = 'Start Launcher';
    launcherBtn.onclick = (e) => {
      e.stopPropagation();
      this.startMenu.toggle();
    };

    const separator = document.createElement('div');
    separator.className = 'os-dock-separator';

    const appsContainer = document.createElement('div');
    appsContainer.className = 'os-dock-apps';

    const manifests = this.registry.list().filter((m) => m.pinned);
    for (const manifest of manifests) {
      const item = document.createElement('button');
      item.className = 'os-dock-item';
      item.dataset.appId = manifest.id;
      item.title = manifest.title;

      const iconSpan = document.createElement('span');
      iconSpan.className = 'os-dock-icon';
      iconSpan.textContent = manifest.icon;

      const indicator = document.createElement('div');
      indicator.className = 'os-dock-indicator';

      item.append(iconSpan, indicator);
      item.onclick = () => this.handleDockItemClick(manifest.id);

      this.iconMap.set(manifest.id, item);
      appsContainer.appendChild(item);
    }

    this.element.append(launcherBtn, separator, appsContainer, this.tray.element);
  }

  private handleDockItemClick(appId: string): void {
    const openWins = this.wm.list().filter((w) => w.appId === appId);
    if (openWins.length === 0) {
      this.registry.launch(appId);
      return;
    }

    const focusedWin = openWins.find((w) => w.isFocused);
    if (focusedWin) {
      this.wm.minimize(focusedWin.id);
    } else {
      const target = openWins[0];
      if (target.status === 'minimized') {
        this.wm.restore(target.id);
      } else {
        this.wm.focus(target.id);
      }
    }
  }

  private bindEvents(): void {
    const updateIndicators = () => {
      const list = this.wm.list();
      for (const [appId, el] of this.iconMap.entries()) {
        const count = list.filter((w) => w.appId === appId).length;
        if (count > 0) {
          el.classList.add('os-has-instance');
        } else {
          el.classList.remove('os-has-instance');
        }
      }
    };

    this.events.on('window:opened', updateIndicators);
    this.events.on('window:closed', updateIndicators);
    this.events.on('window:minimized', updateIndicators);
    this.events.on('window:restored', updateIndicators);
  }
}

