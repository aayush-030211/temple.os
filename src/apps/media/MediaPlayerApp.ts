import { BaseApp } from '../../core/app-framework/BaseApp';
import { AppContext } from '../../types/os.types';

export class MediaPlayerApp extends BaseApp {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private audioEl!: HTMLAudioElement;
  private canvas!: HTMLCanvasElement;
  private ctx2d!: CanvasRenderingContext2D;
  private playBtn!: HTMLButtonElement;
  private seekBar!: HTMLInputElement;
  private timeDisplay!: HTMLElement;
  private animId: number | null = null;
  private isSourceConnected = false;

  constructor(ctx: AppContext) {
    super(ctx);
  }

  public init(): void {}

  public mount(parent: HTMLElement): void {
    const wrapper = document.createElement('div');
    wrapper.className = 'app-media';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'os-media-canvas';
    this.canvas.width = 460;
    this.canvas.height = 140;
    this.ctx2d = this.canvas.getContext('2d')!;

    this.audioEl = document.createElement('audio');
    this.audioEl.crossOrigin = 'anonymous';

    const controls = document.createElement('div');
    controls.className = 'os-media-controls';

    this.playBtn = document.createElement('button');
    this.playBtn.className = 'os-media-btn';
    this.playBtn.textContent = '▶ Play';

    this.seekBar = document.createElement('input');
    this.seekBar.type = 'range';
    this.seekBar.className = 'os-media-seek';
    this.seekBar.value = '0';
    this.seekBar.min = '0';
    this.seekBar.max = '100';

    this.timeDisplay = document.createElement('span');
    this.timeDisplay.className = 'os-media-time';
    this.timeDisplay.textContent = '0:00 / 0:00';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'audio/*';
    fileInput.className = 'os-media-file-input';

    controls.append(this.playBtn, this.seekBar, this.timeDisplay, fileInput);
    wrapper.append(this.canvas, controls);
    parent.appendChild(wrapper);
    this.rootElement = wrapper;

    this.bindEvents(fileInput);
    this.renderBlankCanvas();
  }

  private ensureAudioContext(): void {
    if (typeof window === 'undefined') return;
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 64;
      }
    }
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    if (!this.isSourceConnected && this.audioContext && this.analyser) {
      try {
        this.sourceNode = this.audioContext.createMediaElementSource(this.audioEl);
        this.sourceNode.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
        this.isSourceConnected = true;
      } catch (e) {
        console.warn('[MediaPlayer] Audio element source attachment issue', e);
      }
    }
  }

  private bindEvents(fileInput: HTMLInputElement): void {
    this.playBtn.addEventListener('click', () => {
      this.ensureAudioContext();
      if (this.audioEl.paused) {
        this.audioEl.play().then(() => {
          this.playBtn.textContent = '⏸ Pause';
          this.startVisualizer();
        }).catch((err) => console.warn('[MediaPlayer] Autoplay blocked:', err));
      } else {
        this.audioEl.pause();
        this.playBtn.textContent = '▶ Play';
        this.stopVisualizer();
      }
    });

    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) {
        const url = URL.createObjectURL(file);
        this.audioEl.src = url;
        this.playBtn.textContent = '▶ Play';
        this.ctx.setTitle(file.name);
      }
    });

    this.audioEl.addEventListener('timeupdate', () => {
      if (!isNaN(this.audioEl.duration)) {
        const pct = (this.audioEl.currentTime / this.audioEl.duration) * 100;
        this.seekBar.value = `${pct}`;
        this.timeDisplay.textContent = `${this.formatTime(this.audioEl.currentTime)} / ${this.formatTime(this.audioEl.duration)}`;
      }
    });

    this.seekBar.addEventListener('input', () => {
      if (!isNaN(this.audioEl.duration)) {
        this.audioEl.currentTime = (parseFloat(this.seekBar.value) / 100) * this.audioEl.duration;
      }
    });
  }

  private startVisualizer(): void {
    if (this.animId !== null) return;
    const bufferLength = this.analyser ? this.analyser.frequencyBinCount : 0;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      this.animId = requestAnimationFrame(draw);
      if (!this.analyser) return;

      this.analyser.getByteFrequencyData(dataArray);
      this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);

      const barWidth = (this.canvas.width / bufferLength) * 1.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * this.canvas.height;
        this.ctx2d.fillStyle = `rgba(168, 85, 247, ${dataArray[i] / 255 + 0.2})`;
        this.ctx2d.fillRect(x, this.canvas.height - barHeight, barWidth - 2, barHeight);
        x += barWidth;
      }
    };
    draw();
  }

  private stopVisualizer(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  private renderBlankCanvas(): void {
    this.ctx2d.fillStyle = '#0f172a';
    this.ctx2d.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  public override destroy(): void {
    this.stopVisualizer();
    this.audioEl.pause();
    this.audioEl.src = '';
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
    }
    super.destroy();
  }
}

