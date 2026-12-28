import { C } from '../../../ui/pixels';
import { type Tone, tone } from '../../palette';
import type { Body } from '../sprites/clothes';
import type { CrowdHair } from './hair';

/** Everyone but the DJ: who they are and what they wear. */
export interface Look extends Body {
  /** For hats, the hat. The hair under it is `under`. */
  hair: Tone;
  style: CrowdHair;
  under?: Tone;
  /** What holds a ponytail together. */
  band?: string;
  eyes?: 'glasses' | 'shades' | 'lashes';
  beard?: boolean;
  blush?: boolean;
  lips?: string;
  ring?: string;
}

const FLESH = {
  pale: tone('#ffdcc2', '#e0a184'),
  peach: tone('#f6c39c', '#cc8a68'),
  tan: tone('#dc9d6c', '#aa6a48'),
  brown: tone('#a5673f', '#74412f'),
  deep: tone('#70432f', '#4a2927'),
};
/** A short list of dyes, so that any crowd looks like it was planned. */
export const DYE = {
  ink: tone('#34305c', '#231f45'),
  indigo: tone('#4238a8', '#2c2578'),
  denim: tone('#4a7ba6', '#325878'),
  pink: tone('#f58fbd', '#c65f95'),
  red: tone('#e8475a', '#a92c4c', '#ff8a90'),
  mint: tone('#8fe0cf', '#56aaa4', '#dffbf0'),
  teal: tone('#2f9c98', '#1f6a72'),
  mustard: tone('#f2b53c', '#bb7d2c'),
  cream: tone('#fdf0dc', '#cdbfc0'),
  orange: tone('#f07c3e', '#b24f38'),
  lime: tone('#d5ec9c', '#9ab86a'),
  lilac: tone('#b79af0', '#8468c0'),
};
const LOCKS = {
  black: tone('#2b2342', '#1b152c', '#5a4a7c'),
  brown: tone('#6e4034', '#472630', '#a8705a'),
  umber: tone('#5a3340', '#3c2030', '#8a5a5c'),
  ginger: tone('#e4643c', '#a53c38', '#ffab7a'),
  blond: tone('#f8d37a', '#c9944e', '#fff1c0'),
  pink: tone('#f58fbd', '#c65f95', '#ffd6e8'),
  blue: tone('#4a50c8', '#2f2f88', '#8a92ff'),
  cyan: tone('#66dbe0', '#349cb4', '#d0fbf6'),
  violet: tone('#b064d0', '#763c9c', '#e4b0f4'),
};

const look = (o: Partial<Look> & Pick<Look, 'skin' | 'hair' | 'style' | 'fit' | 'top'>): Look => ({
  inner: DYE.cream[1],
  legs: DYE.ink,
  shoes: DYE.cream[1],
  ...o,
});

export const FRIENDS: readonly Look[] = [
  look({ skin: FLESH.pale, hair: LOCKS.ginger, style: 'bun', eyes: 'glasses', fit: 'jacket', top: DYE.teal, inner: DYE.pink[1], blush: true, legs: DYE.ink }),
  look({
    skin: FLESH.deep,
    hair: LOCKS.black,
    style: 'buns',
    eyes: 'lashes',
    blush: true,
    lips: '#c2405c',
    ring: C.gold,
    fit: 'tank',
    top: DYE.red,
    legs: DYE.denim,
  }),
  look({ skin: FLESH.peach, hair: DYE.red, under: LOCKS.brown, style: 'cap', fit: 'hoodie', top: DYE.cream, legs: DYE.denim }),
  look({
    skin: FLESH.pale,
    hair: LOCKS.blond,
    style: 'bob',
    eyes: 'lashes',
    lips: '#e0506a',
    blush: true,
    fit: 'stripes',
    top: DYE.denim,
    inner: DYE.cream[1],
    legs: DYE.ink,
  }),
  look({ skin: FLESH.brown, hair: LOCKS.black, style: 'short', beard: true, fit: 'hoodie', top: DYE.orange, legs: DYE.ink }),
  look({ skin: FLESH.tan, hair: LOCKS.cyan, style: 'spikes', fit: 'tee', top: DYE.pink, inner: DYE.indigo[1], ring: C.white, legs: DYE.ink }),
  look({ skin: FLESH.deep, hair: LOCKS.umber, style: 'afro', eyes: 'shades', fit: 'jacket', top: DYE.indigo, inner: DYE.mustard[1], legs: DYE.denim }),
  look({
    skin: FLESH.pale,
    hair: LOCKS.violet,
    style: 'long',
    eyes: 'lashes',
    blush: true,
    lips: '#b8385c',
    fit: 'overalls',
    top: DYE.mustard,
    legs: DYE.denim,
  }),
  look({
    skin: FLESH.brown,
    hair: DYE.mint,
    under: LOCKS.black,
    style: 'beanie',
    eyes: 'shades',
    fit: 'tee',
    top: DYE.lime,
    inner: DYE.teal[1],
    legs: DYE.indigo,
  }),
  look({
    skin: FLESH.tan,
    hair: LOCKS.black,
    style: 'pony',
    band: '#f58fbd',
    eyes: 'lashes',
    blush: true,
    lips: '#c2405c',
    fit: 'jacket',
    top: DYE.pink,
    inner: DYE.lime[1],
    legs: DYE.ink,
  }),
  look({
    skin: FLESH.pale,
    hair: LOCKS.pink,
    style: 'mohawk',
    eyes: 'shades',
    ring: C.gold,
    fit: 'jacket',
    top: DYE.ink,
    inner: DYE.red[1],
    legs: DYE.ink,
    shoes: '#e8475a',
  }),
  look({ skin: FLESH.peach, hair: LOCKS.blue, style: 'curls', fit: 'hoodie', top: DYE.lilac, legs: DYE.denim }),
  look({
    skin: FLESH.pale,
    hair: LOCKS.brown,
    style: 'quiff',
    eyes: 'glasses',
    beard: true,
    fit: 'stripes',
    top: DYE.cream,
    inner: DYE.indigo[1],
    legs: DYE.denim,
  }),
  look({ skin: FLESH.brown, hair: LOCKS.pink, style: 'bob', eyes: 'shades', lips: '#8c2f4a', fit: 'tank', top: DYE.ink, ring: C.gold, legs: DYE.mint }),
  look({ skin: FLESH.deep, hair: LOCKS.black, style: 'shaved', eyes: 'shades', fit: 'jacket', top: DYE.red, inner: DYE.cream[1], legs: DYE.ink }),
  look({
    skin: FLESH.tan,
    hair: LOCKS.brown,
    style: 'long',
    eyes: 'lashes',
    blush: true,
    lips: '#c2405c',
    fit: 'tee',
    top: DYE.mint,
    inner: DYE.pink[1],
    legs: DYE.indigo,
  }),
];

const BLUE = tone('#33478f', '#212e66', '#6a80d0');
export const COP = look({
  skin: FLESH.peach,
  hair: BLUE,
  under: LOCKS.brown,
  style: 'police',
  eyes: 'shades',
  fit: 'uniform',
  top: BLUE,
  legs: tone('#283672', '#1a234e'),
  shoes: '#2a2444',
});
/** Nobody on the street wears blue except the cops. */
export const PASSERS = FRIENDS.filter((_, i) => ![3, 6, 11].includes(i));
