/** Every number that decides how the level feels. */
export const RULES = {
  /** Taps on the beat it takes to win. */
  hits: 16,
  /**
   * How far from the beat a tap still counts, in beats. Being late is forgiven a bit more, as a
   * touch takes a moment to arrive. Halfway between beats is always a miss.
   */
  early: 0.27,
  late: 0.32,
  /** Hits at which the crowd steps up. Every step adds a laser to each hit. */
  steps: [6, 11],
};

/** Counts the taps that land on the beat, without any drawing or sound. */
export class Taps {
  hits = 0;
  /** The last beat that was tapped at. */
  private spent = -Infinity;

  /**
   * A tap this many beats into the song. Says whether it was on the beat. Every beat takes one tap,
   * so hammering away gets nowhere.
   */
  tap(at: number): boolean {
    const beat = Math.round(at);
    const off = at - beat;
    const fresh = beat > this.spent;
    this.spent = Math.max(this.spent, beat);
    if (!fresh || off < -RULES.early || off > RULES.late) return false;
    this.hits = Math.min(RULES.hits, this.hits + 1);
    return true;
  }

  get won(): boolean {
    return this.hits >= RULES.hits;
  }

  /** From 0 to 1. */
  get progress(): number {
    return this.hits / RULES.hits;
  }

  /** How many steps up the crowd has gone. */
  get step(): number {
    return RULES.steps.filter((n) => this.hits >= n).length;
  }
}
