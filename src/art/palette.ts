import type { Choice } from '../core/dj';
import { C } from '../ui/pixels';
import { blend } from './raster';

/** The colours people are made of, for the small sprites and the close-ups alike, and the ink round everything. */

export const INK = '#17122b';

/** Lamps, screens and sparks. */
export const NEON = [C.pink, C.b, C.gold, C.green, C.a, C.sky];

const HEAT = [C.blue, C.sky, C.green, C.gold, C.a, C.red];
/** The colours that something climbs through as `t` goes from 0 to 1. */
export const heat = (t: number): string => HEAT[Math.min(HEAT.length - 1, Math.floor(t * HEAT.length))]!;

export type Tone = readonly [light: string, base: string, dark: string];
export const tone = (base: string, dark = blend(base, '#3a1450', 0.34), light = blend(base, '#fff2d8', 0.4)): Tone => [light, base, dark];

export const SKINS: Record<Choice<'skin'>, Tone> = {
  porcelain: tone('#ffe2d0', '#e4ab9c', '#fff6ec'),
  pale: tone('#ffcfae', '#e0987f', '#ffe9d2'),
  peach: tone('#f8c49c', '#cf8a6a', '#ffe6c8'),
  tan: tone('#e6a272', '#b9705a', '#ffcb98'),
  bronze: tone('#c88450', '#94573f', '#ecb07a'),
  brown: tone('#a8683f', '#7a4234', '#d29160'),
  deep: tone('#7a4a38', '#532f34', '#a56d4c'),
  alien: tone('#8ed06a', '#4c8c58', '#d0f49a'),
  sky: tone('#78a4f0', '#4a64b8', '#bcdcff'),
};

/** The blank figure that shows off one part at a time in the editor. */
export const MANNEQUIN = tone('#b4acd6', '#8078ac', '#dcd6f2');

export const DYES: Record<Choice<'dye'>, Tone> = {
  black: tone('#3a2a44', '#1e1434', '#7c6488'),
  brown: tone('#7a4a34', '#472838', '#b9804e'),
  ginger: tone('#e0643a', '#98323a', '#ffa868'),
  blond: tone('#f4cc5a', '#b8803c', '#fff2b0'),
  silver: tone('#d4cfe4', '#8f86b0', '#ffffff'),
  red: tone('#ff4a54', '#a81e54', '#ffb48c'),
  pink: tone('#ff7fb8', '#c0409a', '#ffd0e8'),
  violet: tone('#a45ae0', '#5f2f9c', '#dcb0ff'),
  blue: tone('#3fa8ea', '#2a5cb0', '#b4ecff'),
  green: tone('#5fd06a', '#2a8460', '#d0ff9c'),
};

export const IRISES: Record<Choice<'iris'>, string> = {
  brown: '#7a4630',
  hazel: '#b08434',
  green: '#3fa85a',
  blue: '#3a8ad8',
  grey: '#8088a4',
  violet: '#9a50d8',
  red: '#e0304a',
  gold: '#f2a52c',
};

/** Lipstick. Bare lips take after the skin. */
const LIPS: Record<Exclude<Choice<'lips'>, 'bare'>, string> = {
  rose: '#f0609a',
  red: '#e02848',
  plum: '#8c2a78',
  black: '#2a1c38',
  blue: '#3a7ae0',
  green: '#3cb06a',
  gold: '#f2b030',
};
export const lipOf = (lips: Choice<'lips'>, skin: Tone): string => (lips === 'bare' ? blend(skin[2], '#8a1f3c', 0.45) : LIPS[lips]);

const INKY = tone('#3c3668', '#1d1840', '#8a82c4');
const CREAM = tone('#fdf0dc', '#b7a6c8', '#ffffff');

/** Jackets. */
export const COLOURS: Record<Choice<'colour'>, Tone> = {
  ink: INKY,
  red: tone('#e0405a', '#94284e', '#ff8e8a'),
  orange: tone('#f07c3e', '#b04838', '#ffbc84'),
  mustard: tone('#f2b53c', '#b8702f', '#ffe08a'),
  teal: tone('#2f9c98', '#1c6272', '#7cdcc8'),
  indigo: tone('#5a50d0', '#342c8c', '#9a94f4'),
  pink: tone('#f27cb4', '#b04494', '#ffc8e0'),
  cream: CREAM,
};

/** Hats, headphones and the glass in shades. */
export const TINTS: Record<Choice<'tint'>, Tone> = {
  ink: INKY,
  red: tone('#f0485e', '#a82850', '#ffb0a8'),
  orange: tone('#f5823c', '#b04a34', '#ffc88a'),
  gold: tone('#f2b53c', '#b07030', '#ffe89a'),
  mint: tone('#4fd8b0', '#2a8a88', '#c0ffe0'),
  blue: tone('#4a86f0', '#3048a8', '#aadcff'),
  pink: tone('#ff80bc', '#c04a94', '#ffd8ec'),
  cream: CREAM,
};

/** What everybody wears in a close-up. */
export const JEANS = tone('#4a72c4', '#2c4488', '#8fb4ee');
