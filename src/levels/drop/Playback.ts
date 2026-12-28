import type { AudioEngine } from '../../audio/AudioEngine';
import type { Track } from '../../audio/Track';
import type { Vocal } from './line';
import { muffled, perform, type Playing, preview } from './mix';

/** Long after any preview is over. */
const NEVER = 99;

/** Everything there is to hear: the party behind the wall, the vocal by itself, and the whole drop. */
export class Playback {
  private party: Playing | null = null;
  private take: Playing | null = null;
  private startedAt = 0;
  /** True while the crescendo, the vocal and the drop are playing. */
  performing = false;
  /** Seconds since the vocal began by itself. */
  previewed = NEVER;

  constructor(
    private audio: AudioEngine,
    private track: Track,
  ) {
    const { ctx, master } = audio;
    this.party = muffled(ctx, master, track, ctx.currentTime + 0.05);
  }

  /** Beats since the play button, as heard from the speakers. */
  get beat(): number {
    const from = this.performing ? this.startedAt : 0;
    return ((this.audio.heardTime() - from) * this.track.bpm) / 60;
  }

  update(dt: number): void {
    this.previewed += dt;
  }

  perform(vocal: Vocal, build: number): void {
    const { ctx, master } = this.audio;
    this.stop();
    this.performing = true;
    this.startedAt = ctx.currentTime + 0.12;
    this.take = perform(ctx, master, this.track, vocal, build, vocal.beats, this.startedAt);
  }

  /** The vocal by itself. The party starts over with it, so it is heard against the beat it was timed to. */
  preview(vocal: Vocal): void {
    const { ctx, master } = this.audio;
    this.stop();
    const at = ctx.currentTime + 0.04 + vocal.lead;
    this.party = muffled(ctx, master, this.track, at, 0.02);
    this.take = preview(ctx, master, vocal, this.track.bpm, at);
    this.previewed = -0.04;
  }

  /** Silence: the party behind the wall stays off until a voice is heard again. */
  stop(): void {
    this.party?.stop();
    this.take?.stop();
    this.party = this.take = null;
    this.performing = false;
    this.previewed = NEVER;
  }
}
