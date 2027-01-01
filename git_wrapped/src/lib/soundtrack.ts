/**
 * An original ambient score on Web Audio: pipe organ, clock tick, soft piano and a large hall.
 * Everything is synthesised, so there are no audio files to license.
 */
const BPM = 100;
const STEP = 60 / BPM / 2; // eighth notes
const BAR = STEP * 8;
const LOOKAHEAD = 0.15;

/** Semitones above A2. Each chord is [pedal bass, then three upper voices]: Dm, Bb, Gm, A. */
const CHORDS = [
  [-7, 5, 8, 12],
  [-11, 5, 8, 13],
  [-14, 5, 10, 13],
  [-12, 4, 7, 12],
];
/** Which upper voice each eighth note plays. One figure per card, so every card moves differently. */
const FIGURES = [
  [0, 2, 1, 2, 0, 2, 1, 2],
  [0, 1, 2, 1, 0, 1, 2, 1],
  [2, 0, 1, 0, 2, 0, 1, 0],
];

const freq = (semitones: number) => 110 * 2 ** (semitones / 12);

export class Soundtrack {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private hall: ConvolverNode | null = null;
  private organ: PeriodicWave | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private next = 0;
  track = 0;

  /** Safe to call repeatedly; browsers only let audio run after a tap or key press. */
  start(): void {
    if (typeof window === "undefined" || !window.AudioContext) return;
    if (!this.ctx) this.build(new AudioContext());
    void this.ctx!.resume();
    if (this.timer) return;
    this.next = this.ctx!.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), 30);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    void this.ctx?.suspend();
  }

  close(): void {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }

  /** A soft rush of air for a card change. */
  whoosh(): void {
    if (!this.timer || !this.ctx) return;
    this.hiss(this.ctx.currentTime, 0.7, 0.12, 300, 2400);
  }

  /** A distant bell for when a big number lands. */
  ding(delay = 0): void {
    if (!this.timer || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    this.pluck(t, freq(29), 2.5, 0.14);
    this.pluck(t + 0.12, freq(36), 2.5, 0.1);
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    // The compressor keeps stacked organ voices from clipping.
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    this.out = ctx.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(limiter);

    // Reverb from four seconds of decaying noise.
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    this.hall = ctx.createConvolver();
    this.hall.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.hall.connect(wet).connect(this.out);

    // Drawbar-style organ: octaves and fifths stacked over the fundamental.
    const partials = [0, 1, 0.6, 0.35, 0.4, 0, 0.2, 0, 0.18];
    this.organ = ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  private schedule(): void {
    if (!this.ctx) return;
    // A background tab throttles timers; jump ahead instead of playing the backlog at once.
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime;
    while (this.next < this.ctx.currentTime + LOOKAHEAD) {
      this.play(this.step, this.next);
      this.step = (this.step + 1) % 128;
      this.next += STEP;
    }
  }

  private play(step: number, t: number): void {
    const eighth = step % 8;
    const bar = Math.floor(step / 8);
    const [bass, ...voices] = CHORDS[bar % 4];
    // The loop swells over sixteen bars, and later cards start fuller.
    const swell = Math.min(1, 0.45 + (bar / 16) * 0.4 + this.track * 0.05);

    if (eighth === 0) {
      this.pipe(t, freq(bass), BAR * 1.15, 0.16);
      this.pipe(t, freq(bass + 12), BAR * 1.15, 0.05);
      for (const v of voices) this.pipe(t, freq(v), BAR * 1.15, 0.022 * swell);
    }
    const note = voices[FIGURES[this.track % FIGURES.length][eighth]];
    this.pipe(t, freq(note + 12), STEP * 1.6, 0.06 * swell, 0.03);
    // Clock tick on every beat, the second one quieter.
    if (eighth % 2 === 0) this.hiss(t, 0.025, eighth % 4 === 0 ? 0.22 : 0.12, 3200, 3200);
    // Sparse high piano.
    if (eighth === 0 && bar % 2 === 0) this.pluck(t, freq(voices[2] + 24), 3, 0.07);
    if (eighth === 4 && bar % 4 === 3) this.pluck(t, freq(voices[1] + 24), 3, 0.05);
  }

  /** An organ note: swells in, holds, fades out. */
  private pipe(t: number, hz: number, length: number, level: number, attack = 0.4): void {
    if (!this.ctx || !this.organ) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.setPeriodicWave(this.organ);
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.setValueAtTime(level, t + Math.max(attack, length - 0.4));
    gain.gain.linearRampToValueAtTime(0, t + length);
    osc.connect(gain);
    this.send(gain);
    osc.start(t);
    osc.stop(t + length);
  }

  /** A struck note that rings and dies away. */
  private pluck(t: number, hz: number, length: number, level: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain);
    this.send(gain);
    osc.start(t);
    osc.stop(t + length);
  }

  private hiss(t: number, length: number, level: number, from: number, to: number): void {
    if (!this.ctx || !this.noise) return;
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = this.noise;
    filter.type = "bandpass";
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter).connect(gain);
    this.send(gain);
    src.start(t);
    src.stop(t + length);
  }

  /** Dry signal plus a feed into the hall. */
  private send(node: AudioNode): void {
    if (this.out) node.connect(this.out);
    if (this.hall) node.connect(this.hall);
  }
}
