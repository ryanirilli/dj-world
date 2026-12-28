import { INK } from '../../../art/palette';
import { drawDJBack, drawFriend, FRIENDS } from '../../../art/people';
import { drawPalm, rock, rockTone } from '../../../art/sky';
import { wedge } from '../../../art/stage';
import { clamp, frac, noise, pulse } from '../../../core/math';
import { box, C, disc, oval, rect } from '../../../ui/pixels';
import { snowfall, sweeps } from '../effects';
import { dusk, yacht } from '../evening';
import { MARGIN } from '../layers';
import type { Scene } from './Scene';

const seaY = (h: number): number => Math.round(h * 0.4);

export const confetti: Scene = {
  id: 'confetti',
  far(g, w, h, night) {
    const hy = seaY(h);
    dusk(g, w, h, hy, night, { sun: 0.62, moon: 0.5, moonY: hy * 0.26, seed: 15 });
    yacht(g, w * 0.8, hy + 5, 0.9, night);
    yacht(g, w * 0.55, hy + 2, 0.5, night);
    rock(g, w * 0.1, hy, w * 0.36, rockTone(night));
    rect(g, -MARGIN, hy + 16, w + MARGIN * 2, h, '#241c4a');
  },
  middle: {
    near: 0.25,
    draw(g, w, h) {
      const hy = seaY(h);
      drawPalm(g, 5, hy + h * 0.16, Math.round(h * 0.44));
      drawPalm(g, w - 8, hy + h * 0.16, Math.round(h * 0.38), { flip: true, seed: 4 });
    },
  },
  draw(s) {
    const { g, w, h, beat, power, calm } = s;
    const hy = seaY(h);
    const cx = Math.round(w / 2);
    s.depth(0.2);
    sweeps(s, 0, hy + 14);
    s.depth(0.35);
    // Thousands of people: dots at the back, then heads, then faces.
    const far = 7;
    for (let row = 0; row < far; row++) {
      const y = hy + 14 + row * row * 0.55 + row * 2;
      const gap = 4 + row * 0.9;
      for (let i = 0; i * gap < w + MARGIN * 2; i++) {
        const x = i * gap - MARGIN + (row % 2) * 2;
        const id = i + row * 61;
        const up = frac(beat + noise(id) * 0.2) < 0.45;
        const tall = up && !calm ? 1 : 0;
        const size = row > 3 ? 3 : 2;
        rect(g, x, y - tall, size, size, ['#e6a272', '#a8683f', '#6a4034', '#ffcfae'][id % 4]!);
        rect(g, x, y - tall + size, size, 5, [C.red, C.blue, C.gold, C.green, C.pink, C.white][id % 6]!);
        if (noise(id + 5) < 0.3 + power * 0.5) rect(g, x + (id % 2 ? size : -1), y - tall - (up ? 3 : 1), 1, 4, '#c07d50');
      }
    }
    const top = hy + 14 + far * far * 0.55 + far * 2 + 6;
    const rows = Math.max(2, Math.ceil((h - top) / 24));
    s.depth(0.55);
    for (let row = 0; row < rows; row++) {
      const n = Math.ceil((w + MARGIN * 2) / 23) + 1;
      for (let i = 0; i < n; i++) {
        const id = i * 5 + row * 7;
        const up = frac(beat + noise(id) * 0.15) < 0.45;
        drawFriend(g, cx + (i - (n - 1) / 2) * 23 + (row % 2 ? 11 : 0), top + row * 22 - (up && !calm ? 3 : 0), id % FRIENDS.length,
          noise(id) < 0.35 + power * 0.6 ? (up ? 2 : 1) : 0, 'happy');
      }
    }

    // We stand behind the DJ on the stage: the decks are past them, then the crowd.
    const u = Math.min(h / 128, w / 92);
    s.depth(0.8);
    const desk = Math.round(h - 41 * u);
    const near = desk + Math.round(15 * u);
    rect(g, -MARGIN, desk + 6 * u, w + MARGIN * 2, h, '#2c2658');
    for (let k = -14; k <= 14; k++) for (let y = Math.round(desk + 6 * u); y < h; y++) rect(g, cx + k * (13 + (y - desk) * 0.22) * u, y, 1, 1, '#201b42');
    rect(g, -MARGIN, desk + 6 * u, w + MARGIN * 2, Math.max(1, u), '#8d88b8');
    for (const side of [-1, 1]) wedge(g, cx + side * 74 * u, desk + 12 * u);
    box(g, cx - 49 * u, desk - 2 * u, 98 * u, 18 * u, '#3a3568', INK);
    for (const side of [-1, 1]) {
      const color = side < 0 ? C.a : C.b;
      const px = Math.round(cx + side * 31 * u);
      box(g, px - 15 * u, desk - 8 * u, 30 * u, 22 * u, '#544f8a', INK);
      rect(g, px - 14 * u, desk - 7 * u, 28 * u, Math.max(1, 0.8 * u), '#a49dd0');
      // The screen stands at the far end, and the jog wheel is close to hand.
      box(g, px - 13 * u, desk - 15 * u, 26 * u, 11 * u, '#13102e', INK);
      rect(g, px - 12 * u, desk - 14 * u, 24 * u, Math.max(1, 0.6 * u), '#6d68a4');
      for (let i = 0; i < 12; i++) {
        const tall = Math.round((0.25 + noise(i + Math.floor(beat * 4) + (side > 0 ? 50 : 0)) * 0.75) * 7 * u);
        rect(g, px + (i * 1.9 - 11) * u, desk - 9 * u - tall / 2, Math.max(1, 1.1 * u), tall, i === 5 ? C.white : color);
      }
      oval(g, px, desk + 5 * u, 10.5 * u, 7 * u, INK);
      oval(g, px, desk + 5 * u, 9.6 * u, 6.2 * u, '#a49dd0');
      oval(g, px, desk + 5 * u, 8.2 * u, 5.2 * u, '#231f4c');
      oval(g, px, desk + 5 * u, 4 * u, 2.5 * u, color);
      const a = beat * Math.PI * 0.5;
      rect(g, px + Math.cos(a) * 6.4 * u - u, desk + 5 * u + Math.sin(a) * 4 * u - u / 2, 2 * u, 1.4 * u, C.white);
      for (const [k, c] of [[0, C.green], [1, C.gold]] as const) disc(g, px - 12.4 * u, desk + (6 + k * 4) * u, 1.4 * u, c);
      rect(g, px + 12 * u, desk, u, 11 * u, '#231f4c');
      rect(g, px + 11 * u, desk + 4 * u, 3 * u, 1.6 * u, '#fdf0dc');
    }
    box(g, cx - 15 * u, desk - 8 * u, 30 * u, 22 * u, '#6d68a4', INK);
    // Our side of the table, with its flight-case edge.
    box(g, cx - 49 * u, near, 98 * u, 15 * u, '#201b42', INK);
    rect(g, cx - 48 * u, near + 1, 96 * u, Math.max(1, 1.4 * u), '#a49dd0');
    for (const side of [-1, 1]) {
      rect(g, cx + side * 48 * u - 2 * u, near, 4 * u, 4 * u, '#a49dd0');
    }
    s.depth(1.1);
    // Nobody can miss who is in front of the decks.
    const y = Math.round(h - 43 * u - (calm ? 0 : pulse(beat) * 2 * u));
    drawDJBack(g, cx, y, u * 1.15, Math.sin((beat * Math.PI) / 2) * 0.8);

    s.depth(0);
    snowfall(s, Math.round(clamp((w * h) / 330, 120, 340)), u > 1.6 ? 3 : 2);
  },
};
