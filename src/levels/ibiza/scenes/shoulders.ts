import { drawFriend, drawPair } from '../../../art/people';
import { drawPalm, rock, rockTone } from '../../../art/sky';
import { frac, noise, pulse } from '../../../core/math';
import { sweeps } from '../effects';
import { dusk, haze, yacht } from '../evening';
import { faded, MARGIN } from '../layers';
import type { Scene } from './Scene';

export const shoulders: Scene = {
  id: 'shoulders',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.62, night, { sun: 0.2, moon: 0.24, moonY: h * 0.11, seed: 5 });
    rock(g, w * 0.62, h * 0.62, w * 0.34, rockTone(night));
    yacht(g, w * 0.5, h * 0.62 + 3, 0.7, night);
  },
  middle: {
    near: 0.3,
    draw(g, w, h) {
      drawPalm(g, 8, h * 0.72, Math.round(h * 0.42));
      // On a phone her raised arms take this side.
      if (w > h) drawPalm(g, w - 10, h * 0.72, Math.round(h * 0.5), { flip: true, seed: 4 });
    },
  },
  draw(s) {
    const { g, w, h, beat, calm, power } = s;
    s.depth(0.2);
    sweeps(s, 0, h * 0.63);
    // Everyone else is little more than a shadow, so the two of them stand out.
    const step = Math.max(17, h * 0.07);
    s.depth(0.5);
    faded(g, w, h, haze(s.night), 0.68, (g) => {
      for (let row = 0; row * step < h * 0.36; row++) {
        const gap = 25;
        const n = Math.ceil((w + MARGIN * 2) / gap) + 1;
        for (let i = 0; i < n; i++) {
          const id = i * 5 + row * 3;
          const up = frac(beat + noise(id) * 0.15) < 0.45;
          drawFriend(g, w / 2 + (i - (n - 1) / 2) * gap + (row % 2 ? 12 : 0), h * 0.66 + row * step - (up && !calm ? 3 : 0), id,
            power > 0.5 || id % 3 === 0 ? (up ? 2 : 1) : 0, 'happy');
        }
      }
    });
    s.depth(0.9);
    const u = Math.min(h / 152, w / 86);
    const sway = Math.sin((beat * Math.PI) / 2);
    const hop = calm ? 0 : Math.round(pulse(beat) * 3 * u);
    drawPair(g, w / 2 + sway * 1.5 * u, h - 53 * u - hop, u, Math.round(sway * 4), Math.round(pulse(beat) * 2));
  },
};
