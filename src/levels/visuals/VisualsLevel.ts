import { drawCrowd } from '../../art/crowd';
import { lamps, LASERS, lasersBehind, lasersInFront, SHOT, type Shot } from '../../art/lasers';
import { nameInLights } from '../../art/lettering';
import { INK } from '../../art/palette';
import { drawFriend, drawHero, drawHeroArms, playing } from '../../art/people';
import { Confetti, drawBooth } from '../../art/props';
import { blend } from '../../art/raster';
import { eyeScreen, GLOWS, nameOver, rayScreen, tiles } from '../../art/screens';
import { bar, deckFront, spot, stack, type Stage, table, truss, wedge } from '../../art/stage';
import { Deck } from '../../audio/Deck';
import type { Track } from '../../audio/Track';
import { NEON_SPIN_CYCLE } from '../../audio/tracks';
import { dj } from '../../core/dj';
import type { Game } from '../../core/Game';
import { approach, clamp, noise, offTheFloor } from '../../core/math';
import type { Pointer } from '../../core/Scene';
import type { Rect } from '../../core/View';
import { CLOCK, drawClock } from '../../ui/clock';
import { box, C, clipped, disc, dither, type G, rect } from '../../ui/pixels';
import type { Level } from '../Level';
import { isOn, RULES, type Target, Targets } from './rules';
import { drawTarget } from './target';

export async function loadVisuals(game: Game): Promise<Level> {
  return new VisualsLevel(game, await game.audio.track(NEON_SPIN_CYCLE));
}

/** The song starts here in the level, where the kick is easy to follow. */
const START = 64;
/** Beats to look around before the first target is due. */
const READY = 4;

/** How a target went, shown for a moment: a spark for a hit, a red X for a miss. */
interface Spark {
  x: number;
  y: number;
  /** Null for a miss. */
  color: string | null;
  age: number;
}
const SPARK = 0.3;
const MISS = 0.45;
/** A finger may land this far from the middle of a target, in radiuses. */
const REACH = 1.7;

/**
 * Level 3. Blue targets show up all over the stage. A tap on one fires lasers and hypes the crowd, and enough of them
 * win. A ring runs out from the middle of each to its rim on the beat, and a tap right then fires an extra laser. A
 * target that gets away takes a hit with it, and it all has to be done before the clock runs out. The eye on the wall opens on every beat, and looks at the last tap.
 */
class VisualsLevel implements Level {
  private music: Deck;
  private targets = new Targets(START + READY);
  private left = RULES.seconds;
  /** Where targets can be, by their middles, and how big they are. */
  private field = { x: 0, y: 0, w: 1, h: 1, r: 1 };
  /** Where the eye looks, from -1 to 1 each way, and where it is turning to: the last tap. */
  private gaze = { x: 0, y: 0 };
  private aim = { x: 0, y: 0 };
  private eye = { x: 0, y: 0 };
  private shots: Shot[] = [];
  private sparks: Spark[] = [];
  private confetti = new Confetti();
  private backdrop = {};
  private beat = 0;
  /** The highest step the crowd has reached, so each is cheered once. */
  private reached = 0;
  private energy = 0.1;
  /** The last beat drawn once the crowd is won over, when the lasers play by themselves. */
  private finale = -1;

  constructor(
    private game: Game,
    track: Track,
  ) {
    const { ctx, master } = game.audio;
    this.music = new Deck(ctx, master, track, track.bpm, ctx.currentTime + 0.1, START);
    this.music.gain.gain.value = 0.85;
  }

  get won(): boolean {
    return this.targets.won;
  }

  get lost(): { title: string; detail: string } | null {
    return this.left > 0 || this.won ? null : { title: "TIME'S UP!", detail: `${this.targets.hits} OF ${RULES.hits} HITS` };
  }

  get rating(): number {
    return this.targets.rating;
  }

  get why(): string {
    return `${this.targets.onBeat} OF ${this.targets.done} ON BEAT`;
  }

  get progress(): number {
    return this.targets.progress;
  }

  update(dt: number): void {
    const { audio, view } = this.game;
    this.beat = this.music.beatAt(audio.heardTime());
    for (const s of [...this.shots, ...this.sparks]) s.age += dt;
    this.shots = this.shots.filter((s) => s.age < SHOT);
    this.sparks = this.sparks.filter((s) => s.age < (s.color ? SPARK : MISS));
    this.confetti.update(dt, view.h);
    if (!this.won && !this.lost) this.countDown(dt);
    const { w, h, r } = this.field;
    if (!this.lost) { for (const t of this.targets.update(this.beat, { w: w / r, h: h / r })) this.missed(...this.spotOf(t)); }
    this.gaze.x = approach(this.gaze.x, this.aim.x, 18, dt);
    this.gaze.y = approach(this.gaze.y, this.aim.y, 18, dt);
    this.energy = approach(this.energy, 0.08 + this.progress * 0.92, 5, dt);
    const beat = Math.floor(this.beat * 2);
    if (this.won && beat !== this.finale) {
      this.finale = beat;
      LASERS.forEach((_, laser) => (laser + beat) % 2 && this.shoot(laser, beat));
    }
  }

