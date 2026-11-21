import { WindowManager } from '../../src/core/window-management/WindowManager';
import { EventBus } from '../../src/services/EventBus';

export async function runStressTest(iterations = 100) {
  const container = document.createElement('div');
  const events = new EventBus();
  const wm = new WindowManager(container, events);

  const initialNodes = document.querySelectorAll('*').length;

  for (let i = 0; i < iterations; i++) {
    const win = wm.create('terminal');
    wm.focus(win.id);
    wm.close(win.id);
  }

  // Allow microtasks and transition timeouts to settle
  await new Promise((resolve) => setTimeout(resolve, 500));

  const finalNodes = document.querySelectorAll('*').length;
  console.log(`[LeakTest] Initial DOM Nodes: ${initialNodes}, Final DOM Nodes: ${finalNodes}`);
  console.assert(finalNodes <= initialNodes + 2, 'Memory leak detected: DOM nodes retained.');
}

