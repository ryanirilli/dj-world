import { drawBack, drawTears } from '../../../art/people';
import { frac, pulse } from '../../../core/math';
import { rect } from '../../../ui/pixels';
import { lights } from '../effects';
import { dusk, haze } from '../evening';
import { faded } from '../layers';
import type { Scene } from './Scene';

export const tears: Scene = {
  id: 'tears',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.8, night, { sun: 0.8, size: Math.min(w, h) * 0.2, seed: 8 });
  },
  draw(s) {
    const { g, w, h, beat, time, calm } = s;
    const u = Math.min(h / 128, w / 88);
    s.depth(0.4);
    lights(s, h * 0.9, 13 * u ** 0.5);
    s.depth(0.6);
    // The people around, too far out of focus to be more than shapes.
    faded(g, w, h, haze(s.night), 0.74, (g) => {
      const k = u * 0.95;
      for (const [i, dx] of [-78, -47, 46, 77, -110, 110].entries())
        drawBack(g, w / 2 + dx * k, h - 34 * k - pulse(beat + i * 0.1) * 3 * k, k * 1.1, Math.sin((beat * Math.PI) / 4 + i) * 0.6, i + 2, i % 2 === 0);
    });
    s.depth(0.95);
    // It wells up over a bar: a huge smile, then a gasp, and round again. All in the face, no sound.
    const t = frac(beat / 8) * 8;
    const gasp = t > 4 && t < 7;
    // A little sob on every beat.
    const x = Math.round(w / 2 + Math.sin((beat * Math.PI) / 4) * 2 * u);
    const y = Math.round(Math.max(h * 0.46, h - 76 * u) - (calm ? 0 : pulse(beat) * 2 * u));
    drawTears(g, x, y, u, gasp, Math.round(pulse(beat) * 2), calm ? 0 : Math.round(pulse(beat) * 3));

    // A straight column of tears from each eye down to the jaw, with light sliding down inside it.
    const wide = Math.max(3, Math.round(3.8 * u));
    const top = y + Math.round((gasp ? 2.3 : 0.9) * u);
    for (const mid of [-12.2, 14.8]) {
      const left = Math.round(x + mid * u - wide / 2);
      for (let c = 0; c < wide; c++) {
        const off = Math.abs((left + c + 0.5 - x) / u - 0.6);
        // The jaw closes in towards the chin, so each side of the column ends where the face does.
        const long = y + Math.round((off < 13 ? 19.6 : 19.6 - (off - 13) * 1.9) * u) - top;
        rect(g, left + c, top, 1, long, c === 0 ? '#e4f8ff' : c === wide - 1 ? '#62b4ea' : '#9fe0fb');
      }
      if (wide > 3) {
        for (const k of [0, 0.5]) {
          const v = frac(time * 0.55 + k + (mid > 0 ? 0.25 : 0));
          rect(g, left + 1, top + v * 11 * u, Math.max(1, Math.round(u)), Math.round(2.6 * u), '#ffffff');
        }
      }
    }
  },
};
