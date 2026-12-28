import { paths, pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { lit, locks, mass, strands } from './strands';

/** Cut straight across, over the brows. */
export const bob: Hairstyle = {
  loose: true,
  coversEars: true,
  small: {
    y: -4,
    rows: pixels`
      .......HHHHHHH......
      .....HHHHLLHHHHH....
      ....HHHLLHHHHHHHH...
      ...HHHLHHHHHHHHHHH..
      ...HHLHHHHHHHHHHHHh.
      ..HHHHHHHHHhhHHHHHh.
      ..HHHHHHhh....hHHHh.
      ..HHHHHh.......hHHh.
      ..HHLHh.........HHh.
      ..HHLHh.........HHh.
      ..HHLHh.........HHh.
      .HHHLHh.........HHhh
      .HHHHHh.........HHHh
      .HHHHHhh.......hHHHh
      .HHHHhhh.......hHHhh
      ..HHhhh.........hhh.
      ...hh...............
    `,
  },
  behind(p, { hair }) {
    const back = pts`-10,-12 0,-17 10,-12 14,-3 14.8,7 12.6,13.4 6,11 -6,11 -12.6,13.4 -14.8,7 -14,-3`;
    p.shape(back, hair[2]);
  },
  front(p, { hair }) {
    lit(p, hair, pts`
      -12.6,9 -13.6,-2 -12,-11 -6.4,-17 0,-18 6.8,-17 12.4,-11 13.8,-2 13,9 10.4,8.6 10.6,-1 10,-5.4
      5,-5.2 0,-5.4 -5,-5.2 -9.6,-5.4 -10.4,-1 -10.2,8.6
    `, () => {
      p.patch(pts`8,-18 15,-10 15,10 10,10 10.8,-4 7,-5 9.4,-12`, hair[2]);
      locks(p, paths`
        -1,-15 -3,-10 -3.4,-5 | 3,-15 4.6,-10 5,-5 | -6,-14 -8,-10 -8.6,-5 | -11.8,-4 -12,7 | 12.2,-4 12,7
      `, hair);
      p.stroke(pts`-9.6,-11 -6,-14.6 -1.6,-16`, 1.3, hair[0]);
    });
  },
  back(p, { hair }) {
    mass(p, hair, pts`-10.8,-8 -6,-14.6 0,-16.2 6,-14.6 11,-8 13,3 13,11 7,12.4 0,11.4 -7,12.4 -13,11 -13,3`, () => strands(p, hair, 9, 0, 12, 12.4));
  },
};
