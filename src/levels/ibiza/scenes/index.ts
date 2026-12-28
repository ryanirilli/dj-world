import { cannons } from './cannons';
import { confetti } from './confetti';
import { hands } from './hands';
import type { Scene } from './Scene';
import { shoulders } from './shoulders';
import { tears } from './tears';
import { wide } from './wide';

/** Every shot of the show, starting with the first one we see. Add one here and it joins the shuffle. */
export const SCENES: readonly Scene[] = [wide, shoulders, tears, hands, cannons, confetti];
