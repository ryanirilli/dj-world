/**
 * Everyone in the game. The small sprites and the close-ups are made of the same parts, and each part keeps
 * all of its drawings in one place: hair/, face/, wears/ and cloth.ts. docs/extending.md shows how to add one.
 */

export { drawBack } from './closeups/backs';
export { drawPair } from './closeups/pair';
export { drawTears } from './closeups/tears';
export { type Arms, drawFriend } from './crowd/friend';
export { FRIENDS } from './crowd/looks';
export { drawWalker } from './crowd/walker';
export { drawDJBack } from './hero/back';
export { drawHero, drawHeroArms, type HeroPose, playing } from './hero/booth';
export { drawDJ, type Raised } from './hero/front';
export { drawPromoter, type StreetPose } from './hero/promoter';
export type { Mood } from './sprites/head';
export { flyer, STANDING } from './sprites/street';
export { drawWear } from './wears';
