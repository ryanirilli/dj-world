import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../src/core/Game';
import type { Scene } from '../src/core/Scene';
import { LEVELS } from '../src/levels';
import type { Level } from '../src/levels/Level';
import { PASS, PERFECT } from '../src/levels/ratings';
import { isOn, RULES, type Target, type Targets } from '../src/levels/visuals/rules';
import { PlayScene } from '../src/scenes/PlayScene';
import { TitleScene } from '../src/scenes/TitleScene';
import { type Browser, openBrowser } from './support/browser';

/** The parts of the level that say what there is to tap, and where. */
interface Inside extends Level {
  targets: Targets;
  spotOf(t: Target): [number, number];
}

let browser: Browser;
let level: Inside;

beforeEach(async () => {
  browser = openBrowser(390, 760);
  const game = new Game(browser.canvas as unknown as HTMLCanvasElement, () => new TitleScene());
  game.start();
  const scene: Scene = new PlayScene(LEVELS.find((l) => l.id === 'visuals-2')!, false);
  game.go(scene);
  level = await vi.waitFor(() => {
    const { level } = scene as unknown as { level: Inside | null };
    if (!level) throw new Error('still loading');
    return level;
  });
});

const tapNext = () => {
  const [next] = level.targets.live;
  if (!next) return;
  const [x, y] = level.spotOf(next);
  level.pointerDown!({ id: 1, x, y });
};

describe('visuals', () => {
  it('is won by tapping targets in the middle, well inside the time', () => {
    for (let s = 0; s < RULES.seconds / 2 && !level.won; s += 0.1) {
      browser.run(0.1);
      tapNext();
    }
    expect(level.won).toBe(true);
    // Tapped as soon as they show up, so ahead of the beat.
    expect(level.rating).toBe(PASS);
    browser.run(RULES.seconds);
    expect(level.lost).toBeNull();
  });

  it('is dope af when it is all on the beat', () => {
    for (let s = 0; s < RULES.seconds && !level.won; s += 0.05) {
      browser.run(0.05);
      const [next] = level.targets.live;
      if (next && isOn(next, (level as unknown as { beat: number }).beat)) tapNext();
    }
    expect(level.won).toBe(true);
    expect(level.rating).toBe(PERFECT);
  });

  it('is lost when the clock runs out, and then taps do nothing', () => {
    browser.run(RULES.seconds - 1);
    expect(level.lost).toBeNull();
    browser.run(1.5);
    expect(level.lost?.title).toBe("TIME'S UP!");
    expect(level.targets.live).toHaveLength(0);
    level.pointerDown!({ id: 1, x: 50, y: 100 });
    expect(level.targets.hits).toBe(0);
  });
});
