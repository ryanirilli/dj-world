import { describe, expect, it } from 'vitest';
import { cleanName, CREW, type DJ, EYEWEAR, HEADWEAR, lookKey, type Part, PARTS, readDJ, shuffle, toggle, type Wear, WEARS } from '../src/core/dj';

describe('a DJ name', () => {
  it('comes out in letters the game can draw', () => {
    expect(cleanName('  dj   zoë ')).toBe('DJ ZOE');
    expect(cleanName('it’s mé 🎧!')).toBe("IT'S ME !");
    expect(cleanName('groß')).toBe('GROSS');
    expect(cleanName('🎧')).toBe('');
  });
  it('is never longer than the screens can hold', () => {
    expect(cleanName('abcdefghijk lmnop')).toBe('ABCDEFGHIJK');
    expect(cleanName('a'.repeat(40))).toHaveLength(12);
  });
});

describe('a saved DJ', () => {
  it('comes back as it was', () => {
    const d: DJ = { ...CREW[3]!, eyes: 'stars', skin: 'alien', wears: ['phones', 'chain'], name: 'MISS NEON' };
    expect(readDJ(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('is repaired when it is damaged', () => {
    for (const raw of [null, 7, 'x', {}, { who: 99, wears: 'cap', name: 4 }]) expect(readDJ(raw)).toEqual({ ...CREW[0], name: '' });
    expect(readDJ({ ...CREW[1], hair: 'wig', wears: ['wings', 'hat', 'crown'], name: 'x' })).toEqual({
      ...CREW[1],
      hair: CREW[0]!.hair,
      wears: ['crown'],
      name: 'X',
    });
  });
  it('from before there were parts keeps their looks', () => {
    expect(readDJ({ who: 1, wears: ['hat'], name: 'ZOE' })).toEqual({ ...CREW[1], wears: ['hat', 'hoops'], name: 'ZOE' });
    expect(readDJ({ who: 3, wears: [], name: '' })).toEqual({ ...CREW[3], wears: [], name: '' });
  });
});

describe('accessories', () => {
  const bare: DJ = { ...CREW[0]!, wears: [], name: '' };
  it('go on and off', () => {
    const on = toggle(bare, 'shades');
    expect(on.wears).toEqual(['shades']);
    expect(toggle(on, 'shades').wears).toEqual([]);
  });
  it('share a head: one hat and one pair of glasses at a time', () => {
    const all = WEARS.reduce<DJ>(toggle, bare).wears;
    expect(all.filter((w) => (HEADWEAR as readonly Wear[]).includes(w))).toEqual(['crown']);
    expect(all.filter((w) => (EYEWEAR as readonly Wear[]).includes(w))).toEqual(['visor']);
    expect(all).toHaveLength(WEARS.length - HEADWEAR.length - EYEWEAR.length + 2);
  });
});

describe('the dice', () => {
  it('always makes a DJ that can be drawn and saved, under the same name', () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const d = shuffle({ ...CREW[0]!, name: 'ZOE' }, random);
      expect(readDJ(JSON.parse(JSON.stringify(d)))).toEqual(d);
      for (const part of Object.keys(PARTS) as Part[]) expect(PARTS[part]).toContain(d[part]);
      seen.add(lookKey(d));
    }
    expect(seen.size).toBeGreaterThan(195);
  });
});
