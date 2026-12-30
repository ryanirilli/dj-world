import { describe, expect, it } from 'vitest';
import { DeckTimeline, wrapBeat } from '../src/audio/DeckTimeline';
import { changeBpm, RULES, slideBeats, snap, SyncJudge } from '../src/levels/beatmatch/rules';
import { PASS, rateLow, RATINGS } from '../src/levels/ratings';

describe('DeckTimeline', () => {
  it('keeps its place when the tempo changes', () => {
    const d = new DeckTimeline(0, 0, 120);
    d.setBpm(130, 60);
    expect(d.beatAt(60)).toBeCloseTo(120);
    expect(d.beatAt(120)).toBeCloseTo(250);
  });

  it('a nudge moves the record by exactly the amount asked', () => {
    const d = new DeckTimeline(0, 0, 120);
    d.nudge(-0.2, 1, 0.14);
    expect(d.beatAt(1)).toBeCloseTo(2);
    expect(d.beatAt(3)).toBeCloseTo(5.8);
    expect(d.bpm).toBe(120);
  });

  it('a tap during a nudge takes over from wherever the record is', () => {
    const d = new DeckTimeline(0, 0, 120);
    d.nudge(0.2, 1, 0.1);
    d.setBpm(121, 1.05);
    expect(d.beatAt(1.05)).toBeCloseTo(2.2);
    expect(d.beatAt(2.05)).toBeCloseTo(2.2 + 121 / 60);
  });
});

describe('controls', () => {
  it('changes the tempo by one BPM and stops at the limits', () => {
    expect(changeBpm(120, 1)).toBe(121);
    expect(changeBpm(RULES.maxBpm, 1)).toBe(RULES.maxBpm);
    expect(changeBpm(RULES.minBpm, -1)).toBe(RULES.minBpm);
  });
  it('sliding right delays the record and sliding left brings it forward', () => {
    expect(slideBeats(1)).toBeLessThan(0);
    expect(slideBeats(-1)).toBeGreaterThan(0);
  });
  it('finishes the move when a press brings the beats close enough', () => {
    expect(snap(0.12, -0.05)).toBeCloseTo(-0.12);
    expect(snap(0.06, 0)).toBeCloseTo(-0.06);
  });
  it('leaves moves alone that are still far off or go the wrong way', () => {
    expect(snap(0.3, -0.05)).toBe(-0.05);
    expect(snap(0, 0.05)).toBe(0.05);
  });
  it('one press can never jump over the line', () => {
    expect(RULES.alignStep).toBeLessThan(RULES.phaseTolerance * 2);
  });
});

describe('SyncJudge', () => {
  const run = (j: SyncJudge, seconds: number, gap = 0, phase = 0, blended = true) => {
    for (let t = 0; t < seconds; t += 0.02) j.update(0.02, gap, phase, blended);
  };
  it('wins after ten seconds in sync, and not before', () => {
    const j = new SyncJudge();
    run(j, 9.9);
    expect(j.won).toBe(false);
    run(j, 0.2);
    expect(j.won).toBe(true);
  });
  it('starts over when the mix falls apart', () => {
    const j = new SyncJudge();
    run(j, 9);
    run(j, 0.02, 1);
    expect(j.held).toBe(0);
  });
  it.each([
    ['tempo is off', -1, 0, true],
    ['beats are not lined up', 0, 0.3, true],
    ['only one record can be heard', 0, 0, false],
  ])('does not count while %s', (_, gap, phase, blended) => {
    const j = new SyncJudge();
    run(j, 12, gap, phase, blended);
    expect(j.held).toBe(0);
  });
  it('excites the crowd more the longer it holds', () => {
    const j = new SyncJudge();
    run(j, 1, -5, 0.3);
    const off = j.quality;
    run(j, 1);
    const early = j.quality;
    run(j, 8);
    expect(off).toBeLessThan(early);
    expect(early).toBeLessThan(j.quality);
  });
});

describe('a whole game', () => {
  // Presses three times a second, matching the tempo of one deck and then sliding it into line.
  it.each(['a', 'b'] as const)('can be won by moving only deck %s', (id) => {
    const decks = {
      a: new DeckTimeline(0, 0, RULES.startBpm.a),
      b: new DeckTimeline(0, RULES.startOffset, RULES.startBpm.b),
    };
    const me = decks[id];
    const other = decks[id === 'a' ? 'b' : 'a'];
    const j = new SyncJudge();
    let t = 0;
    for (let next = 1; t < 60 && !j.won; t += 1 / 60) {
      const ahead = wrapBeat(me.beatAt(t) - other.beatAt(t));
      j.update(1 / 60, me.bpm - other.bpm, ahead, true);
      if (t < next) continue;
      next = t + 0.33;
      if (me.bpm !== other.bpm) me.setBpm(changeBpm(me.bpm, me.bpm < other.bpm ? 1 : -1), t);
      else if (!j.synced) me.nudge(slideBeats(ahead > 0 ? 1 : -1), t, 0.1);
    }
    expect(j.won).toBe(true);
    expect(t).toBeLessThan(30);
  });
});

describe('the rating', () => {
  it('has a place for every kind of win, and the hold alone leaves time for the best', () => {
    expect([80, 45, 30, 20].map((s) => RATINGS[rateLow(s, RULES.bars)])).toEqual(RATINGS.slice(PASS));
    expect(RULES.bars.at(-1)).toBeGreaterThan(RULES.holdSeconds * 2);
  });
  it('is for the time to the win, and not after it', () => {
    const j = new SyncJudge();
    for (let i = 0; i < 40; i++) j.update(0.5, 0, 0, true);
    expect(j.time).toBeCloseTo(RULES.holdSeconds);
  });
});
