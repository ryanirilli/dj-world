import { describe, expect, it } from 'vitest';
import { powerAt, Shuffle } from '../src/levels/ibiza/rules';

describe('Ibiza', () => {
  it('shows every scene before any comes back, and never one twice in a row', () => {
    const shuffle = new Shuffle(6, 0);
    let last = 0;
    const seen = Array.from({ length: 600 }, () => {
      const next = shuffle.next();
      expect(next).not.toBe(last);
      return (last = next);
    });
    expect(new Set(seen.slice(0, 5))).toEqual(new Set([1, 2, 3, 4, 5]));
    for (let i = 0; i < 6; i++) expect(seen.filter((s) => s === i).length).toBeGreaterThan(80);
  });

  it('peaks in the drops of the song and rests in its breakdowns', () => {
    for (const drop of [96, 130, 256, 320, 384]) expect(powerAt(drop)).toBe(1);
    for (const rest of [0, 170, 200, 360]) expect(powerAt(rest)).toBeLessThan(0.5);
    expect(powerAt(255)).toBeGreaterThan(powerAt(240));
    expect(powerAt(255)).toBeLessThan(1);
    expect(powerAt(423)).toBeGreaterThan(0);
  });
});
