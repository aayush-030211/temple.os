import { useSystemStore } from "@/stores/useSystemStore";

class SoundManager {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  public unlockAudio() {
    this.initCtx();
    useSystemStore.getState().setAudioInitialized(true);
  }

  private canPlay(): boolean {
    const { masterVolume, isMuted } = useSystemStore.getState();
    return !isMuted && masterVolume > 0;
  }

  private getVolume(): number {
    return useSystemStore.getState().masterVolume;
  }

  // Play a synthesized Samurai Katana strike / blade unsheathe sound on window open
  public playWindowOpen() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // 1. Blade air slice (filtered noise swoosh)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(1200, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(3600, now + 0.08);
      noiseFilter.Q.setValueAtTime(3.5, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(vol * 0.14, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(now);

      // 2. High steel katana resonance (chime & harmonic overtone)
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const metalGain = this.ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(2489, now + 0.01); // High D#7 steel resonance
      osc1.frequency.exponentialRampToValueAtTime(1244, now + 0.22);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(3729, now + 0.01); // A#7 harmonic overtone
      osc2.frequency.exponentialRampToValueAtTime(1864, now + 0.2);

      metalGain.gain.setValueAtTime(0.001, now);
      metalGain.gain.setValueAtTime(vol * 0.14, now + 0.02);
      metalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc1.connect(metalGain);
      osc2.connect(metalGain);
      metalGain.connect(this.ctx.destination);

      osc1.start(now + 0.01);
      osc2.start(now + 0.01);
      osc1.stop(now + 0.24);
      osc2.stop(now + 0.24);
    } catch {}
  }

