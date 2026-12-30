import { clamp } from '../../core/math';
import { type Bars, PASS, rateLow } from '../ratings';

/** Every number that decides how the level feels. Distances are in game pixels, times in seconds. */
export const RULES = {
  flyers: 20,
  seconds: 60,
  strikes: 3,
  /**
   * Seconds a win may take to be mid, low key fire and dope af. Every strike costs a step on top. Someone who never
   * puts a foot wrong takes 32 to 40, depending on who walks by.
   */
  bars: [53, 47, 41] as Bars,
  lanes: 3,
  /** How long one step up or down a lane takes. */
  hop: 0.13,
  /** How close someone has to pass to take a flyer. Cops need to be a little closer, to be fair. */
  reach: 19,
  copReach: 13,
  /** After a strike the DJ is dazed: no flyers go out, and no second strike either. */
  dazed: 1.1,
  /** Pause between one person setting off and the next. */
  peopleEvery: [1.1, 2.3] as [number, number],
  /** The same for cops, at the start of the minute and at the end. */
  copsEvery: { start: [3.8, 5.8] as [number, number], end: [2.4, 3.6] as [number, number] },
  /** Walking speed on a phone. Wider streets are walked faster, so the wait feels the same. */
  strollers: [24, 38] as [number, number],
  hurriers: [46, 70] as [number, number],
  cops: [30, 48] as [number, number],
  /** Two people never reach the DJ in the same lane closer together than this. */
  gap: 0.7,
  /** Cops never reach the DJ closer together than this, so there is always a safe lane. */
  copGap: 1.3,
};

/** How far off screen people start and vanish. */
const EDGE = 18;
const PHONE_HALF = 98;

export interface Walker {
  id: number;
  cop: boolean;
  lane: number;
  /** Distance from the DJ, who stands at zero. */
  x: number;
  dir: 1 | -1;
  speed: number;
  /** Has met the DJ: has a flyer, or if a cop, has blown the whistle. */
  met: boolean;
  /** Seconds left standing still, for a cop writing a ticket. */
  stopped: number;
}

type StreetEvent = { type: 'flyer' | 'strike'; walker: Walker };

/** The street and everyone on it, without any drawing or sound. */
export class Street {
  walkers: Walker[] = [];
  given = 0;
  strikes = 0;
  time = 0;
  dazed = 0;
  /** Where the DJ is, and where the player wants them. */
  lane = 1;
  target = 1;
  /** Progress of the step from `from` to `lane`, 1 when standing. */
  step = 1;
  from = 1;
  /** Which way the DJ looks: -1 is left, 1 is right. */
  facing: 1 | -1 = 1;
  private nextId = 0;
  private nextPerson = 0.2;
  private nextCop = 3;
  private half = PHONE_HALF;

  constructor(private random: () => number = Math.random) {}

  /** Tells the street how wide the view is. */
  resize(width: number): void {
    this.half = width / 2;
  }

  get won(): boolean {
    return this.given >= RULES.flyers;
  }

  get rating(): number {
    return Math.max(PASS, rateLow(this.time, RULES.bars) - this.strikes);
  }

  get busted(): boolean {
    return this.strikes >= RULES.strikes;
  }

  get late(): boolean {
    return !this.won && !this.busted && this.time >= RULES.seconds;
  }

  get over(): boolean {
    return this.won || this.busted || this.late;
  }

  get secondsLeft(): number {
    return Math.max(0, RULES.seconds - this.time);
  }

  move(dir: 1 | -1): void {
    this.goTo(this.target + dir);
  }

  goTo(lane: number): void {
    if (!this.over) this.target = clamp(lane, 0, RULES.lanes - 1);
  }

  update(dt: number): StreetEvent[] {
    const events: StreetEvent[] = [];
    if (!this.over) this.time += dt;
    this.dazed = Math.max(0, this.dazed - dt);
    this.walk(dt);
    this.arrive(dt);
    this.hop(dt);
    this.look();
    // Only counts when standing still in a lane, so passing through one on the way is safe.
    if (this.over || this.dazed > 0 || this.step < 1 || this.lane !== this.target) return events;
    for (const w of this.walkers) {
      if (w.met || w.lane !== this.lane || Math.abs(w.x) > (w.cop ? RULES.copReach : RULES.reach)) continue;
      w.met = true;
      if (w.cop) {
        this.strikes++;
        this.dazed = RULES.dazed;
        w.stopped = RULES.dazed;
        events.push({ type: 'strike', walker: w });
        break;
      }
      this.given++;
      events.push({ type: 'flyer', walker: w });
      if (this.won) break;
    }
    return events;
  }

  /** Turns to whoever gets to the DJ next: in this lane if anyone is coming, else in another. */
  private look(): void {
    let next: Walker | undefined;
    let best = Infinity;
    for (const w of this.walkers) {
      const here = w.lane === this.target;
      const ahead = -w.x * w.dir;
      // Not those already met, gone past or still off screen, nor cops the DJ is not in the way of.
      if (w.met || ahead <= 0 || ahead > this.half || (w.cop && !here)) continue;
      const wait = ahead / w.speed + (here ? 0 : 1000);
      if (wait < best) [next, best] = [w, wait];
    }
    if (next) this.facing = next.x < 0 ? -1 : 1;
  }

  private hop(dt: number): void {
    if (this.step >= 1 && this.lane !== this.target) {
      this.from = this.lane;
      this.lane += Math.sign(this.target - this.lane);
      this.step = 0;
    }
    this.step = Math.min(1, this.step + dt / RULES.hop);
  }

  private walk(dt: number): void {
    for (const w of this.walkers) {
      if (w.stopped > 0) w.stopped -= dt;
      else w.x += w.dir * w.speed * dt;
    }
    this.walkers = this.walkers.filter((w) => w.x * w.dir < this.half + EDGE);
  }

  private arrive(dt: number): void {
    this.nextPerson -= dt;
    this.nextCop -= dt;
    if (this.nextPerson <= 0 && this.add(false)) this.nextPerson = this.between(RULES.peopleEvery);
    if (this.nextCop <= 0 && this.add(true)) {
      const { start, end } = RULES.copsEvery;
      const t = Math.min(1, this.time / RULES.seconds);
      this.nextCop = this.between([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]);
    }
  }

  /** Sends someone in from either side. Says no when they would bunch up with others at the DJ. */
  private add(cop: boolean): boolean {
    const range = cop ? RULES.cops : this.random() < 0.3 ? RULES.hurriers : RULES.strollers;
    const speed = this.between(range) * clamp(this.half / PHONE_HALF, 0.85, 1.8);
    const dir = this.random() < 0.5 ? 1 : -1;
    const lane = Math.floor(this.random() * RULES.lanes);
    const eta = (this.half + EDGE) / speed;
    for (const w of this.walkers) {
      const other = (-w.x * w.dir) / w.speed;
      if (other < -0.3) continue;
      const apart = Math.abs(other - eta);
      if (w.lane === lane && apart < RULES.gap) return false;
      if (cop && w.cop && apart < RULES.copGap) return false;
    }
    this.walkers.push({ id: this.nextId++, cop, lane, x: -dir * (this.half + EDGE), dir, speed, met: false, stopped: 0 });
    return true;
  }

  private between([lo, hi]: [number, number]): number {
    return lo + (hi - lo) * this.random();
  }
}
