import { IEventBus } from '../../types/os.types';

export class SystemTray {
  public readonly element: HTMLElement;
  private readonly clockEl: HTMLElement;
  private readonly batteryEl: HTMLElement;
  private timer: number | null = null;

  constructor(_events: IEventBus) {
    this.element = document.createElement('div');
    this.element.className = 'os-tray-container';

    this.batteryEl = document.createElement('span');
    this.batteryEl.className = 'os-tray-item os-tray-battery';
    this.batteryEl.textContent = '⚡ --%';

    this.clockEl = document.createElement('span');
    this.clockEl.className = 'os-tray-item os-tray-clock';

    this.element.append(this.batteryEl, this.clockEl);
    this.initClock();
    this.initBattery();
  }

  private initClock(): void {
    const update = () => {
      const now = new Date();
      this.clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    update();
    this.timer = window.setInterval(update, 1000);
  }

  private initBattery(): void {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const update = () => {
          const level = Math.round(battery.level * 100);
          this.batteryEl.textContent = `${battery.charging ? '⚡' : '🔋'} ${level}%`;
        };
        update();
        battery.addEventListener('levelchange', update);
        battery.addEventListener('chargingchange', update);
      }).catch(() => {
        this.batteryEl.textContent = 'AC';
      });
    } else {
      this.batteryEl.textContent = 'AC';
    }
  }

  public destroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

