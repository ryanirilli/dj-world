interface Segment {
  time: number;
  beat: number;
  bpm: number;
}

/**
 * Where a record is at any moment, in beats. Tempo is constant between segments, so the position is
 * exact and never drifts away from what the audio hardware plays.
 */
export class DeckTimeline {
  private segments: Segment[];

  constructor(
    time: number,
    beat: number,
    public bpm: number,
  ) {
    this.segments = [{ time, beat, bpm }];
  }

  beatAt(time: number): number {
    let s = this.segments[0]!;
    for (const next of this.segments) if (next.time <= time) s = next;
    return s.beat + ((time - s.time) * s.bpm) / 60;
  }

  /** Sets the tempo from `time` on. This cuts short a nudge that is still running. */
  setBpm(bpm: number, time: number): void {
    this.cutAt(time, bpm);
    this.bpm = bpm;
  }

  /** Moves the record by `beats` over `duration`, then carries on at its tempo. Returns the BPM during the push. */
  nudge(beats: number, time: number, duration: number): number {
    const bpm = this.bpm + (beats * 60) / duration;
    this.cutAt(time, bpm);
    this.segments.push({ time: time + duration, beat: this.beatAt(time + duration), bpm: this.bpm });
    return bpm;
  }

  private cutAt(time: number, bpm: number): void {
    const beat = this.beatAt(time);
    this.segments = this.segments.filter((s) => s.time < time).slice(-6);
    this.segments.push({ time, beat, bpm });
  }
}

/** Signed distance from the nearest beat, from -0.5 to 0.5. */
export const wrapBeat = (beats: number): number => beats - Math.round(beats);
