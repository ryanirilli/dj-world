import type { Save } from '../core/Save';
import type { LevelDefinition } from './Level';

/** How a level went at its best. */
export interface Result {
  name: string;
  /** It was beaten. The finale always is, as this is only shown there. */
  done: boolean;
  /** The time or the rating, or nothing for a level that is still to beat or that keeps no score. */
  value: string | undefined;
  /** What the value counts, if anything. */
  unit: string;
  /** What it was for. */
  feat: string;
}

export function resultOf({ id, name, ratings, untimed, finale, feat = '' }: LevelDefinition, save: Save): Result {
  const value = ratings ? ratings[save.rating(id) ?? -1]?.toUpperCase() : untimed ? undefined : save.best(id)?.toFixed(1);
  return { name: name.toUpperCase(), done: !!finale || value !== undefined, value, unit: ratings ? '' : 'SECONDS', feat: feat.toUpperCase() };
}

export const resultsOf = (career: readonly LevelDefinition[], save: Save): Result[] => career.map((l) => resultOf(l, save));
