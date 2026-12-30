import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../src/core/Game';
import type { Scene } from '../src/core/Scene';
import { LEVELS } from '../src/levels';
import type { Level } from '../src/levels/Level';
import { PlayScene } from '../src/scenes/PlayScene';
import { TitleScene } from '../src/scenes/TitleScene';
import { openBrowser } from './support/browser';

/** The parts of the level that say where the DJ is headed, and where the picture is. */
interface Inside extends Level {
  street: { target: number };
  l: { kerb: number; pitch: number };
}

let level: Inside;

beforeEach(async () => {
  const browser = openBrowser(390, 760);
  const game = new Game(browser.canvas as unknown as HTMLCanvasElement, () => new TitleScene());
  game.start();
  const scene: Scene = new PlayScene(LEVELS.find((l) => l.id === 'promoter')!, false);
  game.go(scene);
  level = await vi.waitFor(() => {
    const { level } = scene as unknown as { level: Inside | null };
    if (!level) throw new Error('still loading');
    return level;
  });
  browser.run(0.2);
});

const lane = () => level.street.target;
/** Slides a finger along these heights and lifts it. */
const slide = (x: number, ...ys: number[]) => {
  level.pointerDown!({ id: 1, x, y: ys[0]! });
  for (const y of ys.slice(1)) level.pointerMove!({ id: 1, x, y });
  level.pointerUp!({ id: 1, x, y: ys.at(-1)! });
};

describe('promoter lanes', () => {
  it('steps one lane for a swipe, however long it is and wherever it starts', () => {
    const top = level.l.kerb - level.l.pitch * 2.5;
    expect(lane()).toBe(1);
    slide(40, top, top + 30, top + 80, top + 140);
    expect(lane()).toBe(2);
    slide(40, 100, 60, 10);
    expect(lane()).toBe(1);
    slide(40, 100, 60, 10);
    expect(lane()).toBe(0);
  });

  it('counts a flick that was only seen as it ended', () => {
    level.pointerDown!({ id: 1, x: 40, y: 100 });
    level.pointerUp!({ id: 1, x: 44, y: 160 });
    expect(lane()).toBe(2);
  });

  it('ignores a swipe to the side, and still goes to a lane that is tapped', () => {
    level.pointerDown!({ id: 1, x: 20, y: 50 });
    level.pointerMove!({ id: 1, x: 120, y: 75 });
    level.pointerUp!({ id: 1, x: 120, y: 75 });
    expect(lane()).toBe(1);
    slide(40, level.l.kerb - level.l.pitch * 2.5);
    expect(lane()).toBe(0);
  });
});
