import { paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { cropped, fade, lit, locks, plain } from './strands';

/** Short at the sides with a wave on top. */
export const quiff: Hairstyle = {
  tall: true,
  small: {
    y: -5,
    rows: pixels`
      .........HHHHHHH....
      .......HHHLLLHHHH...
      ......HHLLHHHHHHHH..
      .....HHHHHHHHHHHHH..
      ....HHHHHHHHHHHHHh..
      ....HHHHHHHHHHHhh...
      ....HHHHhhhhhh......
      ....HHhh............
      ....HHh.............
      ....HHh.............
      ....hh..............
    `,
  },
  front(p, { hair, skin }) {
    cropped(p, { hair, skin });
    const wave = pts`-9.4,-9 -11,-15 -7,-21.4 1,-24.8 9.6,-23.4 14,-17.6 11.6,-11.4 6,-10.2 0,-11 -5,-9.4`;
    lit(p, hair, wave, () => {
      p.patch(pts`9,-24 15,-18 12,-10 4,-9.4 9.4,-14`, hair[2]);
      locks(p, paths`-6,-10.4 -4,-16 3,-20 11,-18 | -1,-11 2,-14.6 10,-15.4 | -8.6,-11 -7.4,-17 -1,-22 7,-22.4`, hair, 0.8);
    });
  },
  back: plain,
  underHat: { small: null, front: cropped, back: fade },
};
