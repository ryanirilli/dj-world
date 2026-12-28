import { describe, expect, it } from 'vitest';
import { RULES, Taps } from '../src/levels/visuals/rules';

describe('Taps', () => {
  it('counts taps on the beat, a little early or late', () => {
    const taps = new Taps();
    expect(taps.tap(1)).toBe(true);
    expect(taps.tap(1.8)).toBe(true);
    expect(taps.tap(3.25)).toBe(true);
    expect(taps.hits).toBe(3);
  });

  it('misses between beats, and keeps what was won', () => {
    const taps = new Taps();
    taps.tap(1);
    expect(taps.tap(2.5)).toBe(false);
    expect(taps.tap(3.6)).toBe(false);
    expect(taps.hits).toBe(1);
  });

  it('takes one tap for each beat', () => {
    const taps = new Taps();
    expect(taps.tap(0.95)).toBe(true);
    expect(taps.tap(1.05)).toBe(false);
    expect(taps.tap(2)).toBe(true);
  });

  it('is won by 16 hits, in a row or not', () => {
    const taps = new Taps();
    for (let beat = 0; beat < RULES.hits * 2; beat++) {
      expect(taps.won).toBe(false);
      taps.tap(beat % 2 ? beat + 0.45 : beat);
      if (taps.won) break;
    }
    expect(taps.won).toBe(true);
    expect(taps.progress).toBe(1);
    expect(taps.step).toBe(2);
  });

  it('is hardly moved by hammering', () => {
    const taps = new Taps();
    for (let at = 0; at < 16; at += 0.13) taps.tap(at);
    expect(taps.hits).toBeLessThan(4);
  });
});
