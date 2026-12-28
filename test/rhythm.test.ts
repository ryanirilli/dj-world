import { describe, expect, it } from 'vitest';
import { align, place, settle, syllables } from '../src/audio/rhythm';

const BPM = 120;
/** "Let the beat drop", a tenth of a second for every sound. */
const SOUNDS = 'lˈɛt ðə bˈit dɹˈɑp!';
const line = syllables(SOUNDS, [...SOUNDS].map(() => 0.1));

describe('rhythm', () => {
  it('hears the syllables, which are strong, and where words begin', () => {
    expect(line.map((s) => s.stress)).toEqual([1, 0, 1, 1]);
    expect(line[0]!.word).toBeCloseTo(0);
    expect(line[0]!.at).toBeCloseTo(0.1);
    expect(line[1]!.word).toBeCloseTo(0.5);
    expect(line[1]!.at).toBeCloseTo(0.6);
    const two = syllables('pˈɑɹti', [0.1, 0.1, 0.1, 0.1, 0.1, 0.1]);
    expect(two.map((s) => s.word)).toEqual([0, null]);
  });

  it('moves a syllable to where its vowel is heard', () => {
    const rate = 24000;
    const tone = Float32Array.from({ length: rate }, (_, i) => (i / rate > 0.3 && i / rate < 0.5 ? 0.5 * Math.sin((i / rate) * 600 * 2 * Math.PI) : 0));
    const [s] = settle([{ at: 0.34, word: 0.25, stress: 1, rest: false }], tone, rate);
    expect(Math.abs(s!.at - 0.3)).toBeLessThan(0.012);
    expect(s!.word).toBe(0.25);
  });

  it('puts every syllable on the grid, in order, and the last strong one on a beat', () => {
    for (const pace of [1, 1.25, 1.45]) {
      const beats = place(line, BPM, pace, 7);
      beats.forEach((b, i) => {
        expect(b * 4).toBe(Math.round(b * 4));
        if (i) expect(b).toBeGreaterThan(beats[i - 1]!);
      });
      expect(beats.at(-1)! % 1).toBe(0);
    }
  });

  it('counts one word to a beat', () => {
    const count = syllables('θɹˈi, tˈu, wˈʌn, ɡˈO!', Array(22).fill(0.05));
    expect(place(count, BPM, 1.25, 7)).toEqual([0, 1, 2, 3]);
  });

  it('copes with more syllables than there is room for, and with none', () => {
    const many = syllables('ta '.repeat(40), Array(120).fill(0.05));
    const beats = place(many, BPM, 1, 4);
    expect(beats).toHaveLength(40);
    expect(beats.at(-1)).toBeLessThan(80 / 4);
    expect(place([], BPM, 1, 4)).toEqual([]);
    expect(align([], [], BPM, 1, { pace: 1, hold: 1 }).pieces).toEqual([{ to: [0, 1], from: [0, 1] }]);
  });

  it('lines the vowels up with their beats, and leaves no holes', () => {
    const beats = place(line, BPM, 1.25, 7);
    const { pieces, lead } = align(line, beats, BPM, 1.9, { pace: 1.25, hold: 0.9 });
    pieces.slice(1).forEach((p, i) => expect(p.to[0]).toBeCloseTo(pieces[i]!.to[1]));
    line.forEach((s, i) => {
      const piece = pieces.find((p) => p.from && Math.abs(p.from[0] - s.at) < 1e-9)!;
      expect(piece.to[0]).toBeCloseTo(lead + beats[i]! * 0.5);
    });
  });
});
