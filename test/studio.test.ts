import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Syllable } from '../src/audio/rhythm';
import type { Said, Singer } from '../src/audio/Singer';
import { type Line, READY_LINE } from '../src/levels/drop/line';
import { Studio } from '../src/levels/drop/Studio';
import { openBrowser } from './support/browser';

const RATE = 24000;
/** Half a second of a plain tone. */
const tone = (): Float32Array => Float32Array.from({ length: RATE / 2 }, (_, i) => Math.sin(i * 0.05) * 0.4);
const spoken = (): Syllable[] => [{ at: 0.1, word: 0, stress: 1, rest: false }];
const ctx = {} as BaseAudioContext;

/** How the next lines go: a promise to wait for, null for nothing to hear, or an error. */
let answers: (Promise<Said> | Said | null | Error)[] = [];
let singers = 0;
let asked: string[] = [];
const newSinger = (): Singer => {
  singers++;
  const say = async (words: string): Promise<Said | null> => {
    asked.push(words);
    const answer = answers.length ? await answers.shift()! : { samples: tone(), syllables: spoken() };
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { loaded: 0.5, say } as unknown as Singer;
};
const readyMade = vi.fn(async (): Promise<Line> => ({ samples: tone(), rate: RATE, syllables: spoken(), words: READY_LINE }));

let studio: Studio;
beforeEach(() => {
  openBrowser();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  [answers, asked, singers] = [[], [], 0];
  readyMade.mockClear();
  studio = new Studio(newSinger, readyMade);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the studio', () => {
  it('has a line ready before the voices are there', async () => {
    expect(await studio.record(ctx)).toEqual({});
    expect(studio.vocal!.words).toBe(READY_LINE);
    expect(studio.recording).toBe(false);
    expect(singers).toBe(0);
  });
  it('keeps the words that were typed', async () => {
    studio.words = 'Hello Ibiza';
    expect(await studio.record(ctx)).toEqual({});
    expect(studio.vocal!.words).toBe('Hello Ibiza');
    expect(studio.words).toBe('Hello Ibiza');
  });
  it('tries again with new voices when the first ones fail', async () => {
    studio.words = 'Hello';
    answers = [new Error('out of memory')];
    expect(await studio.record(ctx)).toEqual({});
    expect(singers).toBe(2);
    expect(studio.vocal!.words).toBe('Hello');
  });
  it('falls back on the ready line, and remembers what was typed', async () => {
    studio.words = 'Hello';
    answers = [new Error('no'), new Error('no')];
    expect(await studio.record(ctx)).toEqual({ problem: 'VOICES DID NOT LOAD' });
    expect(studio.vocal!.words).toBe(READY_LINE);
    expect(studio.words).toBe(READY_LINE);
    expect(studio.draft).toBe('Hello');
  });
  it('asks for other words when there is nothing to hear', async () => {
    studio.words = '...';
    answers = [null];
    expect(await studio.record(ctx)).toEqual({ problem: 'TRY OTHER WORDS' });
    expect(singers).toBe(1);
  });
  it('says so when even the ready line is missing', async () => {
    readyMade.mockRejectedValueOnce(new Error('offline'));
    expect(await studio.record(ctx)).toEqual({ problem: 'VOICES DID NOT LOAD' });
    expect(studio.vocal).toBe(null);
    expect(studio.recording).toBe(false);
  });
  it('only uses the latest of several recordings', async () => {
    let finish = (_said: Said) => {};
    answers = [new Promise<Said>((resolve) => (finish = resolve))];
    studio.words = 'First';
    const first = studio.record(ctx);
    studio.words = 'Second';
    expect(await studio.record(ctx)).toEqual({});
    finish({ samples: tone(), syllables: spoken() });
    expect(await first).toBe(null);
    expect(studio.vocal!.words).toBe('Second');
  });
  it('performs the same line in another mood without asking for it again', async () => {
    studio.words = 'Hello';
    await studio.record(ctx);
    const [before, times] = [studio.vocal, asked.length];
    studio.mood = 'hyped';
    expect(studio.vocal).not.toBe(before);
    expect(studio.vocal!.words).toBe('Hello');
    expect(asked).toHaveLength(times);
  });
});
