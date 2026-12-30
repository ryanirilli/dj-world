import { clamp } from '../../core/math';
import { type Bars, rateHigh } from '../ratings';

/** Every number that decides how the level feels. Times are in beats. */
export const RULES = {
  /** Seconds there are for it. */
  seconds: 30,
  /** Targets it takes to win. One that gets away takes a hit with it. */
  hits: 16,
  /** How much of the show has to be on the beat to be mid, low key fire and dope af. */
  bars: [0.25, 0.5, 0.75] as Bars,
  /** How far from its beat a hit is still on it. A target is gone after that. */
  early: 0.33,
  late: 0.3,
  /** A target shows up this long before its beat: less with every step the crowd goes up. */
  leads: [2, 1.7, 1.5],
  /** From one target to the next, and from the first to the second of a quick pair. */
  gap: 2,
  quick: 1,
  /** Taps where a target was are let go for this long, as they were meant for it. */
  echo: 1,
  /** How far one target is from the next, in radiuses: clear of it, but never all the way across the screen. */
  apart: { least: 3, most: 8, quick: 5 },
  /** Hits at which the crowd steps up. Every step adds a laser to each hit. The first one starts the quick pairs. */
  steps: [6, 11],
};

/** Something to tap on its beat. It sits at `x` and `y`, from 0 to 1, in the room there is for targets. */
export interface Target {
  beat: number;
  /** How long before its beat it showed up. */
  lead: number;
  x: number;
  y: number;
}

/** The size of the room for targets, in radiuses of a target. */
interface Room {
  w: number;
  h: number;
}

/** What a tap did. An echo is a tap where a target just was: neither good nor bad. */
export type Tap = 'on beat' | 'hit' | 'miss' | 'echo';

/** The targets and the count of hits, without any drawing or sound. */
export class Targets {
  hits = 0;
  /** Targets that are done with, hit or not, and how many of them were hit on the beat. */
  done = 0;
  onBeat = 0;
  /** What there is to tap now, the next one first. */
  live: Target[] = [];
  private last: Target | null = null;
  /** The next target is the second of a quick pair. */
  private quick = false;
  /** Targets that were hit or got away, and when. */
  private past: { target: Target; at: number }[] = [];

  /** The first target is for the beat `next`. */
  constructor(private next: number, private random: () => number = Math.random) {}

  /** Brings up targets in time for their beats, and hands back the ones that went by without a hit. */
  update(at: number, room: Room): Target[] {
    if (this.won) return [];
    const lead = RULES.leads[this.step]!;
    while (at >= this.next - lead) {
      this.last = { beat: this.next, lead, ...this.place(room) };
      this.live.push(this.last);
      this.quick = this.step > 0 && !this.quick;
      this.next += this.quick ? RULES.quick : RULES.gap;
    }
    const gone = this.live.filter((t) => at > t.beat + RULES.late);
    gone.forEach((t) => this.lose(t, at));
    return gone;
  }

  /** A tap. On a target it always counts, and on its beat it counts as such. */
  tap(at: number, touches: (t: Target) => boolean): Tap {
    const hit = this.live.find(touches);
    if (!hit) return this.past.some((p) => at < p.at + RULES.echo && touches(p.target)) ? 'echo' : 'miss';
    this.retire(hit, at);
    this.hits++;
    if (this.won) this.live = [];
    if (!isOn(hit, at)) return 'hit';
    this.onBeat++;
    return 'on beat';
  }

  /** A target got away. */
  lose(target: Target, at: number): void {
    this.retire(target, at);
    this.hits = Math.max(0, this.hits - 1);
  }

  private retire(target: Target, at: number): void {
    this.done++;
    this.live = this.live.filter((t) => t !== target);
    this.past = [...this.past.slice(-3), { target, at }];
  }

  /** Somewhere new: clear of the last target, and within reach of it. */
  private place(room: Room): { x: number; y: number } {
    const { last } = this;
    const { least } = RULES.apart;
    const most = this.quick ? RULES.apart.quick : RULES.apart.most;
    let best = { x: 0.5, y: 0.5 };
    let off = Infinity;
    // The best of a few tries will do where there is no such place.
    for (let i = 0; i < 40 && off > 0; i++) {
      const spot = { x: this.random(), y: this.random() };
      const far = last ? Math.hypot((spot.x - last.x) * room.w, (spot.y - last.y) * room.h) : least;
      const wrong = Math.abs(far - clamp(far, least, most));
      if (wrong < off) [best, off] = [spot, wrong];
    }
    return best;
  }

  get won(): boolean {
    return this.hits >= RULES.hits;
  }

  get rating(): number {
    return rateHigh(this.onBeat / this.done, RULES.bars);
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

/** Whether this moment is on the beat of the target. */
export const isOn = ({ beat }: Target, at: number): boolean => at >= beat - RULES.early && at <= beat + RULES.late;
