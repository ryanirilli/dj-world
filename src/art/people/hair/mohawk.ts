import { blend, mirror, paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { bareSkull, cropped, fade } from './strands';

/** Stubble at the sides, and the rest standing straight up. */
export const mohawk: Hairstyle = {
  shorn: true,
  tall: true,
  small: {
    y: -11,
    rows: pixels`
      .........H....H.....
      .....H...HH..HH..H..
      .....HH.HLHH.HLH.HH.
      .....HHHHLHHHHLHHHH.
      ......HHLHHHLHHHHHh.
      ......HHLHHHLHHHHh..
      .......HHLHHHLHHHh..
      .......HHLHHHHHHh...
      .......HHHHHHHHh....
      .......HHHHHHHh.....
      .....u.HHHHHHhu.u...
      ....u.u.HhHhhu.u....
      .....u.u.hh.u.......
      ....u.u.............
      ....uu..............
      ....u...............
    `,
  },
  front(p, { hair, skin }) {
    for (const s of [-1, 1]) p.patch(mirror(pts`3.6,-16.4 7.4,-14.8 10,-10 10.2,-4 8.4,-6.4 4.4,-9`, s), blend(skin[1], '#3a2a5c', 0.34));
    const comb = pts`
      -4,-9 -5.8,-17 -9.6,-24.4 -5.2,-23.4 -4.6,-30 -1,-25.4 1.4,-31.4 3.8,-25.2 7.8,-29 7.4,-22.6
      11,-22.8 6.4,-16.4 4.8,-9 2.4,-11 0.6,-7.2 -1.6,-10.8
    `;
    p.shape(comb, hair[1], 'sharp');
    p.patch(pts`2.6,-24 6.8,-27 6.4,-21.6 9.6,-21.8 5.6,-16 4.4,-10 2.4,-12`, hair[2], 'sharp');
    for (
      const [a, b, c] of [
        [[-8.4, -23.4], [-3, -12], 0],
        [[-4, -28], [-1.4, -13], 0],
        [[1.2, -29.4], [0.6, -10], 0],
        [[-6, -20], [-2.6, -10.4], 2],
        [[-0.8, -23], [0, -12], 2],
        [[7, -27], [3.4, -13], 1],
      ] as const
    ) p.stroke([a, b], 0.8, hair[c]);
  },
  back(p, { hair, skin, tattoo }) {
    bareSkull(p, skin, tattoo, true);
    const strip = pts`
      -3,9 -4,-4 -5.6,-14 -8,-22 -3.6,-20.6 -2.8,-27 0.4,-22 3.4,-27 4.2,-20.6 8.4,-22.4 5.8,-14
      4.2,-4 3,9 0,11
    `;
    p.shape(strip, hair[1], 'sharp');
    p.patch(pts`2,-22 7,-20 5.4,-13 3.8,-4 2.4,9 0.8,8`, hair[2], 'sharp');
    for (const [a, b] of paths`-6.4,-20 -1.6,-4 | -2.4,-24 -0.6,-8 | -3,-8 -1.6,6`) p.stroke([a, b], 0.8, hair[0]);
  },
  underHat: { small: null, front: cropped, back: fade },
};
