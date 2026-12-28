import { mirror, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { CAP, knot, lit, parted, plain } from './strands';

/** Combed back tight into a bun. */
export const bun: Hairstyle = {
  small: {
    y: -8,
    rows: pixels`
      ......HHHH..........
      .....HHLLHH.........
      .....HLHHHh.........
      .....HHHHhh.........
      ......hhhhHHHH......
      .....HHHHHLLHHHH....
      ....HHHHLLHHHHHHH...
      ....HHHHHHHHHHHHH...
      ....HHHHHHHHHhhhh...
      ....HHHHhhhhh.......
      ....HHhh............
      ....HHh.............
      ....hh..............
      ....h...............
    `,
  },
  behind: (p, { hair }) => knot(p, 0.6, -20, hair),
  front(p, { hair }) {
    lit(p, hair, CAP, () => {
      p.patch(pts`6,-17 13,-11 12,0 9,-6 6.6,-11`, hair[2]);
      for (const s of [-1, 1]) for (const [a, b] of pts`2,4 5,8 7.6,10.4`) p.stroke([[s * a, -16.4], [s * b, -8]], 0.5, s < 0 && a === 5 ? hair[0] : hair[2]);
      p.stroke(pts`-8.6,-11 -5.6,-14.4 -2,-15.8`, 1.1, hair[0]);
    });
  },
  back(p, { hair, skin }) {
    plain(p, { hair, skin });
    const coil = pts`-6.4,-17 -4,-22.4 1,-24 5.6,-21.4 6.6,-16.6 3,-13.4 -3.4,-13.4`;
    p.shape(coil, hair[1]);
    p.within(coil, () => {
      p.patch(pts`2,-24 8,-19 5,-12 3,-17`, hair[2]);
      p.stroke(pts`-4.6,-17 -1,-21 3,-20 2,-16.4 -1.4,-16.8`, 0.7, hair[2]);
      p.stroke([[-4.2, -19.6], [-1, -22.4]], 0.9, hair[0]);
    });
    p.stroke(pts`-3.6,-13.4 0,-12.6 3.4,-13.4`, 1.2, '#ffd63d');
    for (const s of [-1, 1]) p.stroke(mirror(pts`7.4,6 8,10 7,12`, s), 0.5, hair[1]);
  },
  underHat: { small: null, behind: undefined, front: parted, back: plain },
};
