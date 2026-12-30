import { describe, expect, it, vi } from 'vitest';
import { Game } from '../src/core/Game';
import { Save } from '../src/core/Save';
import type { Scene } from '../src/core/Scene';
import { LEVELS } from '../src/levels';
import { RULES } from '../src/levels/ibiza/rules';
import type { Level } from '../src/levels/Level';
import { inShort, resultOf } from '../src/levels/results';
import { PlayScene } from '../src/scenes/PlayScene';
import { TitleScene } from '../src/scenes/TitleScene';
import { openBrowser } from './support/browser';

const { recap } = RULES;

describe('the results of a career', () => {
  const list = (save: Save) => LEVELS.map((l) => inShort(resultOf(l, save), !!l.finale));

  it('are the best times and the best rating', () => {
    const save = new Save(null);
    expect(list(save)).toEqual(['NOT YET', 'NOT YET', 'NOT YET', 'NOT YET', 'HEADLINED']);
    save.win('bedroom', 24.31);
    save.win('promoter', 41.68);
    save.win('visuals-2', 14);
    save.rate('drop', 3);
    expect(list(save)).toEqual(['24.3 SEC', '41.7 SEC', '14.0 SEC', 'LOW KEY FIRE', 'HEADLINED']);
  });

  it('all come by before the drop', () => {
    expect(recap.from + recap.each * LEVELS.filter((l) => !l.finale).length).toBe(recap.ready);
    expect(recap.ready).toBeLessThan(recap.count);
    expect(recap.count).toBeLessThan(recap.drop);
  });
});

describe('the finale', () => {
  it('ends with a card, and lets the player dance on after it', async () => {
    const browser = openBrowser(390, 760);
    const game = new Game(browser.canvas as unknown as HTMLCanvasElement, () => new TitleScene());
    game.start();
    const scene = new PlayScene(LEVELS.at(-1)!, false);
    game.go(scene as Scene);
    const inside = scene as unknown as { level: Level | null; overlay: { items: { label: string; action: () => void }[] } | null };
    await vi.waitFor(() => {
      if (!inside.level) throw new Error('still loading');
    });
    const beat = 60 / 132;
    browser.run((recap.end - 4) * beat, 0.1);
    expect(inside.overlay).toBeNull();
    browser.run(6 * beat, 0.1);
    expect(inside.overlay?.items.map((i) => i.label)).toEqual(['SHARE MY SET', 'DANCE ON', 'MAIN MENU']);
    expect(game.save.beaten('ibiza')).toBe(true);
    inside.overlay!.items[1]!.action();
    browser.run(3, 0.1);
    expect(inside.overlay).toBeNull();
  });
});
