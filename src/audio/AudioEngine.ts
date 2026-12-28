import { clamp } from '../core/math';
import { MediaChannel } from './MediaChannel';
import { loadTrack, type Track, type TrackSource } from './Track';
import { blip, hiss, zap } from './synth';

/** The sound system: one audio clock, a master output with a limiter, and a cache of tracks. */
export class AudioEngine {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly sfx: GainNode;
  muted = false;
  /** Set while the game is paused, so a stray tap doesn't wake the music. */
  held = false;
  private tracks = new Map<TrackSource, Promise<Track>>();
  private readonly channel = new MediaChannel();
  /** Settles once the audio clock has started. */
  private waking: Promise<unknown> = Promise.resolve();
  private heard = 0;
  private heardAt = 0;

  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(limiter).connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = 0.5;
    this.sfx.connect(this.master);
  }

  /** Browsers only allow sound after a tap or key press. Safe to call on every one. */
  unlock(): void {
    if (this.held) return;
    this.channel.open();
    if (this.ctx.state !== 'running') this.wake();
  }

  /** Freezes the audio clock, and with it everything that is timed to the music. */
  hold(on: boolean): void {
    this.held = on;
    if (!on) {
      this.channel.open();
      this.wake();
      return;
    }
    this.channel.close();
    // Browsers can lose the clock for good when it is stopped while still starting, so let it finish.
    void this.waking.then(async () => {
      if (!this.held) return;
      await this.ctx.suspend().catch(() => undefined);
      if (!this.held) this.wake();
    });
  }

  /** Has to be called straight from a tap or key press the first time. */
  private wake(): void {
    this.waking = this.ctx.resume().catch(() => undefined);
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
  }

  /** Loads a track once. A failed load is forgotten, so trying again really tries again. */
  track(source: TrackSource): Promise<Track> {
    let t = this.tracks.get(source);
    if (!t) {
      t = loadTrack(this.ctx, source);
      this.tracks.set(source, t);
      t.catch(() => this.tracks.delete(source));
    }
    return t;
  }

  /**
   * The moment of music that is leaving the speakers right now. The audio clock moves in steps and
   * runs ahead of the speakers, so this smooths it and takes off the output delay.
   */
  heardTime(): number {
    const now = performance.now() / 1000;
    const latency = clamp(this.ctx.outputLatency || this.ctx.baseLatency || 0, 0, 0.4);
    const target = this.ctx.currentTime - latency;
    const predicted = this.heard + (this.ctx.state === 'running' ? now - this.heardAt : 0);
    const error = target - predicted;
    this.heard = Math.abs(error) > 0.06 ? target : predicted + error * 0.08;
    this.heardAt = now;
    return this.heard;
  }

  tick(up: boolean): void {
    blip(this.ctx, this.sfx, this.ctx.currentTime, up ? 88 : 76, 0.15, 0.06);
  }

  /** Someone took a flyer. The notes climb as the stack runs down. */
  handout(progress: number): void {
    const scale = [69, 72, 74, 76, 79, 81, 84];
    const note = scale[Math.min(scale.length - 1, Math.floor(progress * scale.length))]!;
    const t = this.ctx.currentTime;
    blip(this.ctx, this.sfx, t, note, 0.35, 0.09);
    blip(this.ctx, this.sfx, t + 0.07, note + 7, 0.35, 0.16);
  }

  /** A police whistle: one high note with a rattle in it. */
  whistle(): void {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) blip(this.ctx, this.sfx, t + i * 0.03, i % 2 ? 98 : 96, 0.3, 0.05);
    hiss(this.ctx, this.sfx, t, { level: 0.2, attack: 0.02, decay: 0.45, freq: 2600 });
  }

  /** A dull thud, for a tap that was off. */
  miss(): void {
    blip(this.ctx, this.sfx, this.ctx.currentTime, 43, 0.35, 0.1);
  }

  /** A laser shot. Each laser has its own note in A minor, so any sequence is also a tune. */
  zap(laser: number, at: number, level: number): void {
    zap(this.ctx, this.sfx, at, [69, 72, 76, 81][laser % 4]!, level * 0.2);
  }

  /** Steps down, for losing. */
  womp(): void {
    const t = this.ctx.currentTime + 0.5;
    [64, 62, 60, 57].forEach((n, i) => blip(this.ctx, this.sfx, t + i * 0.2, n, 0.5, i === 3 ? 0.7 : 0.18));
  }

  /** A big crowd, with no tune in it so that it fits over any song. */
  roar(level: number): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.sfx, t, { level: level * 0.5, attack: 0.3, decay: 3.2, freq: 1200 });
    hiss(this.ctx, this.sfx, t + 0.1, { level: level * 0.25, attack: 0.5, decay: 2.4, freq: 2500 });
  }

  /** A fire cannon going off. */
  whoosh(): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.sfx, t, { level: 0.5, attack: 0.02, decay: 0.5, freq: 420 });
    hiss(this.ctx, this.sfx, t, { level: 0.14, attack: 0.05, decay: 0.7, freq: 1700 });
  }

  cheer(): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.sfx, t, { level: 0.5, attack: 0.25, decay: 2.8, freq: 1300 });
    hiss(this.ctx, this.sfx, t + 0.1, { level: 0.25, attack: 0.4, decay: 2.2, freq: 2600 });
    [69, 72, 76, 81].forEach((n, i) => blip(this.ctx, this.sfx, t + i * 0.09, n, 0.3, 0.5));
  }
}
