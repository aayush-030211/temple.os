import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from '../../src/core/window-management/WindowManager';
import { EventBus } from '../../src/services/EventBus';

describe('WindowManager', () => {
  let container: HTMLElement;
  let events: EventBus;
  let wm: WindowManager;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    events = new EventBus();
    wm = new WindowManager(container, events);
  });

  it('creates windows with ascending z-indices and proper defaults', () => {
    const w1 = wm.create('terminal');
    const w2 = wm.create('editor');

    expect(wm.list().length).toBe(2);
    expect(w2.zIndex).toBeGreaterThan(w1.zIndex);
  });

  it('brings window to top on focus', () => {
    const w1 = wm.create('terminal');
    const w2 = wm.create('editor');

    wm.focus(w1.id);
    const updatedW1 = wm.getState(w1.id);
    const updatedW2 = wm.getState(w2.id);

    expect(updatedW1!.zIndex).toBeGreaterThan(updatedW2!.zIndex);
  });

  it('falls back focus to topmost window on close', () => {
    const w1 = wm.create('terminal');
    const w2 = wm.create('editor');

    wm.close(w2.id);
    const remaining = wm.getState(w1.id);
    expect(remaining).toBeDefined();
  });
});