  // Play a low thud on window close
  public playWindowClose() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);

    const vol = this.getVolume() * 0.18;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Soft click tick for buttons and desktop selections
  public playClick() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.02);

    const vol = this.getVolume() * 0.05;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.02);
  }

  // Boot chime chord (retro synth arpeggio)
  public playBootChime() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25]; // C E G C E

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      const vol = this.getVolume() * 0.12;
      gain.gain.setValueAtTime(vol, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.6);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.6);
    });
  }

  // Guestbook submit confirmation sound
  public playSubmitConfirm() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12);

    const vol = this.getVolume() * 0.15;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Soft error tone (descending buzzer) for failed authentication / invalid operations
  public playError() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);

      const vol = this.getVolume() * 0.12;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  // Soothing Japanese shrine bell / singing bowl chime for shinobi wisdom
  public playWisdomChime() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880.0, now); // A5

    const vol = this.getVolume() * 0.14;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.2);
    osc2.stop(now + 1.2);
  }

  // Synthesized spiraling wind-chakra ignition for Right Hand (Naruto / Rasengan)
  public playNarutoIgnite() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // 1. Swirling wind chakra swoosh
      const len = Math.floor(this.ctx.sampleRate * 0.42);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(2.6, now);
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
      bp.frequency.exponentialRampToValueAtTime(1150, now + 0.4);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(vol * 0.16, now + 0.05);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now);

      // 2. Sub-bass air compression thud
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(96, now);
      sub.frequency.exponentialRampToValueAtTime(44, now + 0.3);
      subGain.gain.setValueAtTime(vol * 0.22, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.32);

      // 3. Harmonic spiral shimmer
      const shimmer = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      shimmer.type = "triangle";
      shimmer.frequency.setValueAtTime(480, now + 0.02);
      shimmer.frequency.exponentialRampToValueAtTime(920, now + 0.32);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(vol * 0.08, now + 0.08);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      shimmer.connect(sGain);
      sGain.connect(this.ctx.destination);
      shimmer.start(now + 0.02);
      shimmer.stop(now + 0.35);
    } catch {}
  }

  // Synthesized high-voltage lightning snap + chirp burst for Left Hand (Sasuke / Chidori)
  public playSasukeIgnite() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // 1. Crisp lightning crackle noise whip
      const len = Math.floor(this.ctx.sampleRate * 0.28);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const hp = this.ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.Q.setValueAtTime(3.8, now);
      hp.frequency.setValueAtTime(1800, now);
      hp.frequency.exponentialRampToValueAtTime(5800, now + 0.14);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.17, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now);

      // 2. Rapid thousand-birds electric chirps
      const chirps = [
        { delay: 0.0, f1: 3100, f2: 1900 },
        { delay: 0.045, f1: 3750, f2: 2450 },
        { delay: 0.095, f1: 2950, f2: 2150 },
        { delay: 0.145, f1: 4200, f2: 2600 },
      ];
      chirps.forEach(({ delay, f1, f2 }) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f1, now + delay);
        osc.frequency.exponentialRampToValueAtTime(f2, now + delay + 0.055);
        g.gain.setValueAtTime(vol * 0.075, now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.06);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.062);
      });

      // 3. Thunder impact drop
      const boom = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      boom.type = "triangle";
      boom.frequency.setValueAtTime(145, now);
      boom.frequency.exponentialRampToValueAtTime(52, now + 0.25);
      bGain.gain.setValueAtTime(vol * 0.18, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      boom.connect(bGain);
      bGain.connect(this.ctx.destination);
      boom.start(now);
      boom.stop(now + 0.26);
    } catch {}
  }

  // Deep shockwave surge when both Naruto & Sasuke powers activate simultaneously
  public playDualChakraSurge() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const sub = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(76, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.36);
      g.gain.setValueAtTime(vol * 0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      sub.connect(g);
      g.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.38);
    } catch {}
  }

  // Domain Expansion: Infinite Void — celestial chime + deep cosmic sweep
  public playJjkVoid() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // Deep cosmos sub pad
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(55, now + 0.85);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(vol * 0.2, now + 0.08);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      sub.connect(sGain);
      sGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.92);

      // Infinite Void crystalline chimes
      [440, 659.25, 987.77, 1318.5].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.001, now + i * 0.045);
        g.gain.linearRampToValueAtTime(vol * 0.075, now + i * 0.045 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.045 + 0.72);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.75);
      });
    } catch {}
  }

  // Secret Technique: Hollow Purple — gravity collapse + singularity roar
  public playJjkPurple() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = "triangle";
      bass.frequency.setValueAtTime(140, now);
      bass.frequency.exponentialRampToValueAtTime(34, now + 0.55);
      bGain.gain.setValueAtTime(vol * 0.26, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      bass.connect(bGain);
      bGain.connect(this.ctx.destination);
      bass.start(now);
      bass.stop(now + 0.6);

      const core = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      core.type = "sawtooth";
      core.frequency.setValueAtTime(220, now);
      core.frequency.exponentialRampToValueAtTime(660, now + 0.26);
      core.frequency.exponentialRampToValueAtTime(165, now + 0.52);
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1600, now);
      cGain.gain.setValueAtTime(0.001, now);
      cGain.gain.linearRampToValueAtTime(vol * 0.1, now + 0.08);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      core.connect(lp);
      lp.connect(cGain);
      cGain.connect(this.ctx.destination);
      core.start(now);
      core.stop(now + 0.56);
    } catch {}
  }

  // Reverse Cursed Technique: Red — sharp pressurized repulsion shockwave
  public playJjkRed() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.26);
      const bp = this.ctx.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.setValueAtTime(2400, now);
      g.gain.setValueAtTime(vol * 0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {}
  }

  // Domain Expansion: Malevolent Shrine — dark temple bell + Dismantle slash burst
  public playJjkShrine() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // Deep ominous shrine bell
      [185, 277.5, 442].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.95);
        g.gain.setValueAtTime(vol * (idx === 0 ? 0.2 : 0.08), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.98);
      });

      // Dismantle twin blade slash noise
      const len = Math.floor(this.ctx.sampleRate * 0.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(3.2, now);
      bp.frequency.setValueAtTime(2200, now);
      bp.frequency.exponentialRampToValueAtTime(5200, now + 0.14);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.15, now + 0.04);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now + 0.04);
    } catch {}
  }

  // PuzzleCam: Viewfinder focus-lock chime when both hands arm a frame
  public playPuzzleLock() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.09);
      g.gain.setValueAtTime(vol * 0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  // PuzzleCam: Countdown tick (pitch ascends from 3 -> 1)
  public playPuzzleTick(step: number) {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const freq = step === 1 ? 1046.5 : step === 2 ? 880 : 740;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(vol * 0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }

  // PuzzleCam: Mechanical dual-curtain DSLR camera shutter snap
  public playPuzzleShutter() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      const len = Math.floor(this.ctx.sampleRate * 0.085);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }

      const clickOffsets = [0, 0.055];
      clickOffsets.forEach((delay, idx) => {
        if (!this.ctx) return;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(idx === 0 ? 2900 : 2100, now + delay);
        bp.Q.setValueAtTime(1.8, now + delay);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol * (idx === 0 ? 0.24 : 0.18), now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.07);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.ctx.destination);
        src.start(now + delay);
      });

      const body = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(185, now);
      body.frequency.exponentialRampToValueAtTime(68, now + 0.08);
      bGain.gain.setValueAtTime(vol * 0.16, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      body.connect(bGain);
      bGain.connect(this.ctx.destination);
      body.start(now);
      body.stop(now + 0.1);
    } catch {}
  }

  // PuzzleCam: Soft tactile tile pickup click
  public playPuzzleGrab() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.035);
      g.gain.setValueAtTime(vol * 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  // PuzzleCam: Ascending magnetic tile snap chime
  public playPuzzleSnap(placedCount = 1) {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5];
      const base = scale[Math.max(0, Math.min(scale.length - 1, placedCount - 1))];

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.11);
      g.gain.setValueAtTime(vol * 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {}
  }

  // PuzzleCam: Gentle tile slide whoosh when an occupant is displaced
  public playPuzzleDisplace() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
      g.gain.setValueAtTime(vol * 0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {}
  }

  // PuzzleCam: Glass-crystal shatter + celebratory Polaroid save chord
  public playPuzzleComplete() {
    if (!this.canPlay()) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const vol = this.getVolume();

      // Crystal burst
      const len = Math.floor(this.ctx.sampleRate * 0.18);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(2800, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.13, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.ctx.destination);
      src.start(now);

      // Warm Cmaj9 chime
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        g.gain.setValueAtTime(0.001, now + idx * 0.045);
        g.gain.linearRampToValueAtTime(vol * 0.11, now + idx * 0.045 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.045 + 0.68);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.72);
      });
    } catch {}
  }
}

export const soundManager = new SoundManager();
