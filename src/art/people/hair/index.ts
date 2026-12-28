import type { Choice } from '../../../core/dj';
import { afro } from './afro';
import { bald } from './bald';
import { bob } from './bob';
import { braids } from './braids';
import { bun } from './bun';
import { buns } from './buns';
import { buzz } from './buzz';
import { curls } from './curls';
import { dreads } from './dreads';
import type { Hairstyle } from './Hairstyle';
import { long } from './long';
import { mohawk } from './mohawk';
import { mullet } from './mullet';
import { quiff } from './quiff';
import { spikes } from './spikes';

/** Every hairstyle there is. The compiler asks for a drawing of each one in `PARTS.hair`. */
export const HAIR: Record<Choice<'hair'>, Hairstyle> = {
  bald,
  buzz,
  quiff,
  spikes,
  mohawk,
  curls,
  afro,
  bun,
  buns,
  bob,
  long,
  braids,
  dreads,
  mullet,
};

/** A hairstyle the way it looks with or without a hat on it. */
export function hairOf(style: Choice<'hair'>, hat: boolean): Hairstyle {
  const hair = HAIR[style];
  return hat ? { ...hair, ...hair.underHat } : hair;
}
