import { INK } from '../../../art/palette';
import { drawBack, drawHero } from '../../../art/people';
import { drawBooth } from '../../../art/props';
import { GLOWS } from '../../../art/screens';
import { drawPalm, turn } from '../../../art/sky';
import { array, deckFront, table, tower, truss } from '../../../art/stage';
import { noise, offTheFloor, pulse } from '../../../core/math';
import { box, type G, rect } from '../../../ui/pixels';
import { crowd } from '../effects';
import { dusk, haze } from '../evening';
import { faded, MARGIN } from '../layers';
import { marquee, shotsAt, skyBeams, wall } from '../stage';
import type { Scene } from './Scene';

export const hands: Scene = {
  id: 'hands',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.56, night, { sun: 0.12, moon: w > h ? 0.8 : 0.93, moonY: w > h ? h * 0.11 : Math.max(34, h * 0.13) });
  },
  middle: {
    near: 0.3,
    draw(g, w, h) {
      drawPalm(g, w * 0.07, h * 0.62, Math.round(h * 0.36));
      drawPalm(g, w * 0.93, h * 0.62, Math.round(h * 0.4), { flip: true, seed: 4 });
      // The stage in the distance.
      const sw = Math.min(w * 0.62, 190);
      const x = Math.round((w - sw) / 2);
      const top = Math.round(h * 0.2);
      for (const side of [-1, 1]) {
        tower(g, side < 0 ? x - 14 : x + sw + 5, top - 2, h * 0.4);
        array(g, side < 0 ? x - 38 : x + sw + 17, top + 16, Math.max(2, Math.floor((h * 0.3) / 12)), side);
        rect(g, side < 0 ? x - 38 : x + sw + 5, top + 2, 34, 3, INK);
      }
      truss(g, x - 14, top, sw + 28);
      box(g, x - 4, top + 5, sw + 8, h * 0.3 + 6, '#544f8a', INK);
      deckFront(g, -MARGIN, h * 0.58, w + MARGIN * 2, h);
    },
  },
  draw(s) {
    const { g, w, h, beat, power } = s;
    s.depth(0.3);
    const cx = Math.round(w / 2);
    const sw = Math.min(w * 0.62, 190);
    const r = { x: Math.round(cx - sw / 2), y: Math.round(h * 0.2 + 5), w: Math.round(sw), h: Math.round(h * 0.3) };
    wall(g, r, beat, power, 0.42, h * 0.53 - 46 - r.y);
    const size = h * 0.2 > 50 ? 24 : 16;
    skyBeams(g, shotsAt(beat, power), r.x - 14, r.x + r.w + 14, Math.round(h * 0.2) - 8, w);
    marquee(g, cx, Math.max(size / 2 + 9, h * 0.2 - 14 - size / 2), size, beat);
    // The DJ leads the sway, stepping from side to side and bouncing on the beat.
    const sway = Math.sin((beat * Math.PI) / 2);
    drawHero(g, cx + sway * 4, h * 0.53 - 32 - (!s.calm && offTheFloor(beat) ? 2 : 0), 'win', 'happy', sway);
    drawBooth(g, cx, h * 0.53 + 2, { a: beat, b: beat, level: 0.4 + power * 0.6 });
    table(g, cx, h * 0.53 + 2, beat, GLOWS.candy.slice(1, 5));
    // Everyone sways together, two beats each way.
    s.depth(0.5);
    crowd(g, w, {
      floor: h * 0.8,
      height: h * 0.2,
      beat,
      energy: 0.95,
      calm: true,
      light: { shade: haze(s.night), dark: [0.4, 0.62], rim: turn(['#ffb87a', '#ff7aa0', '#a05ad0'], s.night) },
    });
    const u = Math.min(h / 128, w / 70, 2.2);
    const line = (g: G, row: number, size: number) => {
      const gap = 41 * u * size;
      const count = Math.ceil(w / gap / 2) * 2 + 3;
      for (let i = 0; i < count; i++) {
        const k = i - (count - 1) / 2;
        const bounce = s.calm ? 0 : pulse(beat + noise(k + row * 9) * 0.1) * 2 * u;
        drawBack(g, cx + (k + row / 2) * gap, h * (row ? 0.87 : 0.77) - bounce, u * size, sway + Math.sin(k * 2.1 + row) * 0.12, k * 3 + row * 4 + 40);
      }
    };
    s.depth(0.75);
    faded(g, w, h, haze(s.night), 0.34, (g) => line(g, 0, 0.74));
    s.depth(1.2);
    line(g, 1, 1.05);
  },
};
