import { describe, expect, it } from 'vitest';
import { RULES, Street, type Walker } from '../src/levels/promoter/rules';

/** Repeatable dice. */
function dice(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const person = (o: Partial<Walker> = {}): Walker => ({
  id: 99,
  cop: false,
  lane: 1,
  x: 0,
  dir: 1,
  speed: 0,
  met: false,
  stopped: 0,
  ...o,
});
const run = (s: Street, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) s.update(1 / 60);
};
/** A street where nobody else turns up. */
const quiet = () => {
  const s = new Street(dice(1));
  (s as unknown as { arrive: () => void }).arrive = () => undefined;
  return s;
};

describe('Street', () => {
  it('gives each person one flyer', () => {
    const s = quiet();
    s.walkers = [person()];
    run(s, 1);
    expect(s.given).toBe(1);
  });

  it('only reaches people in the same lane', () => {
    const s = quiet();
    s.walkers = [person({ lane: 0 }), person({ lane: 2 })];
    run(s, 1);
    expect(s.given).toBe(0);
  });

  it('gives one strike per cop, and time to get away after it', () => {
    const s = quiet();
    s.walkers = [person({ cop: true }), person({ cop: true, id: 100 })];
    run(s, RULES.dazed / 2);
    expect(s.strikes).toBe(1);
    run(s, RULES.dazed);
    expect(s.strikes).toBe(2);
  });

  it('ends on the third strike, not before', () => {
    const s = quiet();
    s.walkers = [1, 2, 3].map((id) => person({ cop: true, id }));
    run(s, RULES.dazed * 1.5);
    expect(s.busted).toBe(false);
    run(s, RULES.dazed);
    expect(s.busted).toBe(true);
  });

  it('is safe to cross a lane with a cop in it', () => {
    const s = quiet();
    s.lane = s.target = s.from = 0;
    s.walkers = [person({ cop: true, lane: 1 })];
    s.goTo(2);
    run(s, 1);
    expect(s.lane).toBe(2);
    expect(s.strikes).toBe(0);
  });

  it('stays on the pavement', () => {
    const s = quiet();
    for (let i = 0; i < 5; i++) s.move(-1);
    run(s, 1);
    expect(s.lane).toBe(0);
  });

  it('wins at 20 flyers, and is late after a minute', () => {
    const s = quiet();
    s.walkers = Array.from({ length: RULES.flyers }, (_, id) => person({ id }));
    run(s, 1);
    expect(s.won).toBe(true);
    const slow = quiet();
    run(slow, RULES.seconds + 0.1);
    expect(slow.late).toBe(true);
  });

  it('can always be won by paying attention, and never by standing still', () => {
    for (const width of [160, 195, 427]) {
      for (let seed = 0; seed < 40; seed++) {
        const s = new Street(dice(seed));
        s.resize(width);
        let think = 0;
        while (!s.over) {
          s.update(1 / 60);
          think -= 1 / 60;
          if (think > 0) continue;
          think = 0.4;
          const score = [0, 1, 2].map((lane) =>
            s.walkers.reduce((sum, w) => {
              const eta = (-w.x * w.dir) / w.speed;
              if (w.met || w.lane !== lane || eta < -0.3 || eta > 2.2) return sum;
              return sum + (w.cop ? (eta < 1.1 ? -5 : 0) : 1.5 - eta * 0.6);
            }, lane === s.lane ? 0.1 : 0)
          );
          s.goTo(score.indexOf(Math.max(...score)));
        }
        expect(s.won, `width ${width}, seed ${seed}`).toBe(true);

        const still = new Street(dice(seed));
        still.resize(width);
        while (!still.over) still.update(1 / 60);
        expect(still.won).toBe(false);
      }
    }
  });

  it('faces whoever is coming next, on either side', () => {
    const s = quiet();
    s.walkers = [person({ x: -60, dir: 1, speed: 30 })];
    run(s, 0.1);
    expect(s.facing).toBe(-1);
    // Someone quicker from the other side gets here first.
    s.walkers.push(person({ id: 100, x: 60, dir: -1, speed: 60 }));
    run(s, 0.1);
    expect(s.facing).toBe(1);
    // Once they have their flyer, back to the first.
    run(s, 0.8);
    expect(s.given).toBe(1);
    expect(s.facing).toBe(-1);
  });

  it('looks at people in its own lane before those in others', () => {
    const s = quiet();
    s.walkers = [person({ x: -80, dir: 1, speed: 30 }), person({ id: 100, lane: 0, x: 30, dir: -1, speed: 30 })];
    run(s, 0.1);
    expect(s.facing).toBe(-1);
    s.goTo(0);
    run(s, 0.1);
    expect(s.facing).toBe(1);
  });
});

describe('the rating', () => {
  const rated = (time: number, strikes: number) => Object.assign(quiet(), { time, strikes }).rating;
  it('is for speed, and every strike costs a step', () => {
    expect([58, 53, 48, 40].map((s) => rated(s, 0))).toEqual([1, 2, 3, 4]);
    expect([0, 1, 2].map((n) => rated(40, n))).toEqual([4, 3, 2]);
  });
  it('is never a miss for a win', () => {
    expect(rated(58, 2)).toBe(1);
  });
});
