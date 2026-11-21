import { AppContext } from '../../types/os.types';

export abstract class BaseApp {
  protected rootElement: HTMLElement | null = null;

  constructor(protected readonly ctx: AppContext) {}

  public abstract init(): Promise<void> | void;
  public abstract mount(container: HTMLElement): void;

  public focus(): void {}
  public minimize(): void {}

  public destroy(): void {
    if (this.rootElement) {
      this.rootElement.remove();
      this.rootElement = null;
    }
  }
}

