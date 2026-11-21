import { IEventBus, ISettingsStore, IStorageService, SettingsSchema } from '../types/os.types';

export const DEFAULT_SETTINGS: SettingsSchema = {
  theme: 'dark',
  blurPx: 16,
  transparency: 0.75,
  wallpaperPreset: 'temple-night',
  audioMuted: false,
  doNotDisturb: false,
};

export class SettingsStore implements ISettingsStore {
  private current: SettingsSchema;

  constructor(
    private readonly storage: IStorageService,
    private readonly events: IEventBus
  ) {
    this.current = this.storage.get<SettingsSchema>('settings', DEFAULT_SETTINGS);
    this.applyToDOM(this.current);
  }

  public get(): SettingsSchema {
    return { ...this.current };
  }

  public update(partial: Partial<SettingsSchema>): void {
    this.current = { ...this.current, ...partial };
    this.storage.set('settings', this.current);
    this.applyToDOM(this.current);
    this.events.emit('settings:changed', { settings: { ...this.current } });
    if (partial.wallpaperPreset) {
      this.events.emit('wallpaper:preset', { preset: partial.wallpaperPreset });
    }
  }

  private applyToDOM(s: SettingsSchema): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-theme', s.theme);
    root.style.setProperty('--os-glass-blur', `${s.blurPx}px`);
    root.style.setProperty('--os-glass-alpha', `${s.transparency}`);
  }
}