  private countDown(dt: number): void {
    const { audio } = this.game;
    const before = Math.ceil(this.left);
    this.left = Math.max(0, this.left - dt);
    const now = Math.ceil(this.left);
    if (this.lost) {
      this.targets.live = [];
      this.music.gain.gain.setTargetAtTime(0.12, audio.ctx.currentTime, 0.15);
      audio.fx.womp();
    } else if (now < before && now <= 5) audio.fx.tick(now % 2 === 0);
  }

  private shoot(laser: number, step: number): void {
    this.shots = this.shots.filter((s) => s.laser !== laser);
    this.shots.push({ laser, step, age: 0 });
  }

  private tap(x: number, y: number): void {
    if (this.won || this.lost) return;
    const { audio, view, reducedMotion } = this.game;
    this.lookAt(x, y);
    const touches = (t: Target) => {
      const [tx, ty] = this.spotOf(t);
      return Math.hypot(x - tx, y - ty) <= this.field.r * REACH;
    };
    const tap = this.targets.tap(this.music.beatAt(audio.heardTime()), touches);
    if (tap === 'echo') return;
    if (tap === 'miss') return this.missed(x, y);
    const { step, hits: n } = this.targets;
    // The more hyped the crowd, the more lasers a tap sets off, and one more on the beat.
    const lasers = 1 + step + (tap === 'on beat' ? 1 : 0);
    for (let i = 0; i < lasers; i++) this.shoot((n + i) % LASERS.length, n);
    const laser = n % LASERS.length;
    audio.fx.zap(laser, audio.ctx.currentTime, 0.5);
    this.sparks.push({ x, y, color: LASERS[laser]!.color, age: 0 });
    const calm = reducedMotion.matches;
    if (this.won) {
      audio.fx.cheer();
      this.confetti.burst(view.w, view.h, calm ? 40 : 170);
    } else if (step > this.reached) {
      this.reached = step;
      audio.fx.roar(0.4 + step * 0.2);
      this.confetti.burst(view.w, view.h, calm ? 15 : 30 + step * 20);
    }
  }

  private missed(x: number, y: number): void {
    this.game.audio.fx.miss();
    this.sparks.push({ x, y, color: null, age: 0 });
  }

  /** Where a target is on the screen. */
  private spotOf({ x, y }: Target): [number, number] {
    const { field } = this;
    return [Math.round(field.x + x * field.w), Math.round(field.y + y * field.h)];
  }

  /**
   * Turns the eye to a tap. A tap close to the pupil only turns it a little. Each way is worked out
   * alone, so a tap low on a tall screen still looks clearly left or right.
   */
  private lookAt(x: number, y: number): void {
    this.aim = { x: clamp((x - this.eye.x) / 60, -1, 1), y: clamp((y - this.eye.y) / 60, -1, 1) };
  }

  pointerDown(p: Pointer): void {
    this.tap(p.x, p.y);
  }

  keyDown(key: string, repeat: boolean): void {
    if (repeat || (key !== ' ' && key !== 'Enter')) return;
    // Keys need no aim, so with them it is all about the beat.
    const [next] = this.targets.live;
    if (!next) return;
    if (isOn(next, this.beat)) return this.tap(...this.spotOf(next));
    this.targets.lose(next, this.beat);
    this.missed(...this.spotOf(next));
  }

  dispose(): void {
    this.music.stop();
  }

  // ---- Picture ----

  private layout(hud: Rect): { stage: Stage; floor: number; crowd: number } {
    const { view } = this.game;
    const { w, h, safe } = view;
    const top = hud.y + hud.h;
    const r = Math.max(15, view.css(34));
    // On a wide screen they stay near the stage, within reach of the mouse.
    const width = Math.min(safe.w, 340) - r * 2 - 8;
    this.field = { x: safe.x + (safe.w - width) / 2, y: top + r + 8, w: width, h: safe.y + safe.h - top - r * 2 - 16, r };
    const crowd = Math.round(clamp((h - top) * 0.34, 30, 170));
    return { stage: { area: { x: 0, y: top, w, h: h - top }, booth: h - crowd + 6, truss: top + 6 }, floor: h, crowd };
  }

