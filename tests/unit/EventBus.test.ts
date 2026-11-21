import { describe, it, expect } from 'vitest';
import { EventBus } from '../../src/services/EventBus';

describe('EventBus', () => {
  it('registers and triggers listeners', () => {
    const bus = new EventBus();
    let received = '';
    const unsub = bus.on('wallpaper:preset', (data) => {
      received = data.preset;
    });

    bus.emit('wallpaper:preset', { preset: 'cyber-grid' });
    expect(received).toBe('cyber-grid');

    unsub();
    bus.emit('wallpaper:preset', { preset: 'deep-space' });
    expect(received).toBe('cyber-grid');
  });

  it('triggers once listener only once', () => {
    const bus = new EventBus();
    let count = 0;
    bus.once('window:minimized', () => {
      count++;
    });

    bus.emit('window:minimized', { windowId: 'win-1' });
    bus.emit('window:minimized', { windowId: 'win-1' });
    expect(count).toBe(1);
  });
});

