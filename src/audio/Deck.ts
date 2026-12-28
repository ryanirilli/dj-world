import { DeckTimeline } from './DeckTimeline';
import type { Track } from './Track';

const NUDGE_SECONDS = 0.1;

/** A turntable: plays one looping track with a pitch fader, like vinyl, so tempo changes pitch too. */
export class Deck {
  readonly gain: GainNode;
  readonly timeline: DeckTimeline;
  private source: AudioBufferSourceNode;

  constructor(
    private ctx: AudioContext,
    out: AudioNode,
    readonly track: Track,
    bpm: number,
    startTime: number,
    startBeat: number,
  ) {
    const at = this.quantise(startTime);
    this.timeline = new DeckTimeline(at, startBeat, bpm);
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(out);
    this.source = ctx.createBufferSource();
    this.source.buffer = track.buffer;
    this.source.loop = true;
    this.source.playbackRate.value = bpm / track.bpm;
    this.source.connect(this.gain);
    this.source.start(at, (startBeat * 60) / track.bpm);
  }

  get bpm(): number {
    return this.timeline.bpm;
  }

  beatAt(time: number): number {
    return this.timeline.beatAt(time);
  }

  /** Changes tempo now, and optionally pushes the record by some beats, like a hand on the platter. */
  adjust(bpm: number, nudgeBeats = 0): void {
    const at = this.now();
    const rate = this.source.playbackRate;
    rate.cancelScheduledValues(at);
    this.timeline.setBpm(bpm, at);
    if (Math.abs(nudgeBeats) > 0.001) {
      const duration = this.quantise(NUDGE_SECONDS);
      const nudgeBpm = this.timeline.nudge(nudgeBeats, at, duration);
      rate.setValueAtTime(nudgeBpm / this.track.bpm, at);
      rate.setValueAtTime(bpm / this.track.bpm, at + duration);
    } else {
      rate.setValueAtTime(bpm / this.track.bpm, at);
    }
  }

  /** The earliest moment a change can still reach the speakers. */
  now(): number {
    return this.quantise(this.ctx.currentTime + 0.012);
  }

  stop(): void {
    this.source.stop();
    this.source.disconnect();
    this.gain.disconnect();
  }

  /** Playback rate only changes on 128-sample blocks, so changes are placed exactly on one. */
  private quantise(time: number): number {
    const block = 128 / this.ctx.sampleRate;
    return Math.ceil(time / block - 1e-6) * block;
  }
}
