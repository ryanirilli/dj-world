import { describe, expect, it } from 'vitest';
import { CREW, type DJ, dj } from '../src/core/dj';
import { Save } from '../src/core/Save';

/** Storage that starts out with `text` in it. */
function storage(text: string | null = null) {
  let kept = text;
  return { getItem: () => kept, setItem: (_key: string, value: string) => void (kept = value) };
}
const MISS_NEON: DJ = { ...CREW[1]!, name: 'MISS NEON' };

describe('progress', () => {
  it('is still there on the next visit', () => {
    const disk = storage();
    new Save(disk).win('bedroom', 42.5);
    const later = new Save(disk);
    expect(later.beaten('bedroom')).toBe(true);
    expect(later.best('bedroom')).toBe(42.5);
    expect(later.beaten('promoter')).toBe(false);
  });
  it('keeps the best time only', () => {
    const save = new Save(storage());
    expect(save.win('bedroom', 40)).toBe(true);
    expect(save.win('bedroom', 50)).toBe(false);
    expect(save.best('bedroom')).toBe(40);
    expect(save.win('bedroom', 30)).toBe(true);
    expect(save.best('bedroom')).toBe(30);
  });
});

describe('high scores', () => {
  it('keeps the highest, apart from the times', () => {
    const disk = storage();
    const save = new Save(disk);
    expect(save.score('drop', 400)).toBe(true);
    expect(save.score('drop', 300)).toBe(false);
    expect(save.score('drop', 900)).toBe(true);
    save.win('drop', 12);
    const later = new Save(disk);
    expect(later.highScore('drop')).toBe(900);
    expect(later.best('drop')).toBe(12);
  });
  it('starts empty for someone who played before there were any', () => {
    const save = new Save(storage('{"best":{"drop":31}}'));
    expect(save.beaten('drop')).toBe(true);
    expect(save.highScore('drop')).toBeUndefined();
    expect(save.score('drop', 100)).toBe(true);
  });
});

describe("the player's DJ", () => {
  it('is still there on the next visit, and in the game', () => {
    const disk = storage();
    const save = new Save(disk);
    expect(save.hasDJ).toBe(false);
    save.keepDJ(MISS_NEON);
    expect(new Save(disk).hasDJ).toBe(true);
    expect(dj).toEqual(MISS_NEON);
  });
  it('does not cost the progress made before', () => {
    const disk = storage();
    const save = new Save(disk);
    save.win('bedroom', 40);
    save.keepDJ(MISS_NEON);
    expect(new Save(disk).best('bedroom')).toBe(40);
  });
});

describe('a save file that went wrong', () => {
  it.each(['', '{', 'null', '7', '"x"', '[]', '{"best":7}', '{"best":null}', '{"dj":3}'])('%j starts fresh', (text) => {
    const save = new Save(storage(text));
    expect(save.beaten('bedroom')).toBe(false);
    expect(save.win('bedroom', 40)).toBe(true);
  });
  it('loses only the times that make no sense', () => {
    const save = new Save(storage('{"best":{"bedroom":"fast","promoter":31}}'));
    expect(save.beaten('bedroom')).toBe(false);
    expect(save.best('promoter')).toBe(31);
  });
});

describe('a browser that keeps nothing', () => {
  const refuse = () => {
    throw new Error('blocked');
  };
  it.each([['blocks storage', { getItem: refuse, setItem: refuse }], ['has none', null]])('%s: the visit still counts', (_, disk) => {
    const save = new Save(disk);
    expect(save.win('bedroom', 40)).toBe(true);
    save.keepDJ(MISS_NEON);
    expect(save.beaten('bedroom')).toBe(true);
    expect(save.hasDJ).toBe(true);
  });
});
