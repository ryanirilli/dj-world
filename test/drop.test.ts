import { describe, expect, it } from 'vitest';
import { peaks, tidy } from '../src/audio/vocal';
import { fitBuild, fitVocal, partAt, roll, RULES } from '../src/levels/drop/rules';

const RATE = 8000;
/** Silence, then a tone, then silence again. */
const take = (before: number, tone: number, after: number, level = 0.3) =>
  Float32Array.from({ length: Math.round((before + tone + after) * RATE) }, (_, i) => {
    const t = i / RATE;
    return t >= before && t < before + tone ? Math.sin(t * 2 * Math.PI * 300) * level : 0;
  });

describe('timeline', () => {
  it('snaps the crescendo to whole bars within its limits', () => {
    expect(fitBuild(17)).toBe(16);
    expect(fitBuild(-3)).toBe(RULES.buildMin);
    expect(fitBuild(99)).toBe(RULES.buildMax);
  });

  it('gives a vocal a gap that fits it and ends on a beat', () => {
    expect(fitVocal(0.6)).toBe(2);
    expect(fitVocal(2.8)).toBe(4);
    expect(fitVocal(18)).toBe(RULES.vocalMax);
  });

  it('goes from crescendo to vocal to drop', () => {
    expect(partAt(-0.2, 8, 4)).toEqual({ part: 'build', at: 0 });
    expect(partAt(7.9, 8, 4).part).toBe('build');
    expect(partAt(8, 8, 4)).toEqual({ part: 'vocal', at: 0 });
    expect(partAt(12, 8, 4)).toEqual({ part: 'drop', at: 0 });
  });
});

describe('roll', () => {
  it('only ever speeds up, stays inside the crescendo and starts on its first beat', () => {
    for (let beats = RULES.buildMin; beats <= RULES.buildMax; beats += RULES.buildStep) {
      const hits = roll(beats);
      expect(hits[0]).toEqual({ beat: 0, t: 0 });
      expect(hits.at(-1)!.beat).toBeLessThan(beats);
      const gaps = hits.slice(1).map((h, i) => h.beat - hits[i]!.beat);
      gaps.slice(1).forEach((gap, i) => expect(gap).toBeLessThanOrEqual(gaps[i]!));
      expect(gaps.at(-1)).toBe(0.125);
    }
  });
});

describe('tidy', () => {
  it('cuts the silence off both ends', () => {
    const out = tidy(take(1, 0.8, 1.5), RATE, 4)!.samples;
    expect(out.length / RATE).toBeGreaterThan(0.8);
    expect(out.length / RATE).toBeLessThan(1);
  });

  it('makes a quiet voice loud', () => {
    const out = tidy(take(0.2, 0.5, 0.2, 0.05), RATE, 4)!.samples;
    expect(Math.max(...out)).toBeCloseTo(0.9, 1);
  });

  it('keeps to the limit, and starts and ends without a click', () => {
    const out = tidy(take(0, 3, 0), RATE, 2)!.samples;
    expect(out.length).toBe(2 * RATE);
    expect(Math.abs(out[0]!)).toBe(0);
    expect(Math.abs(out.at(-1)!)).toBe(0);
  });

  it('says so when there was nothing to hear', () => {
    expect(tidy(new Float32Array(RATE), RATE, 2)).toBeNull();
    expect(tidy(new Float32Array(0), RATE, 2)).toBeNull();
  });
});

describe('peaks', () => {
  it('scales the loudest slice to 1', () => {
    expect(peaks(Float32Array.from([0, 0.2, -0.4, 0.1]), 2)).toEqual([0.5, 1]);
  });
});
