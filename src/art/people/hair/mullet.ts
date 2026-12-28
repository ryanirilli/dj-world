import { paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { lit, locks, mass, strands } from './strands';

/** Business in front, party at the back. */
export const mullet: Hairstyle = {
  loose: true,
  small: {
    y: -4,
    rows: pixels`
      .......HHHHHHHH.....
      .....HHLLHHHHHHH....
      ....HHLLHHHHHHHHH...
      ....HLHHHHHHHHHHH...
      ....HHHHHHHHHHHHH...
      ....HHHHhHHhHHhHH...
      ....HHHh.Hh.Hh.hH...
      ....HHh.........h...
      ...HHHh.............
      ...HHh..............
      ...HHh..............
      ..HHHh..............
      ..HLHh..............
      ..HLHh..............
      ..HLHhh........hh...
      .HHLHHh........hHh..
      .HLHHHh........hHh..
      .HLHHhh........hHHh.
      .HHhHh..........hHh.
      ..H.h............h..
    `,
  },
  behind(p, { hair }) {
    const back = pts`
      -9,-8 9,-8 12,4 14,14 16.4,22 12,20.6 10.6,25 6,20 -6,20 -10.6,25 -12,20.6 -16.4,22 -14,14 -12,4
    `;
    p.shape(back, hair[1]);
    p.within(back, () => {
      p.patch(pts`9,-8 17,8 18,26 8,26 10,8`, hair[2]);
      locks(p, paths`
        -11,4 -12,14 -14,21 | -9.6,8 -10,17 -10.6,24 | -12,6 -13.4,14 -15.4,20 | 11,4 12,14 14,21 | 9.6,8
        10,17 10.6,24
      `, hair);
    });
  },
  front(p, { hair }) {
    lit(p, hair, pts`
      -11.4,3 -12.6,-6 -10.6,-14 -5,-18.4 1,-18.8 7,-18 12,-13.4 13,-6 11.8,3 10.2,-5 7.6,-6.6 6.4,-9.6
      3.6,-6.8 1.4,-10 -1.6,-6.6 -4,-9.8 -6.8,-6.4 -9.6,-6
    `, () => {
      p.patch(pts`7,-19 14,-12 13,4 10,-4 7.6,-8`, hair[2]);
      locks(p, paths`-2,-17 -3,-12 -1.8,-8 | 3,-17 4,-12 3.6,-8 | -6.6,-16 -8.4,-11 -7.4,-7.4`, hair, 0.8);
    });
  },
  back(p, { hair }) {
    mass(p, hair, pts`
      -10.6,-8 -6,-14.6 0,-16.2 6,-14.6 10.8,-8 10.6,3 11.4,12 9,19 5,16.6 2,21 -2,17 -5,20.4 -8.6,17
      -11.2,11 -10.4,3
    `, () => strands(p, hair, 8, 2, 18, 9.4));
  },
};
