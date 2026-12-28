import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CREW, setDJ, shuffle } from '../src/core/dj';
import { Game } from '../src/core/Game';
import type { Scene } from '../src/core/Scene';
import { LEVELS } from '../src/levels';
import { CareerScene } from '../src/scenes/CareerScene';
import { DJScene } from '../src/scenes/DJScene';
import { PlayScene } from '../src/scenes/PlayScene';
import { TitleScene } from '../src/scenes/TitleScene';
import { type Browser, openBrowser } from './support/browser';

let browser: Browser;
let game: Game;

/** The same numbers from 0 up to 1 in every run, so that a failure comes back. */
function dice(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const open = (width?: number, height?: number) => {
  browser = openBrowser(width, height);
  game = new Game(browser.canvas as unknown as HTMLCanvasElement, () => new TitleScene());
  game.start();
};

let complaints: unknown[];
beforeEach(() => {
  complaints = [];
  vi.spyOn(console, 'error').mockImplementation((e) => complaints.push(e instanceof Error ? e.stack : e));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the loop', () => {
  it('goes on after a frame that breaks', () => {
    open();
    let frames = 0;
    game.go({
      update: () => undefined,
      draw: () => {
        if (++frames === 2) throw new Error('one bad frame');
      },
    });
    browser.run(1);
    expect(frames).toBeGreaterThan(20);
    expect(complaints).toEqual([expect.stringContaining('one bad frame')]);
  });
});

/** Milliseconds for one screen. It takes under two seconds, but a busy machine can be far slower. */
const PATIENCE = 60_000;

describe('every screen survives whatever a player does to it', () => {
  const SIZES = { computer: [1280, 720], phone: [390, 760], 'phone on its side': [844, 350], 'tiny phone': [320, 520] } as const;
  const KEYS = [' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', ',', '.', 'e', '3', 'Escape', 'm'];
  const SCENES: Record<string, () => Scene> = {
    title: () => new TitleScene(),
    career: () => new CareerScene(),
    'DJ editor': () => new DJScene(() => new TitleScene()),
    ...Object.fromEntries(LEVELS.map((level) => [level.name, () => new PlayScene(level, false)])),
  };
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    it.each(Object.keys(SCENES))(`%s on a ${size}`, async (name) => {
      open(width, height);
      const random = dice(width + name.length);
      vi.spyOn(Math, 'random').mockImplementation(random);
      setDJ(shuffle({ ...CREW[0]!, name: 'MISS NEON' }, random));
      const start = () => {
        game.go(SCENES[name]!());
        return new Promise((resolve) => setTimeout(resolve, 20));
      };
      await start();
      const scene = game.scene;
      const anywhere = () => ({ id: 1, x: random() * game.view.w, y: random() * game.view.h });
      for (let i = 0; i < 30; i++) {
        // Keep playing the same screen, also when a tap has led out of it.
        if (game.scene !== scene) await start();
        const from = anywhere();
        game.scene!.pointerDown?.(from);
        game.scene!.pointerMove?.(anywhere());
        game.scene!.pointerUp?.(random() < 0.5 ? from : anywhere());
        const key = KEYS[Math.floor(random() * KEYS.length)]!;
        game.scene!.keyDown?.(key, false);
        game.scene!.keyUp?.(key);
        browser.run(0.7, 1 / 12);
        if (i === 15) browser.resize(height, width);
      }
      expect(complaints).toEqual([]);
    }, PATIENCE);
  }
});
