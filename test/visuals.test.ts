import { describe, expect, it } from 'vitest';
import { RULES, Targets } from '../src/levels/visuals/rules';

const ROOM = { w: 9, h: 16 };
const FIRST = 4;
const on = () => true;
const off = () => false;

/** Plays along, tapping every target this far from its beat, until `done`. */
function play(targets: Targets, late: number, done: () => boolean, touches = on): void {
  for (let at = 0; at < 400 && !done(); at += 0.02) {
    targets.update(at, ROOM);
    const [next] = targets.live;
    if (next && at >= next.beat + late) targets.tap(at, touches);
  }
}

describe('Targets', () => {
  it('shows a target ahead of its beat', () => {
    const targets = new Targets(FIRST);
    targets.update(FIRST - RULES.lead - 0.1, ROOM);
    expect(targets.live).toHaveLength(0);
    targets.update(FIRST - RULES.lead, ROOM);
    expect(targets.live.map((t) => t.beat)).toEqual([FIRST]);
  });

  it('is hit by a tap on it, a little early or late', () => {
    for (const late of [-RULES.early + 0.01, 0, RULES.late - 0.01]) {
      const targets = new Targets(FIRST);
      targets.update(FIRST - 1, ROOM);
      expect(targets.tap(FIRST + late, on)).toBe(true);
      expect(targets.hits).toBe(1);
      expect(targets.live).toHaveLength(0);
    }
  });

  it('takes a hit away for a tap off the beat, one off the target, and none at all', () => {
    const missed: ((t: Targets) => void)[] = [
      (t) => t.tap(FIRST - 0.5, on),
      (t) => t.tap(FIRST, off),
      (t) => t.update(FIRST + RULES.late + 0.01, ROOM),
    ];
    for (const miss of missed) {
      const targets = new Targets(FIRST);
      targets.hits = 5;
      targets.update(FIRST - 1, ROOM);
      miss(targets);
      expect(targets.hits).toBe(4);
      expect(targets.live.some((t) => t.beat === FIRST)).toBe(false);
    }
  });

  it('never goes below nothing', () => {
    const targets = new Targets(FIRST);
    play(targets, 0, () => targets.live.some((t) => t.beat > 20), off);
    expect(targets.hits).toBe(0);
  });

  it('lets a stray tap long before the beat go', () => {
    const targets = new Targets(FIRST);
    targets.hits = 5;
    targets.update(FIRST - 2, ROOM);
    expect(targets.tap(FIRST - 1.9, off)).toBe(false);
    expect(targets.hits).toBe(5);
    expect(targets.tap(FIRST, on)).toBe(true);
  });

  it('does not hold a tap that came too late against the next target', () => {
    const targets = new Targets(FIRST);
    targets.hits = 5;
    targets.update(FIRST - 1, ROOM);
    targets.update(FIRST + 0.7, ROOM);
    expect(targets.hits).toBe(4);
    expect(targets.tap(FIRST + 0.7, off)).toBe(false);
    expect(targets.hits).toBe(4);
    expect(targets.live).toHaveLength(1);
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

  it('gets nowhere by hammering', () => {
    const targets = new Targets(FIRST);
    for (let at = 0; at < 100; at += 0.13) {
      targets.update(at, ROOM);
      targets.tap(at, on);
    }
    expect(targets.hits).toBeLessThan(4);
  });

  it('keeps each target clear of the last, but within reach', () => {
    const targets = new Targets(FIRST);
    const seen = new Set<Targets['live'][number]>();
    play(targets, 0, () => {
      targets.live.forEach((t) => seen.add(t));
      return targets.won;
    });
    const all = [...seen];
    for (const [i, b] of all.slice(1).entries()) {
      const a = all[i]!;
      expect(b.beat - a.beat).toBe(RULES.gap);
      const far = Math.hypot((b.x - a.x) * ROOM.w, (b.y - a.y) * ROOM.h);
      expect(far).toBeGreaterThan(RULES.apart.least - 0.5);
      expect(far).toBeLessThan(RULES.apart.most + 0.5);
    }
  });
});
