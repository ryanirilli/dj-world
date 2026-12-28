import { pixels } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { parted, plain, plait } from './strands';

/** Parted down the middle into two long plaits. */
export const braids: Hairstyle = {
  bandDrop: 1,
  small: {
    y: -3,
    rows: pixels`
      .......HHHhHHH......
      .....HHLLHhHHHHH....
      ....HHLLHHhHHHHHH...
      ....HHLHHHhHHHHHH...
      ....HHHHHhShHHHHH...
      ....HHHhh...hhHHH...
      ....HHh.......hHh...
      ....HHh........hh...
      ....Hh.........hh...
      ...HHh.........hHH..
      ..HHLh........HHLHh.
      ..HLHh........HLHHh.
      ...Hh..........hhh..
      ..HHLh........HHLHh.
      ..HLHh........HLHHh.
      ...Hh..........hhh..
      ..HHLh........HHLHh.
      ..HLHh........HLHHh.
      ...Hh..........hhh..
      ..HHLh........HHLHh.
      ..HLHh........HLHHh.
      ...Hh..........hhh..
      ..PPPP........PPPP..
      ...Hh..........Hh...
    `,
  },
  front(p, { hair, skin }) {
    parted(p, { hair, skin });
    for (const s of [-1, 1]) plait(p, s * 12.4, 1, hair);
  },
  back(p, { hair, skin }) {
    plain(p, { hair, skin });
    for (const s of [-1, 1]) plait(p, s * 7.6, 4, hair);
  },
};
