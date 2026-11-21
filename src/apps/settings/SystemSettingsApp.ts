import { BaseApp } from '../../core/app-framework/BaseApp';
import { AppContext } from '../../types/os.types';

export class SystemSettingsApp extends BaseApp {
  private timer: number | null = null;
  private cpuStat!: HTMLElement;
  private ramStat!: HTMLElement;
  private uptimeStat!: HTMLElement;
  private startTime = Date.now();

  constructor(ctx: AppContext) {
    super(ctx);
  }

  public init(): void {}

  public mount(parent: HTMLElement): void {
    const wrapper = document.createElement('div');
    wrapper.className = 'app-settings';

    const current = this.ctx.settings.get();

    // Section: Appearance
    const secAppearance = document.createElement('div');
    secAppearance.className = 'os-settings-section';
    const hAppearance = document.createElement('h3');
    hAppearance.textContent = 'Appearance';

    const lblTheme = document.createElement('label');
    lblTheme.className = 'os-settings-field';
    const spanTheme = document.createElement('span');
    spanTheme.textContent = 'Theme Mode';
    const selTheme = document.createElement('select');
    selTheme.id = 'theme-select';

    const optDark = document.createElement('option');
    optDark.value = 'dark';
    optDark.textContent = 'Dark Mode';
    optDark.selected = current.theme === 'dark';

    const optLight = document.createElement('option');
    optLight.value = 'light';
    optLight.textContent = 'Light Mode';
    optLight.selected = current.theme === 'light';

    selTheme.append(optDark, optLight);
    selTheme.onchange = () => this.ctx.settings.update({ theme: selTheme.value as any });
    lblTheme.append(spanTheme, selTheme);

    const lblBlur = document.createElement('label');
    lblBlur.className = 'os-settings-field';
    const spanBlur = document.createElement('span');
    spanBlur.textContent = 'Glass Blur (px)';
    const inputBlur = document.createElement('input');
    inputBlur.type = 'range';
    inputBlur.id = 'blur-slider';
    inputBlur.min = '4';
    inputBlur.max = '32';
    inputBlur.value = `${current.blurPx}`;
    inputBlur.oninput = () => this.ctx.settings.update({ blurPx: parseInt(inputBlur.value, 10) });
    lblBlur.append(spanBlur, inputBlur);

    const lblOpacity = document.createElement('label');
    lblOpacity.className = 'os-settings-field';
    const spanOpacity = document.createElement('span');
    spanOpacity.textContent = 'Window Opacity';
    const inputOpacity = document.createElement('input');
    inputOpacity.type = 'range';
    inputOpacity.id = 'opacity-slider';
    inputOpacity.min = '0.4';
    inputOpacity.max = '1';
    inputOpacity.step = '0.05';
    inputOpacity.value = `${current.transparency}`;
    inputOpacity.oninput = () => this.ctx.settings.update({ transparency: parseFloat(inputOpacity.value) });
    lblOpacity.append(spanOpacity, inputOpacity);

    secAppearance.append(hAppearance, lblTheme, lblBlur, lblOpacity);

    // Section: Wallpaper Presets
    const secWallpaper = document.createElement('div');
    secWallpaper.className = 'os-settings-section';
    const hWallpaper = document.createElement('h3');
    hWallpaper.textContent = 'Wallpaper Presets';

    const selWallpaper = document.createElement('select');
    selWallpaper.id = 'wallpaper-select';

    const presets = [
      { id: 'temple-night', label: 'Temple Night (Synthwave)' },
      { id: 'deep-space', label: 'Deep Space Nebula' },
      { id: 'cyber-grid', label: 'Cybernetic Wireframe' },
    ];

    for (const p of presets) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      opt.selected = current.wallpaperPreset === p.id;
      selWallpaper.appendChild(opt);
    }
    selWallpaper.onchange = () => this.ctx.settings.update({ wallpaperPreset: selWallpaper.value });
    secWallpaper.append(hWallpaper, selWallpaper);

    // Section: Metrics
    const secMetrics = document.createElement('div');
    secMetrics.className = 'os-settings-section';
    const hMetrics = document.createElement('h3');
    hMetrics.textContent = 'System Metrics';

    const statsContainer = document.createElement('div');
    statsContainer.className = 'os-settings-stats';

    this.cpuStat = document.createElement('strong');
    this.cpuStat.textContent = '0%';
    const divCpu = document.createElement('div');
    divCpu.append('CPU Usage: ', this.cpuStat);

    this.ramStat = document.createElement('strong');
    this.ramStat.textContent = '0 MB';
    const divRam = document.createElement('div');
    divRam.append('RAM Allocation: ', this.ramStat);

    this.uptimeStat = document.createElement('strong');
    this.uptimeStat.textContent = '0s';
    const divUptime = document.createElement('div');
    divUptime.append('Kernel Uptime: ', this.uptimeStat);

    statsContainer.append(divCpu, divRam, divUptime);
    secMetrics.append(hMetrics, statsContainer);

    wrapper.append(secAppearance, secWallpaper, secMetrics);
    parent.appendChild(wrapper);
    this.rootElement = wrapper;

    this.startMetricsTimer();
  }

  private startMetricsTimer(): void {
    this.timer = window.setInterval(() => {
      const cpu = Math.floor(12 + Math.random() * 18);
      const ram = Math.floor(340 + Math.random() * 45);
      const uptimeSec = Math.floor((Date.now() - this.startTime) / 1000);

      if (this.cpuStat) this.cpuStat.textContent = `${cpu}%`;
      if (this.ramStat) this.ramStat.textContent = `${ram} MB`;
      if (this.uptimeStat) this.uptimeStat.textContent = `${uptimeSec}s`;
    }, 1200);
  }

  public override destroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    super.destroy();
  }
}