  draw(hud: Rect): void {
    const { view, reducedMotion } = this.game;
    const { g, w, h } = view;
    const { stage, floor, crowd } = this.layout(hud);
    view.cached(this.backdrop, (bg) => drawClub(bg, w, h, stage));
    const cx = Math.round(w / 2);
    const up = offTheFloor(this.beat);
    const heroY = stage.booth - 34 - (up ? 1 : 0);
    const r = screen(stage);
    // The name takes the top of the wall and the eye watches from under it, clear of the DJ's head.
    // The clock hangs over the wall, or beside it where there is space.
    const beside = r.x > CLOCK.w + 12;
    const clock = beside ? 0 : CLOCK.h - 4;
    const wall = heroClear(stage) - r.y;
    const room = wall - clock;
    const sign = dj.name ? Math.round(clamp(room * 0.36, 12, 46)) : 0;
    const eyeY = sign ? Math.round(r.y + clock + sign + (room - sign) / 2) : Math.round((stage.truss + clock + stage.booth - 34) / 2) - 2;
    this.eye = { x: cx, y: eyeY };
    this.drawScreen(g, r, eyeY, { wall, room, sign, top: r.y + clock });
    for (const s of this.shots) lasersBehind(g, stage, s);
    const pose = this.won ? 'win' : playing(this.beat);
    drawHero(g, cx, heroY, pose, this.lost ? 'sad' : this.targets.step > 0 ? 'happy' : 'calm');
    drawBooth(g, cx, stage.booth, { a: this.beat, b: this.beat, level: 0.5 + this.energy / 2 });
    drawHeroArms(g, cx, heroY, pose);
    const last = this.shots[this.shots.length - 1];
    const color = last ? LASERS[last.laser]!.color : null;
    table(g, cx, stage.booth, this.beat, color ? [color, C.white, color, '#2a206c'] : ['#e04aa8', '#a83cc0', '#6a34c0', '#442a9c']);

    for (const s of this.shots) lasersInFront(g, stage, s);
    this.drawLamps(g, stage);
    if (!this.won) drawClock(g, beside ? Math.round(r.x / 2) : cx, stage.truss + 9, this.left, !this.lost);
    drawCrowd(g, {
      width: w,
      floor,
      height: crowd,
      beat: this.beat,
      energy: this.energy,
      calm: reducedMotion.matches,
      light: { shade: '#140f3c', dark: [0.3, 0.62], rim: color ?? '#b04a9c' },
    });
    this.confetti.draw(g);
    // Nothing gets in front of what there is to tap. The next one goes on top.
    for (const t of [...this.targets.live].reverse()) {
      const since = this.beat - t.beat;
      drawTarget(g, ...this.spotOf(t), this.field.r, clamp(1 + since / t.lead, 0, 1), since, isOn(t, this.beat));
    }
    for (const s of this.sparks) drawSpark(g, s);
  }

  /** The video wall: an eye that opens wide on every beat and takes the colours of the last laser. */
  private drawScreen(g: G, r: Rect, eyeY: number, { wall, room, sign, top }: { wall: number; room: number; sign: number; top: number }): void {
    const last = this.shots[this.shots.length - 1];
    const glow = last ? [GLOWS.acid, GLOWS.candy, GLOWS.ice, GLOWS.heat][last.laser]! : [GLOWS.fire, GLOWS.candy][Math.floor(this.beat / 16) & 1]!;
    clipped(g, r, () => {
      // Once the crowd is won over, the wall is all theirs.
      const party = sign > 0 && this.won;
      const paint = Math.floor(this.beat / 4);
      if (party) rayScreen(g, r, this.beat, 1, wall, paint);
      else eyeScreen(g, r, this.beat, last ? 1 : 0.35 + this.energy * 0.4, glow, (eyeY - r.y) / r.h, 0, this.gaze, sign ? (room - sign) * 0.5 : undefined);
      tiles(g, r);
      if (party) nameOver(g, r, dj.name, this.beat, wall, paint);
      else nameInLights(g, dj.name, r.x + r.w / 2, top + 1 + sign / 2, r.w - 6, sign, this.beat, last ? last.laser : 0);
    });
  }

