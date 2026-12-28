import { pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { curl, lit, mass, plain } from './strands';

/** A mop of big curls. */
export const curls: Hairstyle = {
  small: {
    y: -6,
    rows: pixels`
      .....HH..HHH.HH.....
      ...HHHHHHHLHHHHHH...
      ..HHLHHHHHHHHLHHHH..
      ..HHHHHLHHHHHHHHHHh.
      .HHHHHHHHHHLHHHHHHh.
      .HHLHHHHLHHHHHHLHHh.
      ..HHHHHHHHHHHHHHHh..
      .HHHHHhHHhhHHhHHHhh.
      ..HHhh.hh..hh.hHhh..
      ..HHHh..........hh..
      ...HHh..............
      ...Hh...............
      ....h...............
    `,
  },
  front(p, { hair }) {
    lit(p, hair, pts`
      -10.8,-2 -13,-8 -12,-15 -5.6,-19.6 0,-20.4 6,-19.6 12.4,-15 13.4,-8 11,-2 9.6,-6.4 7,-7 5,-9.4
      2,-8.4 -1.4,-9.8 -4.6,-8.4 -7,-8.8 -9.4,-5.6
    `, () => {
      // A few big curls, each a curve of shade with the light on top.
      for (const [cx, cy] of pts`-9,-13 -3.4,-16 3,-16 9,-13 -10,-7.4 -5,-11 0.4,-11.4 5.6,-11 10.6,-7.4`) {
        curl(p, cx, cy, 0.9, hair);
        if (cx < 2) p.stroke([[cx - 1.4, cy - 1], [cx + 0.6, cy - 1.8]], 0.8, hair[0]);
      }
    });
  },
  back(p, { hair }) {
    const mop = pts`
      -11.4,1 -13.8,-5 -13.4,-12 -9,-17.6 -3,-19 3,-19.4 9.4,-17.6 13.8,-12 14,-5 11.6,1 8,5.6 3,4.6
      -3,5.6 -8,4.6
    `;
    mass(p, hair, mop, () => {
      for (let j = 0; j < 4; j++)
        for (let i = -2; i <= 2; i++) {
          const [cx, cy] = [i * 5.4 + (j % 2) * 2.7, -14 + j * 5.2];
          curl(p, cx, cy, 0.8, hair);
        }
    });
  },
  underHat: { back: plain },
};
