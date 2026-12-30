import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../src/core/Game';
import type { Scene } from '../src/core/Scene';
import { LEVELS } from '../src/levels';
import { markerAt, RULES } from '../src/levels/drop/rules';
import type { Level } from '../src/levels/Level';
import { MISS, PERFECT } from '../src/levels/ratings';
import { PlayScene } from '../src/scenes/PlayScene';
import { TitleScene } from '../src/scenes/TitleScene';
import { type Browser, openBrowser } from './support/browser';

const BUILD = RULES.buildStart;
/** Short, to catch the marker right where a test wants it. */
const FRAME = 1 / 240;

/** The parts of the level that say how it is going. */
interface Inside extends Level {
  sound: { now: { part: string; at: number } };
}

let browser: Browser;
let game: Game;
let level: Inside;

beforeEach(async () => {
  browser = openBrowser(390, 760);
  game = new Game(browser.canvas as unknown as HTMLCanvasElement, () => new TitleScene());
  game.start();
  const scene: Scene = new PlayScene(LEVELS.find((l) => l.id === 'drop')!, false);
  game.go(scene);
  level = await vi.waitFor(() => {
    const { level } = scene as unknown as { level: Inside | null };
    if (!level) throw new Error('still loading');
    return level;
  });
  // The ready-made vocal takes a moment.
  await new Promise((resolve) => setTimeout(resolve, 30));
  browser.run(0.2, FRAME);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const now = () => level.sound.now;
const press = () => game.scene!.keyDown!(' ', false);
/** Lets the show go on until `ready`. */
const until = (ready: () => boolean) => {
  for (let i = 0; i < 12000 && !ready(); i++) browser.run(FRAME, FRAME);
  expect(ready()).toBe(true);
};
const marker = () => Math.abs(markerAt(now().at - RULES.delay, BUILD));

describe('perfect the drop', () => {
  it('drops the beat after a tap on the target', () => {
    press();
    until(() => now().at > BUILD - 0.5 && marker() < 0.02);
    press();
    until(() => now().part === 'vocal');
    expect(level.won).toBe(false);
    until(() => level.won);
    expect(now().part).toBe('drop');
    expect(level.rating).toBe(PERFECT);
    browser.run(1, FRAME);
    expect(game.save.rating('drop')).toBe(PERFECT);
  });

  it('falls flat after a tap beside it, and can be tried again', () => {
    press();
    until(() => now().at > BUILD && marker() > 0.5);
    press();
    expect(now().part).toBe('flop');
    expect(level.rating).toBe(MISS);
    until(() => now().part === 'party');
    expect(level.won).toBe(false);
    press();
    until(() => now().part === 'build');
  });

  it('falls flat without a tap', () => {
    press();
    until(() => now().part === 'flop');
    expect(level.won).toBe(false);
  });

  it('lets a tap go by before there is a target', () => {
    press();
    until(() => now().at > 2);
    press();
    expect(now().part).toBe('build');
  });
});
