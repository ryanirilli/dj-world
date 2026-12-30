import type { Save } from '../core/Save';
import type { LevelDefinition } from './Level';

/** How a level went at its best. */
export interface Result {
  name: string;
  /** The time or the rating, or nothing for a level that is still to beat or that keeps no score. */
  value: string | undefined;
  /** What the value counts, if anything. */
  unit: string;
  /** What it was for. */
  feat: string;
}

export function resultOf({ id, name, ratings, untimed, feat = '' }: LevelDefinition, save: Save): Result {
  const said = { name: name.toUpperCase(), feat: feat.toUpperCase() };
  if (ratings) return { ...said, value: ratings[save.rating(id) ?? -1]?.toUpperCase(), unit: '' };
  return { ...said, value: untimed ? undefined : save.best(id)?.toFixed(1), unit: 'SECONDS' };
}

/** A result in a list, in as few words as it takes. The finale itself has no score: being there is what counts. */
export function inShort({ value, unit }: Result, finale: boolean): string {
  if (finale) return 'HEADLINED';
  return value ? `${value}${unit && ' SEC'}` : 'NOT YET';
}
