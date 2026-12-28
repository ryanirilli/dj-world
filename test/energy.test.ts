import { describe, expect, it } from 'vitest';
import { deliver, ENERGIES } from '../src/audio/energy';

const RATE = 24000;
/** A buzzing vowel at `pitch`, with silence around it. */
const vowel = (pitch: number, seconds = 1) =>
  Float32Array.from({ length: (seconds + 0.2) * RATE }, (_, i) => {
    const t = i / RATE - 0.1;
    if (t < 0 || t > seconds) return 0;
    let v = 0;
    for (let n = 1; n < 12; n++) v += Math.cos(2 * Math.PI * pitch * n * t) / n;
    return v * 0.15;
  });

/** Pitch in the middle, from the best match of the sound with itself. */
const pitchOf = (x: Float32Array): number => {
  const from = Math.round(x.length * 0.4);
  let best = 0;
  let at = 0;
  for (let lag = 50; lag < 400; lag++) {
    let sum = 0;
    for (let i = 0; i < 2000; i++) sum += x[from + i]! * x[from + i + lag]!;
    if (sum > best * 1.02) [best, at] = [sum, lag];
  }
  return RATE / at;
};

describe('moods', () => {
  it('raises the pitch from chill to pumped to hyped', () => {
    for (const pitch of [100, 220]) {
      const heard = [ENERGIES.chill, ENERGIES.pumped, { ...ENERGIES.hyped, crowd: 0 }].map((e) => pitchOf(deliver(vowel(pitch), RATE, e)[0]));
      expect(heard[0]).toBeLessThan(pitch);
      expect(heard[1]).toBeGreaterThan(pitch * 1.1);
      expect(heard[2]).toBeGreaterThan(heard[1]! * 1.05);
    }
  });

  it('plays each piece of the line when it is asked to, with silence in the pauses', () => {
    const e = { ...ENERGIES.pumped };
    const [out] = deliver(vowel(150), RATE, e, [
      { to: [0, 0.3], from: [0.2, 0.6] },
      { to: [0.3, 0.6], from: null },
      { to: [0.6, 0.9], from: [0.6, 0.9] },
    ]);
    const loud = (from: number, to: number) => Math.max(...out.slice(from * RATE, to * RATE).map(Math.abs));
    expect(out.length / RATE).toBeCloseTo(0.9, 2);
    expect(loud(0.05, 0.28)).toBeGreaterThan(0.3);
    expect(loud(0.33, 0.57)).toBeLessThan(0.02);
    expect(loud(0.62, 0.85)).toBeGreaterThan(0.3);
  });

  it('copes with silence and with next to nothing', () => {
    for (const x of [new Float32Array(RATE), new Float32Array(10)]) {
      for (const e of Object.values(ENERGIES)) for (const side of deliver(x, RATE, e)) expect(side.every(Number.isFinite)).toBe(true);
    }
  });
});
