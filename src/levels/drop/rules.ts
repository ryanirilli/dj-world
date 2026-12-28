/** Every number that decides how the level feels. Lengths are in beats. */
export const RULES = {
  /** The shortest and longest crescendo, and the size of a step between them. */
  buildMin: 4,
  buildMax: 32,
  buildStep: 4,
  buildStart: 16,
  /** The gap for the vocal grows in these steps to fit the line. */
  vocalStep: 2,
  vocalMax: 8,
  /** The level is won once the beat has been back for this long. */
  dropToWin: 1,
  /** The longest line that can be typed, in letters. */
  words: 40,
};

export const fitBuild = (beats: number): number => {
  const { buildMin, buildMax, buildStep } = RULES;
  return Math.max(buildMin, Math.min(buildMax, Math.round(beats / buildStep) * buildStep));
};

/** The gap a vocal of so many beats needs, so that the drop still lands on a beat. */
export const fitVocal = (beats: number): number => {
  const { vocalStep, vocalMax } = RULES;
  return Math.max(vocalStep, Math.min(vocalMax, Math.ceil(beats / vocalStep - 0.05) * vocalStep));
};

/**
 * The drum roll of a crescendo: a hit on every beat, then two, then four, then eight, each lasting
 * half as long as the one before. `t` runs from 0 at the start of the crescendo to 1 at the end.
 */
export function roll(beats: number): { beat: number; t: number }[] {
  const hits: { beat: number; t: number }[] = [];
  let beat = 0;
  while (beat < beats - 1e-6) {
    hits.push({ beat, t: beat / beats });
    const left = (beats - beat) / beats;
    beat += left > 0.5 ? 1 : left > 0.25 ? 0.5 : left > 0.125 ? 0.25 : 0.125;
  }
  return hits;
}

export type Part = 'build' | 'vocal' | 'drop';

/** Which part is playing `beat` beats in, and how many beats into that part it is. */
export function partAt(beat: number, build: number, vocal: number): { part: Part; at: number } {
  if (beat < build) return { part: 'build', at: Math.max(0, beat) };
  if (beat < build + vocal) return { part: 'vocal', at: beat - build };
  return { part: 'drop', at: beat - build - vocal };
}
