import { EventMap, IEventBus } from '../types/os.types';

export class EventBus implements IEventBus {
  private readonly listeners = new Map<keyof EventMap, Set<(data: any) => void>>();

  public on<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const handlers = this.listeners.get(event)!;
    handlers.add(handler);
    return () => this.off(event, handler);
  }

  public once<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): () => void {
    const unsub = this.on(event, (data) => {
      unsub();
      handler(data);
    });
    return unsub;
  }

  public off<K extends keyof EventMap>(event: K, handler: (data: EventMap[K]) => void): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) {
      this.listeners.delete(event);
    }
  }

  public emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of Array.from(handlers)) {
      try {
        handler(data);
      } catch (err) {
        console.error(`[EventBus] Error in listener for event "${String(event)}":`, err);
      }
    }
  }
}

