import { pixels, pts } from '../../raster';
import type { Hairstyle } from './Hairstyle';
import { bareSkull } from './strands';

/** Nothing at all, but a shine. */
export const bald: Hairstyle = {
  shorn: true,
  bandDrop: 3,
  small: {
    y: 1,
    rows: pixels`
      .......GGG..........
      ......GG............
      ......G.............
    `,
  },
  front: () => undefined,
  back(p, { skin, tattoo }) {
    bareSkull(p, skin, tattoo);
    p.stroke(pts`-7.4,-7 -5,-11.6 -1.4,-13.4`, 1.3, skin[0]);
  },
};
