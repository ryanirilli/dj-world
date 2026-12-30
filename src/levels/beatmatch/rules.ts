import { wrapBeat } from '../../audio/DeckTimeline';
import { clamp } from '../../core/math';
import type { DeckId } from '../../ui/DeckControl';
import type { Bars } from '../ratings';

/** Every number that decides how the level feels. */
export const RULES = {
  startBpm: { a: 130, b: 120 } as Record<DeckId, number>,
  /** Where deck B sits against deck A's beat at the start, in beats. */
  startOffset: 0.42,
  minBpm: 110,
  maxBpm: 140,
  /** BPM change per press. */
  bpmStep: 1,
  /** How far one press slides a record, in beats. */
  alignStep: 0.05,
  /** In sync means within this many BPM and this much of a beat. */
  bpmTolerance: 0.25,
  phaseTolerance: 0.075,
  /** Once in sync, the beats may drift this far before it breaks. */
  phaseRelease: 0.1,
  holdSeconds: 10,
  /** Seconds a win may take to be mid, low key fire and dope af. The hold alone is ten of them. */
  bars: [50, 35, 25] as Bars,
  /** Crossfader travel where both records can be heard. */
  blend: [0.25, 0.75] as [number, number],
};

export const changeBpm = (bpm: number, dir: 1 | -1): number => clamp(bpm + dir * RULES.bpmStep, RULES.minBpm, RULES.maxBpm);

/** Sliding a waveform right means its beats arrive later, so the record moves back. */
export const slideBeats = (dir: 1 | -1): number => -dir * RULES.alignStep;

/**
 * How far to really move a record that is `ahead` beats in front of the other. A move that brings
 * the beats close enough to count goes all the way, so being in sync also looks and sounds exact.
 */
export function snap(ahead: number, move: number): number {
  const after = wrapBeat(ahead + move);
  const closer = Math.abs(after) < Math.abs(ahead) || move === 0;
  return closer && Math.abs(after) <= RULES.phaseTolerance ? move - after : move;
}

/** Watches the mix and keeps the clock on how long it has been in sync. */
export class SyncJudge {
  held = 0;
  /** Seconds it took so far, to the win. */
  time = 0;
  synced = false;
  won = false;
  /** How good the mix sounds, 0 to 1. This is what the crowd reacts to. */
  quality = 0;

  /** `gap` is how many BPM apart the decks are, and `phase` how many beats apart. */
  update(dt: number, gap: number, phase: number, blended: boolean): void {
    if (this.won) return;
    this.time += dt;
    const bpmOk = Math.abs(gap) <= RULES.bpmTolerance;
    const phaseOk = Math.abs(phase) <= (this.synced ? RULES.phaseRelease : RULES.phaseTolerance);
    this.synced = blended && bpmOk && phaseOk;
    this.held = this.synced ? Math.min(RULES.holdSeconds, this.held + dt) : 0;
    this.won = this.held >= RULES.holdSeconds;

    const tempo = clamp(1 - Math.abs(gap) / 10, 0, 1);
    const line = bpmOk ? 1 - Math.abs(phase) * 2 : 0;
    this.quality = this.synced
      ? 0.65 + 0.35 * (this.held / RULES.holdSeconds)
      : (0.08 + 0.27 * tempo + 0.2 * line) * (blended ? 1 : 0.5);
  }
}
