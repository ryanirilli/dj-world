import { cropped, fade } from './strands';
import type { Hairstyle } from './Hairstyle';

/** Shaved close to the skin. */
export const buzz: Hairstyle = {
  shorn: true,
  bandDrop: 3,
  small: null,
  front: cropped,
  back: fade,
};
