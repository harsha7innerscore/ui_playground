/**
 * An original ambient score on Web Audio: swaying pipe organ, clock tick and a cathedral-sized hall.
 * Everything is synthesised, so there are no audio files to license.
 */
const BPM = 100;
const STEP = 60 / BPM / 2; // eighth notes
const BEATS = 6; // eighths per bar: a slow three-in-a-bar sway
const BAR = STEP * BEATS;
const LOOKAHEAD = 0.15;

/** Semitones above A2: pedal bass, then three upper voices. Em, C, Am, D, two bars each. */
const CHORDS = [
  [-5, 7, 10, 14],
  [-9, 7, 10, 15],
  [-12, 7, 12, 15],
  [-7, 9, 12, 17],
];
/** The high repeating figure that stays put while the harmony moves under it. One per card. */
const FIGURES = [
  [31, 26, 31, 26, 31, 26],
  [31, 26, 29, 26, 31, 26],
  [34, 31, 26, 31, 34, 31],
];

const freq = (semitones: number) => 110 * 2 ** (semitones / 12);

export class Soundtrack {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private hall: ConvolverNode | null = null;
  private mellow: BiquadFilterNode | null = null;
  private organ: PeriodicWave | null = null;
  private flute: PeriodicWave | null = null;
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
    this.out.gain.value = 0.4;
    this.out.connect(limiter);

    // Reverb from six seconds of decaying noise.
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    this.hall = ctx.createConvolver();
    this.hall.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.7;
    this.hall.connect(wet).connect(this.out);

    // Rounds off the front line only; everything above this pitch is rolled away.
    this.mellow = ctx.createBiquadFilter();
    this.mellow.type = "lowpass";
    this.mellow.frequency.value = 800;
    this.mellow.Q.value = 0.5;
    this.send(this.mellow);

    // Drawbar-style organ: octaves and fifths stacked over the fundamental.
    const partials = [0, 1, 0.7, 0.45, 0.5, 0.1, 0.35, 0, 0.3, 0, 0.12, 0, 0.15, 0, 0, 0, 0.1];
    this.organ = ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));

    // A stopped flute pipe: a little octave and fifth for organ colour, no bright upper partials.
    this.flute = ctx.createPeriodicWave(new Float32Array(5), Float32Array.from([0, 1, 0.3, 0.12, 0.05]));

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
      this.step = (this.step + 1) % (BEATS * 32);
      this.next += STEP;
    }
  }

  private play(step: number, t: number): void {
    const eighth = step % BEATS;
    const bar = Math.floor(step / BEATS);
    const [bass, ...voices] = CHORDS[Math.floor(bar / 2) % 4];
    // A long crescendo: clock and high notes alone, then chords, then the full organ.
    const level = Math.min(1, bar / 14 + this.track * 0.07);

    // The figure sounds mostly an octave down and is held long, so each note melts into the next.
    const note = FIGURES[this.track % FIGURES.length][eighth];
    this.pipe(t, freq(note - 12), STEP * 3.5, 0.012 + 0.008 * level, 0.22, this.flute, this.mellow);
    this.pipe(t, freq(note), STEP * 3.5, 0.002 + 0.003 * level, 0.3, this.flute, this.mellow);

    if (eighth === 0) {
      if (bar >= 2 || this.track > 0) {
        this.pipe(t, freq(bass), BAR * 1.1, 0.07 + 0.1 * level);
        for (const v of voices) this.pipe(t, freq(v), BAR * 1.1, 0.012 + 0.028 * level);
      }
      if (level > 0.45) this.pipe(t, freq(bass - 12), BAR * 1.1, 0.14 * level, 0.8);
      if (level > 0.75) for (const v of voices) this.pipe(t, freq(v + 12), BAR * 1.1, 0.018 * level, 0.6);
    }
    // Clock tick, once per beat.
    if (eighth % 2 === 0) this.hiss(t, 0.02, 0.1, 3200, 3200);
  }

  /** An organ note: two slightly detuned ranks that swell in, hold and fade out. */
  private pipe(t: number, hz: number, length: number, level: number, attack = 0.5, wave = this.organ, into: AudioNode | null = null): void {
    if (!this.ctx || !wave) return;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.setValueAtTime(level, t + Math.max(attack, length - Math.min(0.4, length / 2)));
    gain.gain.linearRampToValueAtTime(0, t + length);
    if (into) gain.connect(into);
    else this.send(gain);
    for (const cents of [-5, 5]) {
      const osc = this.ctx.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.value = hz;
      osc.detune.value = cents;
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + length);
    }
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
