import { clamp } from '../../core/math';

/** Every number that decides how the level feels. Times are in beats. */
export const RULES = {
  /** Targets hit on the beat it takes to win. A miss takes one away again. */
  hits: 16,
  /**
   * How far from its beat a target can still be hit. Being late is forgiven a bit more, as a touch
   * takes a moment to arrive.
   */
  early: 0.25,
  late: 0.3,
  /** A target shows up this long before its beat. */
  lead: 2,
  /** From one target to the next, and in the quick pairs at the end. */
  gap: 2,
  quick: 1,
  /** A stray tap this long before the next beat is let go, like the second of a double tap. */
  stray: 1.2,
  /** How far apart targets are, in radiuses: always, and at most in a quick pair. */
  apart: 3,
  near: 5,
  /** Hits at which the crowd steps up. Every step adds a laser to each hit. The last one starts the quick pairs. */
  steps: [6, 11],
};

/** Something to tap on its beat. It sits at `x` and `y`, from 0 to 1, in the room there is for targets. */
export interface Target {
  beat: number;
  x: number;
  y: number;
}

/** The size of the room for targets, in radiuses of a target. */
interface Room {
  w: number;
  h: number;
}

/** The targets and the count of hits, without any drawing or sound. */
export class Targets {
  hits = 0;
  /** What there is to tap now, the next one first. */
  live: Target[] = [];
  private last: Target | null = null;
  private quick = false;

  /** The first target is for the beat `next`. */
  constructor(private next: number, private random: () => number = Math.random) {}

  /** Brings up targets in time for their beats, and hands back the ones that went by without a tap. */
  update(at: number, room: Room): Target[] {
    if (this.won) return [];
    while (at >= this.next - RULES.lead) {
      this.last = { beat: this.next, ...this.place(room) };
      this.live.push(this.last);
      // Once the crowd is going, every other target follows right on the one before.
      this.quick = this.step === RULES.steps.length && !this.quick;
      this.next += this.quick ? RULES.quick : RULES.gap;
    }
    const gone = this.live.filter((t) => at > t.beat + RULES.late);
    this.live = this.live.filter((t) => !gone.includes(t));
    gone.forEach(() => this.miss());
    return gone;
  }

  /**
   * A tap, that counts for the next target whether it lands on it or not. One tap is all a target gets, so
   * hammering away gets nowhere.
   */
  tap(at: number, touches: (t: Target) => boolean): boolean {
    const [next] = this.live;
    if (!next || at < next.beat - RULES.stray) return false;
    this.live.shift();
    if (!touches(next) || !isOn(next, at)) {
      this.miss();
      return false;
    }
    this.hits++;
    if (this.won) this.live = [];
    return true;
  }

  private miss(): void {
    this.hits = Math.max(0, this.hits - 1);
  }

  /** Somewhere new: clear of the last target, but within reach of it in a quick pair. */
  private place(room: Room): { x: number; y: number } {
    const { last } = this;
    const most = this.quick ? RULES.near : Infinity;
    let best = { x: 0.5, y: 0.5 };
    let off = Infinity;
    for (let i = 0; i < 30 && off > 0; i++) {
      const spot = { x: this.random(), y: this.random() };
      const far = last ? Math.hypot((spot.x - last.x) * room.w, (spot.y - last.y) * room.h) : RULES.apart;
      const wrong = Math.abs(far - clamp(far, RULES.apart, most));
      if (wrong < off) [best, off] = [spot, wrong];
    }
    return best;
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

/** Whether a tap at this moment would hit the target. */
export const isOn = ({ beat }: Target, at: number): boolean => at >= beat - RULES.early && at <= beat + RULES.late;
