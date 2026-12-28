import type { HEADWEAR } from '../../../core/dj';
import { C, type G, paint, rect, sprite } from '../../../ui/pixels';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, mirror, pixels, pts } from '../../raster';
import type { Icon } from './Icon';

/** Something on top of the head. */
interface Headwear {
  icon: Icon;
  /** Pulled down over the hair, which has to stay flat for it. */
  covers?: true;
  /** On the sprite. (x, y) is the top left of the head. */
  small(g: G, x: number, y: number, t: Tone): void;
  close(p: Pen, t: Tone): void;
  /** From behind, if that looks different. */
  back?(p: Pen, t: Tone, hair: Tone): void;
}

/** With its own ink line, or it would drown in hair of the same colour. */
const inked = (g: G, x: number, y: number, w: number, h: number, draw: (g: G) => void): void => g.drawImage(sprite(w, h, draw, INK), x, y);

/** A baseball cap for a sprite, seven rows high. */
export const CAP_SPRITE = pixels`
  .......HHHHHHH......
  .....HHLLHHHHHHH....
  ....HHLHHHHHHHHHH...
  ....HLHHHHHHHHHHH...
  ....HHHHHHHHHHHHH...
  ....HHHHHHHHHHHHHHH.
  ....hhhhhhhKKKKKKKKK
`;

