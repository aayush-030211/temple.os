export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Position, Size {}

export type WindowStatus = 'normal' | 'minimized' | 'maximized';

export interface WindowState {
  readonly id: string;
  readonly appId: string;
  title: string;
  position: Position;
  size: Size;
  zIndex: number;
  status: WindowStatus;
  isFocused: boolean;
  restoreRect?: Rect;
}

export interface WindowOptions {
  appId: string;
  title: string;
  icon?: string;
  defaultPosition?: Position;
  defaultSize?: Size;
  minSize?: Size;
  maxSize?: Size;
  resizable?: boolean;
  singleInstance?: boolean;
}

export interface AppManifest {
  readonly id: string;
  readonly title: string;
  readonly icon: string;
  readonly defaultSize: Size;
  readonly minSize: Size;
  readonly singleInstance: boolean;
  readonly pinned: boolean;
}

export interface AppContext {
  readonly windowId: string;
  readonly vfs: IVirtualFS;
  readonly settings: ISettingsStore;
  readonly events: IEventBus;
  readonly storage: IStorageService;
  readonly wm: IWindowManager;
  close: () => void;
  setTitle: (title: string) => void;
}

export type VFSNodeType = 'file' | 'directory';

export interface VFSNode {
  name: string;
  path: string;
  type: VFSNodeType;
  content?: string;
  children?: Map<string, VFSNode>;
  updatedAt: number;
  size: number;
}

export interface SettingsSchema {
  theme: 'dark' | 'light';
  blurPx: number;
  transparency: number;
  wallpaperPreset: string;
  audioMuted: boolean;
  doNotDisturb: boolean;
}

export type EventMap = {
  'window:opened': { windowId: string; appId: string };
  'window:focused': { windowId: string; appId: string };
  'window:minimized': { windowId: string };
  'window:restored': { windowId: string };
  'window:maximized': { windowId: string };
  'window:closed': { windowId: string; appId: string };
  'settings:changed': { settings: SettingsSchema };
  'wallpaper:preset': { preset: string };
  'vfs:changed': { path: string; change: 'create' | 'update' | 'delete' };
};

export interface IEventBus {
  on<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): () => void;
  once<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): () => void;
  off<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): void;
  emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void;
}

export interface IStorageService {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): boolean;
  remove(key: string): void;
  clearNamespace(): void;
}

export interface ISettingsStore {
  get(): SettingsSchema;
  update(partial: Partial<SettingsSchema>): void;
}

export interface IVirtualFS {
  resolve(pathStr: string): VFSNode | null;
  list(pathStr: string): VFSNode[];
  read(pathStr: string): string;
  write(pathStr: string, content: string): void;
  stat(pathStr: string): { type: VFSNodeType; size: number; updatedAt: number } | null;
  join(...parts: string[]): string;
  normalize(pathStr: string): string;
  delete(pathStr: string): boolean;
  mkdir(pathStr: string): boolean;
}

export interface IWindowManager {
  create(appId: string, options?: Partial<WindowOptions>): WindowState;
  focus(id: string): void;
  minimize(id: string): void;
  restore(id: string): void;
  toggleMaximize(id: string): void;
  close(id: string): void;
  cycleFocus(): void;
  getState(id: string): WindowState | undefined;
  list(): WindowState[];
  setDockBoundsProvider(provider: (appId: string) => DOMRect | null): void;
}

export interface WallpaperAdapter {
  setPreset: (preset: string) => void;
  pause: () => void;
  resume: () => void;
}

