import './styles/tokens.css';
import './styles/glass.css';
import './styles/window.css';
import './styles/dock.css';
import './styles/apps.css';

import { createOS } from './bootstrap/createOS';
import { WallpaperAdapter } from './types/os.types';

// Mock Three.js Wallpaper Adapter Hook
const wallpaperAdapter: WallpaperAdapter = {
  setPreset: (preset) => console.log('[WallpaperAdapter] Applied preset:', preset),
  pause: () => console.log('[WallpaperAdapter] Render loop paused'),
  resume: () => console.log('[WallpaperAdapter] Render loop resumed'),
};

const desktopRoot = document.getElementById('desktop-root');
if (desktopRoot) {
  const os = createOS({
    root: desktopRoot,
    wallpaper: wallpaperAdapter,
  });

  // Launch initial greeting
  os.registry.launch('terminal');
}

