import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualFS } from '../../src/services/VirtualFS';
import { EventBus } from '../../src/services/EventBus';

describe('VirtualFS', () => {
  let vfs: VirtualFS;
  let events: EventBus;

  beforeEach(() => {
    events = new EventBus();
    vfs = new VirtualFS(events);
  });

  it('normalizes paths resolving traversal segments', () => {
    expect(vfs.normalize('/home/user/../user/desktop/./test.txt')).toBe('/home/user/desktop/test.txt');
  });

  it('creates parent directories recursively on write', () => {
    vfs.write('/a/b/c/file.txt', 'Hello OS');
    expect(vfs.read('/a/b/c/file.txt')).toBe('Hello OS');
  });

  it('deletes files and emits notification', () => {
    vfs.write('/tmp/del.txt', 'trash');
    let emitted = false;
    events.on('vfs:changed', () => (emitted = true));
    const success = vfs.delete('/tmp/del.txt');

    expect(success).toBe(true);
    expect(vfs.resolve('/tmp/del.txt')).toBeNull();
    expect(emitted).toBe(true);
  });
});

