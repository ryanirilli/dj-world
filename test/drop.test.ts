import { describe, expect, it } from 'vitest';
import { peaks, tidy } from '../src/audio/vocal';
import { fitBuild, fitVocal, isOpen, judge, markerAt, partAt, roll, RULES, scoreOf } from '../src/levels/drop/rules';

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

describe('marker', () => {
  it('is in the middle as the crescendo peaks, however long it is', () => {
    for (let build = RULES.buildMin; build <= RULES.buildMax; build += RULES.buildStep) {
      expect(markerAt(build, build)).toBeCloseTo(0);
      expect(isOpen(build - RULES.opens - 0.01, build)).toBe(false);
      expect(isOpen(build, build)).toBe(true);
    }
  });

  it('goes back and forth without ever leaving the line or jumping', () => {
    for (let beat = 0; beat < 20; beat += 0.05) {
      expect(Math.abs(markerAt(beat, 8))).toBeLessThanOrEqual(1);
      expect(Math.abs(markerAt(beat + 0.05, 8) - markerAt(beat, 8))).toBeLessThan((2 / RULES.sweep.fast) * 0.05 + 1e-6);
    }
  });

  it('comes past the target a few times before the crescendo gives up', () => {
    let passes = 0;
    for (let beat = 8 - RULES.opens; beat < 8 + RULES.hold; beat += 0.01) {
      if (Math.sign(markerAt(beat, 8)) !== Math.sign(markerAt(beat + 0.01, 8))) passes++;
    }
    expect(passes).toBe(4);
  });

  it('only ever gets faster on the way up, from its slowest to its fastest', () => {
    for (let build = RULES.buildMin; build <= RULES.buildMax; build += RULES.buildStep) {
      const speeds: number[] = [];
      for (let beat = 0; beat < build; beat += 0.01) {
        const [a, b, c] = [0, 0.001, 0.002].map((d) => markerAt(beat + d, build)) as [number, number, number];
        // Leaves out the moments when it turns around.
        if (Math.abs(b - a - (c - b)) < 1e-5) speeds.push(Math.abs(c - a) / 0.002);
      }
      speeds.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(speeds[i]! - 1e-6));
      expect(speeds[0]).toBeCloseTo(2 / RULES.sweep.slow, 1);
      expect(speeds.at(-1)).toBeCloseTo(2 / RULES.sweep.fast, 1);
    }
  });

  it('judges both sides of the target alike', () => {
    for (const side of [-1, 1]) {
      expect(judge(side * 0.02)).toBe('perfect');
      expect(judge(side * 0.15)).toBe('good');
      expect(judge(side * 0.3)).toBe('miss');
    }
  });
});

describe('score', () => {
  it('is full in the middle, falls all the way to the edge, and is the same on both sides', () => {
    expect(scoreOf(0)).toBe(1000);
    expect(scoreOf(RULES.target)).toBe(100);
    for (let off = 0; off < RULES.target; off += 0.005) {
      expect(scoreOf(off + 0.005)).toBeLessThanOrEqual(scoreOf(off));
      expect(scoreOf(-off)).toBe(scoreOf(off));
      expect(scoreOf(off) % 10).toBe(0);
    }
  });
});

describe('roll', () => {
  it('keeps going at full speed for as long as it is held', () => {
    const held = roll(8, 4).filter((h) => h.beat >= 8);
    expect(held).toHaveLength(32);
    expect(held.every((h) => h.t === 1)).toBe(true);
  });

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
