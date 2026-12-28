import type { Hairstyle } from './Hairstyle';
import { cropped, fade } from './strands';

/** Shaved close to the skin. */
export const buzz: Hairstyle = {
  shorn: true,
  bandDrop: 3,
  small: null,
  front: cropped,
  back: fade,
};
