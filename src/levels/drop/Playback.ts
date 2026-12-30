import type { AudioEngine } from '../../audio/AudioEngine';
import type { Track } from '../../audio/Track';
import type { Vocal } from './line';
import { type Crescendo, crescendo, muffled, type Playing, preview, release } from './mix';
import { type Part, partAt, RULES } from './rules';

/** Long after any preview is over. */
const NEVER = 99;

/** The part that is playing and how many beats into it we are. `flop` is a crescendo that came to nothing. */
export interface Now {
  part: Part | 'party' | 'flop';
  at: number;
}

/** Everything there is to hear: the party behind the wall, the vocal by itself, and the whole drop. */
export class Playback {
  private party: Playing | null = null;
  private take: Playing | null = null;
  private rise: Crescendo | null = null;
  /** When the crescendo, or the party, began. */
  private startedAt = 0;
  /** The beat of the crescendo at which the vocal cuts in, and how many beats later the drop comes. */
  private cut = Infinity;
  private gap = 0;
  /** The beat at which the crescendo fell flat. */
  private fell = Infinity;
  /** Seconds since the vocal began by itself. */
  previewed = NEVER;

  constructor(
    private audio: AudioEngine,
    private track: Track,
  ) {
    this.rest();
  }

  /** Beats since the play button, as heard from the speakers. */
  private get elapsed(): number {
    return this.beatOf(this.audio.heardTime());
  }
  private beatOf(time: number): number {
    return ((time - this.startedAt) * this.track.bpm) / 60;
  }

  /** What to dance to. The drop starts a count of its own, as it comes when the player says so. */
  get beat(): number {
    const { elapsed, cut, gap } = this;
    return elapsed < cut ? elapsed : elapsed - cut - gap;
  }

  get now(): Now {
    if (!this.rise) return { part: 'party', at: 0 };
    const { elapsed, fell } = this;
    return fell < Infinity ? { part: 'flop', at: Math.max(0, elapsed - fell) } : partAt(elapsed, this.cut, this.gap);
  }

  /** The crescendo is waiting for a vocal. */
  get waiting(): boolean {
    return !!this.rise && this.cut === Infinity && this.fell === Infinity;
  }

  update(dt: number): void {
    this.previewed += dt;
  }

  /** Starts a crescendo of `build` beats. */
  climb(build: number): void {
    const { ctx, master } = this.audio;
    this.stop();
    this.startedAt = ctx.currentTime + 0.12;
    this.rise = crescendo(ctx, master, this.track, build, RULES.hold + 1, this.startedAt);
  }

  /** Cuts the crescendo off for the vocal, here and now. The beat drops when it is over. */
  release(vocal: Vocal): void {
    if (!this.waiting) return;
    const { ctx, master } = this.audio;
    const cut = ctx.currentTime + 0.01;
    const at = cut + vocal.lead;
    const drop = at + (vocal.beats * 60) / this.track.bpm;
    this.rise!.cut(cut);
    this.take = release(ctx, master, this.track, vocal, at, drop);
    this.cut = this.beatOf(cut);
    this.gap = this.beatOf(drop) - this.cut;
  }

  /** The crescendo comes to nothing. */
  flop(): void {
    if (!this.waiting) return;
    this.rise!.collapse();
    this.fell = this.elapsed;
  }

  /** The vocal by itself. The party starts over with it, so it is heard against the beat it was timed to. */
  preview(vocal: Vocal): void {
    const { ctx, master } = this.audio;
    const at = ctx.currentTime + 0.04 + vocal.lead;
    this.rest(at, 0.02);
    this.take = preview(ctx, master, vocal, this.track.bpm, at);
    this.previewed = -0.04;
  }

  /** Back to the party behind the wall. */
  rest(at = this.audio.ctx.currentTime + 0.05, fade?: number): void {
    const { ctx, master } = this.audio;
    this.stop();
    this.startedAt = at;
    this.party = muffled(ctx, master, this.track, at, fade);
  }

  /** Silence: the party behind the wall stays off until a voice is heard again. */
  stop(): void {
    this.party?.stop();
    this.take?.stop();
    this.rise?.stop();
    this.party = this.take = this.rise = null;
    this.cut = this.fell = Infinity;
    this.gap = 0;
    this.startedAt = 0;
    this.previewed = NEVER;
  }
}
