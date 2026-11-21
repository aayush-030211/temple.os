import { AppRegistry } from '../core/app-framework/AppRegistry';
import { WindowManager } from '../core/window-management/WindowManager';
import { EventBus } from '../services/EventBus';
import { SettingsStore } from '../services/SettingsStore';
import { StorageService } from '../services/StorageService';
import { VirtualFS } from '../services/VirtualFS';
import { Dock } from '../ui/dock-and-tray/Dock';
import { WallpaperAdapter } from '../types/os.types';

import { TerminalApp } from '../apps/terminal/TerminalApp';
import { TextEditorApp } from '../apps/editor/TextEditorApp';
import { FileExplorerApp } from '../apps/explorer/FileExplorerApp';
import { MediaPlayerApp } from '../apps/media/MediaPlayerApp';
import { SystemSettingsApp } from '../apps/settings/SystemSettingsApp';

export interface CreateOSOptions {
  root: HTMLElement;
  wallpaper?: WallpaperAdapter;
}

export function createOS({ root, wallpaper }: CreateOSOptions) {
  root.textContent = '';
  root.classList.add('os-root-context');

  const windowsLayer = document.createElement('div');
  windowsLayer.className = 'os-windows-layer';

  const dockLayer = document.createElement('div');
  dockLayer.className = 'os-dock-layer';

  root.append(windowsLayer, dockLayer);

  const events = new EventBus();
  const storage = new StorageService('browseros', 'v1');
  const settings = new SettingsStore(storage, events);
  const vfs = new VirtualFS(events);
  const wm = new WindowManager(windowsLayer, events);
  const registry = new AppRegistry(vfs, settings, events, storage, wm);

  // Register built-in applications
  registry.register(
    {
      id: 'terminal',
      title: 'Terminal',
      icon: '📟',
      defaultSize: { width: 580, height: 380 },
      minSize: { width: 360, height: 220 },
      singleInstance: false,
      pinned: true,
    },
    () => (ctx) => new TerminalApp(ctx)
  );

  registry.register(
    {
      id: 'editor',
      title: 'Text Editor',
      icon: '📝',
      defaultSize: { width: 620, height: 420 },
      minSize: { width: 360, height: 240 },
      singleInstance: false,
      pinned: true,
    },
    () => (ctx) => new TextEditorApp(ctx)
  );

  registry.register(
    {
      id: 'explorer',
      title: 'Files',
      icon: '📁',
      defaultSize: { width: 680, height: 440 },
      minSize: { width: 400, height: 260 },
      singleInstance: true,
      pinned: true,
    },
    () => (ctx) => new FileExplorerApp(ctx)
  );

  registry.register(
    {
      id: 'media',
      title: 'Media Player',
      icon: '🎵',
      defaultSize: { width: 500, height: 280 },
      minSize: { width: 380, height: 220 },
      singleInstance: true,
      pinned: true,
    },
    () => (ctx) => new MediaPlayerApp(ctx)
  );

  registry.register(
    {
      id: 'settings',
      title: 'Settings',
      icon: '⚙️',
      defaultSize: { width: 520, height: 420 },
      minSize: { width: 360, height: 280 },
      singleInstance: true,
      pinned: true,
    },
    () => (ctx) => new SystemSettingsApp(ctx)
  );

  // Initialize Dock & SysTray
  new Dock(dockLayer, wm, registry, events);

  // Three.js wallpaper event listener
  if (wallpaper) {
    events.on('wallpaper:preset', ({ preset }) => wallpaper.setPreset(preset));
    events.on('window:maximized', () => wallpaper.pause());
    events.on('window:restored', () => wallpaper.resume());
  }

  // Keyboard Navigation
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        wm.cycleFocus();
      }
    });
  }

  return {
    wm,
    registry,
    settings,
    vfs,
    events,
    destroy: () => {
      root.textContent = '';
    },
  };
}

