import { paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { locks, mass, strands } from './strands';

/** Down over the shoulders. */
export const long: Hairstyle = {
  loose: true,
  coversEars: true,
  bandDrop: 1,
  small: {
    y: -3,
    rows: pixels`
      ......HHHHHHHHH.....
      ....HHHHLLLHHHHHH...
      ...HHHLLHHHHHHHHHH..
      ...HHLHHHHHHHHHHHH..
      ...HHHHHHHHhhhHHHHh.
      ..HHHHHHHh....hhHHh.
      ..HHHHHhh.......HHh.
      ..HHLHHh........HHh.
      ..HHLHh.........HHh.
      ..HHLHh.........HHh.
      ..HHLHh.........HHh.
      ..HHLHh.........HHh.
      ..HHLHHh........HHh.
      ..HHLHHh.......hHHh.
      ..HHHHHhh......HHHh.
      ..HHLHHHh......HHHh.
      ..HHLHHHh......HHHh.
      ..HHHHHHh......HHhh.
      ..HHHHHhh......HHh..
      ...HHHhh........h...
    `,
  },
  behind(p, { hair }) {
    const back = pts`-10,-12 0,-17 10,-12 14.4,-2 15.4,10 17,22 12,29 4,26 -4,26 -12,29 -17,22 -15.4,10 -14.4,-2`;
    p.shape(back, hair[1]);
    p.within(back, () => {
      p.patch(pts`9,-10 15,0 19,22 9,30 10,8`, hair[2]);
      locks(p, paths`
        -13,0 -14,12 -12,26 | -15,8 -15.4,16 -14,24 | -11,6 -10,16 -7,26 | 12,0 13,12 12,26 | 14,6 15,14
        15,23
      `, hair);
    });
  },
  front(p, { hair }) {
    p.joined(paths`
      0,-16 -7,-15 -12,-9 -13,1 -12.4,12 -10.6,13 -10.2,1 -8.6,-5.4 -4,-8.8 0.6,-12 | 0,-16 7,-15 12,-9
      13.2,1 12.6,12 10.8,13 10.4,1 8.8,-5.4 4.6,-8.8 0.4,-12
    `, hair[1]);
    locks(p, paths`
      -1,-14 -7,-11.4 -10.8,-4 | 2,-13.8 8,-11 11.2,-4 | -2,-14.8 -8,-12.8 -11.8,-5 | -11,-3 -11.8,10 |
      11.2,-3 12,10
    `, hair);
  },
  back(p, { hair }) {
    mass(p, hair, pts`-10.6,-8 -6,-14.4 0,-16 6,-14.4 10.8,-8 12,4 13,17 10,25 3,27 -4,26 -11,25 -13,16 -12,4`, () => strands(p, hair, 9, 4, 25, 12));
  },
};