  private drawLamps(g: G, s: Stage): void {
    const lit = (laser: number) => this.shots.some((k) => k.laser === laser);
    const bar = Math.floor(this.beat);
    lamps(s.area).forEach((x, i) => {
      spot(g, x, s.truss + 3, Math.sin(bar * 0.8 + i * 1.1) * 0.3, (i + bar) % 2 === 0 ? GLOWS.candy[2 + (i % 2)]! : null, 0);
    });
    for (const x of [s.area.x + 8, s.area.x + s.area.w - 9]) {
      disc(g, x, s.truss + 5, 6, C.black);
      disc(g, x, s.truss + 5, 5, lit(1) ? LASERS[1]!.color : '#544f8a');
      disc(g, x, s.truss + 5, 2, lit(1) ? C.white : '#8d88b8');
    }
  }
}

/** A big X that jumps up and then breaks into dots. */
function drawMiss(g: G, x: number, y: number, t: number): void {
  const n = t < 0.12 ? 5 : 8;
  const ink = t < 0.65 ? C.red : dither(g, C.red);
  for (const [grow, color] of [[1, C.black], [0, ink]] as const) {
    if (grow && t >= 0.65) continue;
    for (let i = -n; i <= n; i++) for (const d of [i, -i]) rect(g, x + i - 2 - grow, y + d - 2 - grow, 4 + grow * 2, 4 + grow * 2, color);
  }
}

/** Eight dots flying out from a tap. */
function drawSpark(g: G, { x, y, color, age }: Spark): void {
  if (!color) return drawMiss(g, Math.round(x), Math.round(y), age / MISS);
  const t = age / SPARK;
  const size = t < 0.5 ? 3 : 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = 4 + 14 * Math.sqrt(t);
    rect(g, Math.round(x + Math.cos(a) * d) - 1, Math.round(y + Math.sin(a) * d) - 1, size, size, i % 2 ? C.white : color);
  }
}

/** The top of the DJ's head, with some air over it. */
const heroClear = (s: Stage): number => s.booth - 46;

function screen(s: Stage): Rect {
  const w = Math.min(s.area.w - 24, 190);
  const top = s.truss + 12;
  return { x: Math.round(s.area.x + (s.area.w - w) / 2), y: top, w, h: Math.max(20, s.booth - top - 8) };
}

/** The club with the lights down. Drawn once per screen size. */
function drawClub(g: G, w: number, h: number, s: Stage): void {
  const { area, truss: top, booth } = s;
  // Bare brick, washed with colour from the stage.
  const cx = w / 2;
  for (let y = area.y, j = 0; y < booth + 4; y += 6, j++) {
    for (let x = j % 2 ? -7 : 0; x < w; x += 14) {
      const near = 1 - Math.min(1, Math.hypot((x - cx) / 230, (y - (top + booth) / 2) / 170));
      const c = blend(blend('#1c1740', '#33245e', noise(x + j * 31)), '#a03a8c', near * 0.5);
      rect(g, x, y, 13, 5, c);
      rect(g, x, y, 13, 1, blend(c, '#ffb8d4', 0.12));
      rect(g, x + 13, y, 1, 6, '#120e2c');
      rect(g, x, y + 5, 14, 1, '#120e2c');
    }
  }
  const r = screen(s);
  // Down the sides of a wide room: the bar on the left, and a balcony with people on it on the right.
  const side = r.x - 44;
  if (side > 54) {
    bar(g, 8, booth + 2, Math.min(side - 16, 92), Math.min(96, booth - top - 22));
    const bx = r.x + r.w + 44;
    const by = Math.round(top + (booth - top) * 0.62);
    for (let i = 0; bx + 14 + i * 24 < w + 6; i++) drawFriend(g, bx + 16 + i * 24, by - 26, 9 + i * 3, i % 3 === 1 ? 1 : 0, 'happy', true);
    rect(g, bx, by - 6, w - bx, 2, '#e0986a');
    for (let x = bx; x < w; x += 5) rect(g, x, by - 4, 1, 12, '#8d88b8');
    rect(g, bx, by + 7, w - bx, 8, INK);
    rect(g, bx, by + 7, w - bx, 2, '#7a3f52');
    for (let x = bx + 4; x < w; x += 10) rect(g, x, by + 11, 3, 2, (x >> 1) % 3 ? C.pink : C.gold);
  }
  // Speakers, where there is room for whole ones.
  if (r.x >= 36) { for (const k of [-1, 1]) stack(g, k < 0 ? r.x - 34 : r.x + r.w + 4, booth + 2, top + 26, 30, k < 0 ? '#ff77a8' : '#4ad8d8'); }
  box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
  rect(g, r.x - 2, r.y - 3, r.w + 4, 1, '#c9c2ec');
  box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
  truss(g, 0, top, w);
  deckFront(g, 0, booth, w, h - booth);
  for (const k of [-1, 1]) wedge(g, cx + k * 86, booth + 2);
}
