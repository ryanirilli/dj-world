/** What the crowd makes of a level, from a miss to the very best. Every win is worth more than a miss. */
export const RATINGS = ['chopped', 'kinda alright', 'mid', 'low key fire', 'dope af'] as const;
export const MISS = 0;
export const PASS = 1;
export const PERFECT = RATINGS.length - 1;

/** What it takes to be mid, low key fire and dope af. */
export type Bars = readonly [mid: number, fire: number, dope: number];

/** The rating, as a place in `RATINGS`, of a win where more is better. */
export const rateHigh = (value: number, bars: Bars): number => PASS + bars.filter((bar) => value >= bar).length;

/** The same for a win where less is better, like a time. */
export const rateLow = (value: number, bars: Bars): number => PASS + bars.filter((bar) => value <= bar).length;

export const inWords = (rating: number): string => RATINGS[rating]!.toUpperCase();
