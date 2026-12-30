import { describe, expect, it } from 'vitest';
import { RULES, Targets } from '../src/levels/visuals/rules';

const ROOM = { w: 9, h: 16 };
const FIRST = 4;
const LEAD = RULES.leads[0]!;
const on = () => true;
const off = () => false;

/** Plays along, tapping every target this far from its beat, until `done`. */
function play(targets: Targets, late: number, done: () => boolean): void {
  for (let at = 0; at < 400 && !done(); at += 0.02) {
    targets.update(at, ROOM);
    const [next] = targets.live;
    if (next && at >= next.beat + late) targets.tap(at, (t) => t === next);
  }
}

describe('Targets', () => {
  it('shows a target ahead of its beat', () => {
    const targets = new Targets(FIRST);
    targets.update(FIRST - LEAD - 0.1, ROOM);
    expect(targets.live).toHaveLength(0);
    targets.update(FIRST - LEAD, ROOM);
    expect(targets.live.map((t) => t.beat)).toEqual([FIRST]);
  });

  it('shows them for a shorter time as the crowd gets going', () => {
    const leads = [0, ...RULES.steps].map((hits) => {
      const targets = new Targets(FIRST);
      targets.hits = hits;
      let at = 0;
      while (!targets.live.length) targets.update(at += 0.01, ROOM);
      return FIRST - at;
    });
    leads.forEach((lead, i) => expect(lead).toBeCloseTo(RULES.leads[i]!, 1));
    expect(leads).toEqual([...leads].sort((a, b) => b - a));
  });

  it('is hit by any tap on it for as long as it is there', () => {
    for (let late = -LEAD; late <= RULES.late; late += 0.05) {
      const targets = new Targets(FIRST);
      targets.update(FIRST + late, ROOM);
      const onBeat = late >= -RULES.early;
      expect(targets.tap(FIRST + late, on)).toBe(onBeat ? 'on beat' : 'hit');
      expect(targets.hits).toBe(1);
    }
  });

  it('can be hit before one that came earlier', () => {
    const targets = new Targets(FIRST);
    targets.update(FIRST, ROOM);
    const [, second] = targets.live;
    expect(targets.tap(FIRST, (t) => t === second)).toBe('hit');
    expect(targets.live.map((t) => t.beat)).toEqual([FIRST]);
  });

  it('takes a hit with it when it gets away', () => {
    const targets = new Targets(FIRST);
    targets.hits = 5;
    targets.update(FIRST - 1, ROOM);
    const [first] = targets.live;
    expect(targets.update(FIRST + RULES.late + 0.01, ROOM)).toEqual([first]);
    expect(targets.hits).toBe(4);
    expect(targets.live).not.toContain(first);
  });

  it('costs nothing to tap beside it', () => {
    const targets = new Targets(FIRST);
    targets.hits = 5;
    targets.update(FIRST - 1, ROOM);
    expect(targets.tap(FIRST - 1, off)).toBe('miss');
    expect(targets.hits).toBe(5);
    expect(targets.live).toHaveLength(1);
  });

  it('shrugs off the second half of a double tap, and a tap just after it is gone', () => {
    const targets = new Targets(FIRST);
    targets.update(FIRST - 1, ROOM);
    const [first] = targets.live;
    const there = (t: Targets['live'][number]) => t === first;
    expect(targets.tap(FIRST, there)).toBe('on beat');
    expect(targets.tap(FIRST + 0.2, there)).toBe('echo');
    expect(targets.tap(FIRST + 3, there)).toBe('miss');
    expect(targets.hits).toBe(1);
  });

  it('never goes below nothing', () => {
    const targets = new Targets(FIRST);
    for (let at = 0; at < 20; at += 0.1) targets.update(at, ROOM);
    expect(targets.hits).toBe(0);
  });

  it('is won by 16 hits, and then stops', () => {
    const targets = new Targets(FIRST);
    play(targets, 0, () => targets.won);
    expect(targets.hits).toBe(RULES.hits);
    expect(targets.progress).toBe(1);
    expect(targets.step).toBe(2);
    targets.update(500, ROOM);
    expect(targets.live).toHaveLength(0);
  });

  it('keeps each target clear of the last, but within reach', () => {
    const targets = new Targets(FIRST);
    const seen = new Set<Targets['live'][number]>();
    play(targets, 0, () => {
      targets.live.forEach((t) => seen.add(t));
      return targets.won;
    });
    const all = [...seen];
    let pairs = 0;
    for (const [i, b] of all.slice(1).entries()) {
      const a = all[i]!;
      const quick = b.beat - a.beat === RULES.quick;
      if (quick) pairs++;
      else expect(b.beat - a.beat).toBe(RULES.gap);
      const far = Math.hypot((b.x - a.x) * ROOM.w, (b.y - a.y) * ROOM.h);
      expect(far).toBeGreaterThan(RULES.apart.least - 0.5);
      expect(far).toBeLessThan((quick ? RULES.apart.quick : RULES.apart.most) + 0.5);
    }
    expect(pairs).toBeGreaterThan(2);
  });
});
