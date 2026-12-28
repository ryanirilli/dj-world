import { mirror, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { combed, plain, rope } from './strands';

/** Thick locks, all the way down. */
export const dreads: Hairstyle = {
  loose: true,
  small: {
    y: -4,
    rows: pixels`
      ......H..HH..HH.....
      ....HHLhHLhHLhHH....
      ...HLhHLhHLhHLhHh...
      ..HLhHLhHHhHLhHLhH..
      ..HhHLhHLhHHhHLhHh..
      ..HLhHhHLh.HhHhHLh..
      ..HhHLhHh...hh.HhH..
      ..HLhHh.........Lh..
      ..HhHLh........HhH..
      ..HLhHh........HLh..
      ..HhHLh........HhH..
      ..HLhHh........HLh..
      ..HhHLh........HhH..
      ..HLhHh........HLh..
      ..HhHLh........HhH..
      ..HLhHh........HLh..
      ..HhHLh........HhH..
      ..HLh.h........HLh..
      ..HhH..........HhH..
      ..h.h...........h...
    `,
  },
  behind(p, { hair }) {
    for (const s of [-1, 1]) {
      rope(p, mirror(pts`7,-12 14.4,-2 15.6,12 17,23`, s), hair);
      rope(p, mirror(pts`7,-10 11.6,0 12.6,14 13,27`, s), hair);
    }
  },
  front(p, { hair }) {
    combed(p, hair);
    for (const [x, end] of pts`-9,-11.8 -5,-7.4 0,-3.2 5,4.2 9,11.8`) rope(p, [[x * 0.5, -17], [x, -13], [end * 1.02, Math.abs(x) > 6 ? -1 : -8.6]], hair);
  },
  back(p, { hair, skin }) {
    plain(p, { hair, skin });
    for (let i = 0; i < 7; i++) {
      const v = i / 3 - 1;
      rope(p, [[v * 6, -8], [v * 10.6, 2], [v * 11.6, 20 + (i % 2) * 3]], hair);
    }
  },
};
