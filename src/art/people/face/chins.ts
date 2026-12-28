import type { Choice } from '../../../core/dj';
import { type Path, pts } from '../../raster';

/** The shape of a face below the cheekbones, which is what tells one face from another. */
interface Chin {
  /** Up close: from the right temple round the chin to the left cheek. */
  close: Path;
  /** On the sprite: from where to where every row goes, starting at row ten. */
  small: Path;
  /** Jaws like these come with heavy brows and no blush. */
  heavy?: true;
}

export const CHINS: Record<Choice<'face'>, Chin> = {
  oval: {
    close: pts`10.5,-3.5 9.9,3.6 6.8,9.6 1.2,13 -5.4,10.6 -9.5,4`,
    small: pts`1,12 1,12 2,11 3,10`,
  },
  round: {
    close: pts`10.9,-3.5 11.4,3.4 9,9.2 3.8,12.2 0.6,12.4 -2.8,12.2 -8.2,9.2 -11,3.4`,
    small: pts`1,12 1,12 1,12 3,10`,
  },
  heart: {
    close: pts`10.6,-3.5 9.4,3 5.8,8.8 1.6,13.4 0,13.4 -4.4,8.8 -8.8,3`,
    small: pts`1,12 2,11 3,10 5,9`,
  },
  diamond: {
    close: pts`10.8,-3.5 11.4,1 7.6,8.4 3,13.6 -0.8,13.6 -6,8.4 -10.8,1`,
    small: pts`1,12 2,11 3,10 5,9 6,8`,
  },
  square: {
    close: pts`10.6,-3.5 10.3,3.8 8.6,9.2 4.6,13 0.8,13.8 -3.4,13 -7.6,9.4 -9.9,3.8`,
    small: pts`1,12 1,12 1,12 2,11`,
    heavy: true,
  },
  long: {
    close: pts`10.3,-3.5 9.7,4.4 7.6,11.4 3.6,15.4 0.6,16 -2.6,15.4 -6.8,11.4 -9.3,4.4`,
    small: pts`1,12 1,12 2,11 2,11 4,9`,
    heavy: true,
  },
  chiseled: {
    close: pts`10.6,-3.5 10.4,4.6 9.4,9.8 4.6,14.8 0.8,15.4 -3.2,14.8 -8.4,9.8 -10,4.6`,
    small: pts`1,12 1,12 1,12 2,11 4,9`,
    heavy: true,
  },
  full: {
    close: pts`10.9,-3.5 12.6,4 11.6,10 6.6,14.2 0.8,15.2 -5.2,14.2 -10.4,10 -12,4`,
    small: pts`0,13 0,13 0,13 1,12 3,10`,
    heavy: true,
  },
};
