/** A tiny step sequencer on Web Audio. Every sound is synthesised, so there are no audio files to license. */
const BPM = 112;
const STEP = 60 / BPM / 4;
const LOOKAHEAD = 0.12;

/** Semitones above A2 for each chord root: a four-bar loop. */
const ROOTS = [0, -4, 3, -2];
/** One arpeggio shape per card, so each "track" sounds different over the same groove. */
const RIFFS = [
  [0, 7, 12, 7],
  [0, 3, 7, 12],
  [12, 7, 3, 7],
  [0, 12, 10, 7],
  [7, 10, 12, 15],
];

const freq = (semitones: number) => 110 * 2 ** (semitones / 12);

export class Soundtrack {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private next = 0;
  track = 0;

  /** Safe to call repeatedly; browsers only let audio run after a tap or key press. */
  start(): void {
    if (typeof window === "undefined" || !window.AudioContext) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.22;
      this.out.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
    if (this.timer) return;
    this.next = this.ctx.currentTime + 0.05;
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

  /** Rising sweep for a card change. */
  whoosh(): void {
    if (!this.timer || !this.ctx) return;
    this.hiss(this.ctx.currentTime, 0.22, 0.5, 600, 6000);
  }

  /** Two-note chime for when a big number lands. */
  ding(delay = 0): void {
    if (!this.timer || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    this.tone(t, freq(36), 0.5, 0.35, "sine");
    this.tone(t + 0.08, freq(43), 0.6, 0.3, "sine");
  }

  private schedule(): void {
    if (!this.ctx) return;
    // A background tab throttles timers; jump ahead instead of playing the backlog at once.
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime;
    while (this.next < this.ctx.currentTime + LOOKAHEAD) {
      this.play(this.step, this.next);
      this.step = (this.step + 1) % 64;
      this.next += STEP;
    }
  }

  private play(step: number, t: number): void {
    const beat = step % 16;
    const root = ROOTS[Math.floor(step / 16)];
    const riff = RIFFS[this.track % RIFFS.length];
    if (beat % 4 === 0) this.tone(t, 130, 0.16, 0.9, "sine", 40);
    if (beat === 4 || beat === 12) this.hiss(t, 0.12, 0.45, 1500, 1500);
    if (beat % 2 === 0) this.hiss(t, 0.03, beat % 4 === 2 ? 0.3 : 0.14, 8000, 8000);
    if ([0, 3, 6, 10, 14].includes(beat)) this.tone(t, freq(root), 0.18, 0.4, "triangle");
    if (beat % 2 === 0) this.tone(t, freq(root + 24 + riff[(beat / 2) % 4]), 0.1, 0.09, "square");
  }

  private tone(t: number, from: number, length: number, level: number, type: OscillatorType, to = from): void {
    if (!this.ctx || !this.out) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + length);
  }

  private hiss(t: number, length: number, level: number, from: number, to: number): void {
    if (!this.ctx || !this.out || !this.noise) return;
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t);
    src.stop(t + length);
  }
}
