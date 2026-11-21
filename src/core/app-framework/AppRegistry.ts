import { AppContext, AppManifest, IEventBus, ISettingsStore, IStorageService, IVirtualFS, IWindowManager } from '../../types/os.types';
import { BaseApp } from './BaseApp';

export type AppFactory = (ctx: AppContext) => BaseApp;

export interface RegisteredApp {
  manifest: AppManifest;
  loader: () => Promise<AppFactory> | AppFactory;
}

export class AppRegistry {
  private readonly registry = new Map<string, RegisteredApp>();
  private readonly instances = new Map<string, { app: BaseApp; windowId: string }>();

  constructor(
    private readonly vfs: IVirtualFS,
    private readonly settings: ISettingsStore,
    private readonly events: IEventBus,
    private readonly storage: IStorageService,
    private readonly wm: IWindowManager
  ) {
    this.events.on('window:closed', ({ windowId }) => {
      for (const [key, inst] of this.instances.entries()) {
        if (inst.windowId === windowId) {
          inst.app.destroy();
          this.instances.delete(key);
          break;
        }
      }
    });
  }

  public register(manifest: AppManifest, loader: () => Promise<AppFactory> | AppFactory): void {
    this.registry.set(manifest.id, { manifest, loader });
  }

  public get(id: string): RegisteredApp | undefined {
    return this.registry.get(id);
  }

  public list(): AppManifest[] {
    return Array.from(this.registry.values()).map((r) => r.manifest);
  }

  public async launch(appId: string, _launchArgs?: any): Promise<void> {
    const reg = this.registry.get(appId);
    if (!reg) {
      console.error(`[AppRegistry] Unrecognized application ID: ${appId}`);
      return;
    }

    if (reg.manifest.singleInstance) {
      for (const [key, inst] of this.instances.entries()) {
        if (key.startsWith(`${appId}:`)) {
          this.wm.focus(inst.windowId);
          return;
        }
      }
    }

    const winState = this.wm.create(appId, {
      title: reg.manifest.title,
      icon: reg.manifest.icon,
      defaultSize: reg.manifest.defaultSize,
      minSize: reg.manifest.minSize,
      singleInstance: reg.manifest.singleInstance,
    });

    const ctx: AppContext = {
      windowId: winState.id,
      vfs: this.vfs,
      settings: this.settings,
      events: this.events,
      storage: this.storage,
      wm: this.wm,
      close: () => this.wm.close(winState.id),
      setTitle: (title) => {
        const win = (this.wm as any).getWindowElement?.(winState.id);
        win?.setTitle(title);
      },
    };

    try {
      const loaded = await reg.loader();
      const factory = typeof loaded === 'function' ? loaded : (loaded as any).default;
      const app = factory(ctx);

      await app.init();
      const winInstance = (this.wm as any).getWindowElement(winState.id);
      if (winInstance) {
        app.mount(winInstance.contentContainer);
        this.instances.set(`${appId}:${winState.id}`, { app, windowId: winState.id });
      }
    } catch (err) {
      console.error(`[AppRegistry] Failed to initialize app "${appId}":`, err);
      this.wm.close(winState.id);
    }
  }
}

