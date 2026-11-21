import { BaseApp } from '../../core/app-framework/BaseApp';
import { AppContext } from '../../types/os.types';

export class TextEditorApp extends BaseApp {
  private textarea!: HTMLTextAreaElement;
  private gutter!: HTMLElement;
  private statusBar!: HTMLElement;
  private currentFilePath = '/home/user/desktop/welcome.txt';
  private isDirty = false;
  private saveTimeout: number | null = null;

  constructor(ctx: AppContext) {
    super(ctx);
  }

  public init(): void {}

  public mount(parent: HTMLElement): void {
    const wrapper = document.createElement('div');
    wrapper.className = 'app-editor';

    const editorBody = document.createElement('div');
    editorBody.className = 'os-editor-body';

    this.gutter = document.createElement('div');
    this.gutter.className = 'os-editor-gutter';

    this.textarea = document.createElement('textarea');
    this.textarea.className = 'os-editor-textarea';
    this.textarea.spellcheck = false;

    editorBody.append(this.gutter, this.textarea);

    this.statusBar = document.createElement('div');
    this.statusBar.className = 'os-editor-statusbar';

    wrapper.append(editorBody, this.statusBar);
    parent.appendChild(wrapper);
    this.rootElement = wrapper;

    this.loadFile(this.currentFilePath);
    this.bindEvents();
    this.updateGutter();
    this.updateStatusBar();
  }

  private loadFile(pathStr: string): void {
    this.currentFilePath = pathStr;
    try {
      const content = this.ctx.vfs.read(pathStr);
      this.textarea.value = content;
      this.setDirty(false);
    } catch {
      this.textarea.value = '';
      this.setDirty(false);
    }
    this.updateGutter();
    this.updateStatusBar();
  }

  private bindEvents(): void {
    this.textarea.addEventListener('input', () => {
      this.setDirty(true);
      this.updateGutter();
      this.updateStatusBar();
      this.scheduleAutosave();
    });

    this.textarea.addEventListener('scroll', () => {
      this.gutter.scrollTop = this.textarea.scrollTop;
    });

    this.textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        this.save();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.textarea.selectionStart;
        const end = this.textarea.selectionEnd;
        this.textarea.value = this.textarea.value.substring(0, start) + '  ' + this.textarea.value.substring(end);
        this.textarea.selectionStart = this.textarea.selectionEnd = start + 2;
        this.setDirty(true);
        this.updateGutter();
      }
    });

    this.textarea.addEventListener('selectionchange', () => this.updateStatusBar());
    this.textarea.addEventListener('keyup', () => this.updateStatusBar());
    this.textarea.addEventListener('click', () => this.updateStatusBar());
  }

  private setDirty(dirty: boolean): void {
    this.isDirty = dirty;
    const fileName = this.currentFilePath.split('/').pop() ?? 'Untitled';
    this.ctx.setTitle(dirty ? `* ${fileName}` : fileName);
  }

  private updateGutter(): void {
    const lines = this.textarea.value.split('\n').length;
    const nums: string[] = [];
    for (let i = 1; i <= lines; i++) {
      nums.push(`${i}`);
    }
    this.gutter.textContent = nums.join('\n');
  }

  private updateStatusBar(): void {
    const text = this.textarea.value;
    const pos = this.textarea.selectionStart;
    const line = text.substring(0, pos).split('\n').length;
    const col = pos - text.lastIndexOf('\n', pos - 1);
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;

    this.statusBar.textContent = `Ln ${line}, Col ${col}  |  ${words} words  |  ${chars} chars  |  ${this.currentFilePath}`;
  }

  private scheduleAutosave(): void {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = window.setTimeout(() => {
      this.ctx.storage.set(`editor:${this.currentFilePath}`, this.textarea.value);
    }, 1000);
  }

  private save(): void {
    try {
      this.ctx.vfs.write(this.currentFilePath, this.textarea.value);
      this.ctx.storage.remove(`editor:${this.currentFilePath}`);
      this.setDirty(false);
    } catch (e) {
      console.error('[TextEditor] Save failed', e);
    }
  }

  public override destroy(): void {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    super.destroy();
  }
}

