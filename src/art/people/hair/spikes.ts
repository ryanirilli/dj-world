import { paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { cropped, fade } from './strands';

/** Gelled up in every direction. */
export const spikes: Hairstyle = {
  tall: true,
  small: {
    y: -7,
    rows: pixels`
      ........H....H......
      ....H..HHH..HHH..H..
      ....HH.HLHH.HLHHHH..
      ...HHHHHLHHHHLHHHh..
      ..HHLHHHLHHHHHHHHh..
      ...HHLHHHHHHHHHHHHh.
      ....HHHHHHHHHHHHHh..
      ...HHHHHHhHHhHHhHH..
      ....HHHhh.hh.hh.h...
      ....HHh.............
      ....HHh.............
      ....hh..............
    `,
  },
  front(p, { hair }) {
    const all = pts`
      -11,-2 -14.4,-8 -11,-10 -13.6,-17 -7.8,-16 -7,-23.6 -1.6,-18.4 2,-25.4 5.2,-18 11.4,-21.8 10.6,-14
      15.4,-11 11.8,-7.6 11.4,-2 9.2,-8 6.2,-5.6 3.6,-9.8 0.2,-6 -3,-9.8 -6,-5.8 -8.8,-8.4
    `;
    p.shape(all, hair[1], 'sharp');
    p.patch(pts`5,-17 11,-21 10,-13.6 14.4,-10.8 11,-7.8 10.8,-4 8.6,-9.6 6.4,-7 5.6,-11`, hair[2], 'sharp');
    for (const [a, b] of paths`-12.4,-15.4 -7.4,-10.4 | -6.2,-21 -3.6,-11 | 1.6,-22.6 1,-11 | -13,-8 -9.8,-7.6`) p.stroke([a, b], 0.8, hair[0]);
  },
  back(p, { hair }) {
    const tips = pts`
      -10.8,2 -14,-6 -10.8,-8 -13.6,-15 -7.6,-13.6 -7,-21 -1.4,-16 2,-22.4 5,-15.4 11.4,-19 10.2,-11
      15,-8 11,-4 11,3 6,8.6 0,7.4 -6,8.6
    `;
    p.shape(tips, hair[1], 'sharp');
    p.patch(pts`6,-14 14,-9 11,3 6,8 7,-4`, hair[2]);
    for (const [i, root] of pts`-6,-4 -5,-7 -3,-8 1,-8 5,-7 6,-4`.entries()) p.stroke([tips[i * 2 + 1]!, root], 0.7, i < 3 ? hair[0] : hair[2]);
    for (let i = 0; i < 6; i++) p.stroke([[-6 + i * 2.4, 0], [-6.4 + i * 2.5, 7]], 0.6, hair[2]);
  },
  underHat: { small: null, front: cropped, back: fade },
};
