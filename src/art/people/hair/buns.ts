import { pixels } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { knot, parted, plain } from './strands';

/** Two buns, one over each ear. */
export const buns: Hairstyle = {
  small: {
    y: -7,
    rows: pixels`
      ..HHHH........HHHH..
      .HHLLHH......HHLLHH.
      .HHLHHh......HHLHHh.
      .HHHHhh......HHHHhh.
      ..HHhhHHHHHHHHHHhh..
      ....HHHHLLLHHHHHH...
      ....HHHLHHHHHHHHH...
      ....HHHHHHHHHHHHH...
      ....HHHHHhhhhhHHH...
      ....HHHh.......hH...
      ....HHh.........h...
      ....Hh..............
      ....h...............
    `,
  },
  behind(p, { hair }) {
    for (const s of [-1, 1]) knot(p, s * 9.4, -17, hair);
  },
  front: parted,
  back(p, { hair, skin }) {
    plain(p, { hair, skin });
    for (const s of [-1, 1]) knot(p, s * 8.6, -15.6, hair);
  },
  underHat: { small: null, behind: undefined, back: plain },
};
