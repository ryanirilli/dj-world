export const RULES = {
  /** Seconds from sunset to full night. */
  sunset: 60,
  /** The beats of the career coming by: the first level, how long each one gets, the countdown, the drop and the end. */
  recap: { from: 16, each: 16, ready: 80, count: 92, drop: 96, cheers: 112, end: 128 },
};

/** How hard "Love Hurts" is partying, for each run of 32 beats: breakdowns, build-ups and drops. */
const SECTIONS = [0.3, 0.6, 0.6, 1, 1, 0.35, 0.4, 0.7, 1, 0.8, 1, 0.35, 1, 0.4];
const SECTION = 32;

/** From 0 in a breakdown to 1 in a drop. The last four beats before a drop climb towards it. */
export function powerAt(beat: number): number {
  const i = Math.floor(beat / SECTION);
  const now = SECTIONS[i % SECTIONS.length]!;
  const next = SECTIONS[(i + 1) % SECTIONS.length]!;
  const climb = Math.max(0, (beat % SECTION) - (SECTION - 4)) / 4;
  return next > now ? now + (next - now) * climb * 0.6 : now;
}

/** Shuffles through every scene before any comes back, and never shows the same one twice in a row. */
export class Shuffle {
  private bag: number[] = [];

  constructor(
    private count: number,
    private current: number,
    private random: () => number = Math.random,
  ) {}

  next(): number {
    this.bag = this.bag.filter((i) => i !== this.current);
    if (!this.bag.length) this.bag = Array.from({ length: this.count }, (_, i) => i).filter((i) => i !== this.current);
    this.current = this.bag.splice(Math.floor(this.random() * this.bag.length), 1)[0]!;
    return this.current;
  }
}
