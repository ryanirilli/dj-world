import type { Tone } from '../../palette';
import type { Pen } from '../../pen';

/** A sprite of hair for a head fourteen pixels wide that looks right. See `heroHead` for what the letters mean. */
export interface HairSprite {
  /** How far left and down from the top left of the head it starts. Three to the left unless it says so. */
  x?: number;
  y: number;
  rows: readonly string[];
}

export interface HeadColours {
  hair: Tone;
  skin: Tone;
  /** Whether a tattoo shows where there is no hair. */
  tattoo: boolean;
}
type Draw = (p: Pen, colours: HeadColours) => void;

/** Every drawing of one hairstyle: as a sprite, and up close from the front and the back. */
export interface Hairstyle {
  /** Nothing for hair shaved so close that it is a shadow on the skin. */
  small: HairSprite | null;
  /** What shows behind the head and the shoulders. */
  behind?: Draw;
  /** What frames the face. */
  front: Draw;
  /** The whole head from behind. */
  back: Draw;
  /** Comes down over the shoulders, so it is drawn before the jacket. */
  loose?: true;
  /** Hides the ears from behind. */
  coversEars?: true;
  /** Hardly any hair on top, so the skull has to be round by itself. */
  shorn?: true;
  /** Stands up through the band of the headphones. */
  tall?: true;
  /** How much lower that band sits on the sprite. */
  bandDrop?: number;
  /** What changes when there is a hat on top of it. */
  underHat?: Partial<Pick<Hairstyle, 'small' | 'behind' | 'front' | 'back'>>;
}