export const HEADGEAR: Record<(typeof HEADWEAR)[number], Headwear> = {
  /** A cowboy hat, pulled down to the brows. It looks much the same from behind. */
  hat: {
    icon: { wide: 38, middle: -14 },
    covers: true,
    small(g, x, y, [lit, light, dark]) {
      rect(g, x + 2, y - 7, 4, 2, light);
      rect(g, x + 8, y - 7, 4, 2, light);
      rect(g, x + 1, y - 6, 12, 7, light);
      rect(g, x + 10, y - 6, 3, 7, dark);
      rect(g, x + 6, y - 6, 2, 3, dark);
      rect(g, x + 2, y - 5, 1, 4, lit);
      rect(g, x + 1, y - 1, 12, 2, INK);
      for (let i = 2; i < 13; i += 3) rect(g, x + i, y - 1, 1, 1, C.gold);
      rect(g, x - 4, y + 1, 22, 2, light);
      rect(g, x - 6, y - 1, 3, 3, light);
      rect(g, x + 17, y - 1, 3, 3, dark);
      rect(g, x - 5, y - 1, 1, 1, lit);
      rect(g, x - 2, y + 1, 12, 1, lit);
      rect(g, x - 2, y + 3, 18, 1, dark);
    },
    close(p, hat) {
      const crown = pts`-11,-9 -10.8,-17 -8.6,-25 -4.4,-26.4 0,-23.4 4.6,-26.4 9,-25 11.4,-17 11.6,-9`;
      p.shape(crown, hat[1]);
      p.within(crown, () => {
        p.patch(pts`6.4,-27 13,-20 13,-8 7,-8 8,-17`, hat[2]);
        p.stroke(pts`0,-24 0.4,-20 -0.4,-17`, 1.4, hat[2]);
        p.stroke(pts`-8.8,-14 -7.8,-21 -5.4,-24.4`, 1.2, hat[0]);
        p.stroke(pts`-12,-13.4 0,-12.4 12,-13.4`, 2.8, INK);
        for (let i = -4; i <= 4; i++) p.dot(i * 2.5 + 0.2, -12.6 - Math.abs(i) * 0.2, 0.7, '#ffd63d');
      });
      const brim = pts`
        -23,-16.4 -20.4,-11 -12,-7.6 0,-6.8 12,-7.6 20.8,-11 23.6,-16.4 18,-13.2 10,-11.2 0,-10.6 -10,-11.2
        -18,-13.2
      `;
      p.shape(brim, hat[1]);
      p.within(brim, () => {
        p.patch(pts`8,-7 22,-10 24,-17 18,-13 8,-10`, hat[2]);
        p.stroke(pts`-21.6,-14.6 -17,-11.8 -9,-10 0,-9.4`, 0.9, hat[0]);
      });
    },
  },
  /** A baseball cap with a bolt on the front. */
  cap: {
    icon: { wide: 28, middle: -13 },
    covers: true,
    small: (g, x, y, t) => paint(g, CAP_SPRITE, x - 3, y - 5, { H: t[1], h: t[2], L: t[0], K: t[2] }),
    close(p, t) {
      const dome = pts`-11.6,-7 -11.4,-13 -7,-19 0,-21 7,-19 11.8,-13 12,-7 0,-9`;
      p.shape(dome, t[1]);
      p.within(dome, () => {
        p.patch(pts`6,-21 14,-14 13,-5 7,-7 8.4,-14`, t[2]);
        p.stroke(pts`-8.8,-12 -6,-16.8 -2,-18.8`, 1.2, t[0]);
        p.patch(pts`2,-19 -3,-13.4 -0.2,-13.4 -1.4,-9.4 3.8,-15 1,-15`, '#fdf0dc', 'sharp');
      });
      const brim = pts`-12.6,-6.4 -7,-9.8 0.4,-10.8 8,-9.8 13.4,-6.4 8,-6.2 0.4,-7 -7,-6.2`;
      p.shape(brim, blend(t[1], t[2], 0.5));
      p.stroke(pts`-9,-7.8 -4,-9.2 1,-9.6`, 0.8, t[0]);
    },
    back(p, hat, hair) {
      const dome = pts`-11.6,-3 -11,-10.4 -6,-16 0,-17.6 6,-16 11.2,-10.4 11.8,-3 0,-1.4`;
      p.shape(dome, hat[1]);
      p.within(dome, () => {
        p.patch(pts`5,-18 13,-12 12,0 6,0 8,-8`, hat[2]);
        p.stroke(pts`0,-18 0.4,-10 0,-1`, 0.6, hat[2]);
        p.stroke(pts`-8.6,-9 -5.6,-13.4 -2,-15.4`, 1.2, hat[0]);
      });
      p.shape(pts`-4,-5 4,-5 3.4,-1.8 -3.4,-1.8`, blend(hair[1], INK, 0.3));
      p.dot(0, -17.6, 1.2, hat[0]);
    },
  },
  horns: {
    icon: { wide: 26, middle: -18 },
    small(g, x, y) {
      inked(g, x - 3, y - 9, 20, 9, (s) => {
        paint(s, pixels`
          H.....
          HH....
          LHH...
          .LHh..
          .HHHh.
          ..HHh.
        `, 1, 1, { H: '#f0384e', h: '#a81e44', L: '#ff9a94' });
        paint(s, pixels`
          .....H
          ....Hh
          ...HHh
          ..HHh.
          .HHHh.
          .HHh..
        `, 13, 1, { H: '#f0384e', h: '#a81e44' });
      });
    },
    close(p) {
      for (const s of [-1, 1]) {
        p.shape(mirror(pts`4.4,-15.4 9.6,-12.4 12.2,-17 11.4,-24.4 8.4,-19.4`, s), s < 0 ? '#f0384e' : '#b8204a');
        p.stroke([[s * 7, -15.4], [s * 9.8, -19]], 0.9, s < 0 ? '#ff9a94' : '#f0384e');
      }
    },
  },
  crown: {
    icon: { wide: 24, middle: -18 },
    small(g, x, y) {
      inked(g, x, y - 8, 14, 9, (s) =>
        paint(s, pixels`
        Y....Y....y
        Y....Y....y
        YY..YYY..yy
        YLYYYYYYYyy
        YLPYYBYYPyy
        YYYYYYYYyyy
      `, 1, 1, { Y: '#ffc53d', y: '#c4802c', L: '#fff0b0', P: '#ff4a78', B: '#4fd8f0' }));
    },
    close(p) {
      const gold = pts`-9.4,-13 -10.6,-23 -6,-18.4 -3.6,-25 0.2,-19 4,-25 6.4,-18.4 11,-23 9.8,-13 0.2,-11.6`;
      p.shape(gold, '#ffc53d', 'sharp');
      p.patch(pts`5,-12.4 6.6,-18 10.4,-21.6 9.4,-13.2`, '#c4802c', 'sharp');
      p.stroke(pts`-8.8,-14.2 0.2,-13 9.2,-14.2`, 1, '#fff0b0');
      for (const [x, y, c] of [[-5, -16, '#ff4a78'], [0.2, -15.6, '#4fd8f0'], [5.4, -16, '#ff4a78']] as const) p.dot(x, y, 1.1, c);
    },
  },
};
