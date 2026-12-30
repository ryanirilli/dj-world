import type { Save } from '../core/Save';
import type { LevelDefinition } from './Level';
import { inWords, PASS } from './ratings';

/** How a level went at its best. */
export interface Result {
  name: string;
  /** It was beaten. The finale always is, as this is only shown there. */
  done: boolean;
  /** The best rating in words, or nothing for a level that is still to beat, and for the finale. */
  rating: string | undefined;
  /** What it was for. */
  feat: string;
}

export function resultOf({ id, name, finale, feat = '' }: LevelDefinition, save: Save): Result {
  // A win from before there were ratings is still a win.
  const best = finale ? undefined : save.rating(id) ?? (save.beaten(id) ? PASS : undefined);
  return { name: name.toUpperCase(), done: !!finale || best !== undefined, rating: best === undefined ? undefined : inWords(best), feat: feat.toUpperCase() };
}

export const resultsOf = (career: readonly LevelDefinition[], save: Save): Result[] => career.map((l) => resultOf(l, save));
