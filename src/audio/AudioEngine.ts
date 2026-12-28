import { clamp } from '../core/math';
import { MediaChannel } from './MediaChannel';
import { SoundEffects } from './SoundEffects';
import { loadTrack, type Track, type TrackSource } from './Track';

/** The sound system: one audio clock, a master output with a limiter, and a cache of tracks. */
export class AudioEngine {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly fx: SoundEffects;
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
    this.fx = new SoundEffects(this.ctx, this.master);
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
}
