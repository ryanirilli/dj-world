import { keycap } from '../../art/gear';
import { drawPromoter, drawWalker, flyer, STANDING, type StreetPose } from '../../art/people';
import { Confetti } from '../../art/props';
import { Deck } from '../../audio/Deck';
import type { Track } from '../../audio/Track';
import { DISCO_LOOP } from '../../audio/tracks';
import type { Game } from '../../core/Game';
import { clamp, lerp, offTheFloor } from '../../core/math';
import type { Pointer } from '../../core/Scene';
import { inside, nowhere, type Rect } from '../../core/View';
import { drawClock } from '../../ui/clock';
import { box, C, type G, rect, text } from '../../ui/pixels';
import type { Level } from '../Level';
import { RULES, Street, type Walker } from './rules';
import { drawShadow, drawStreet, drawTraffic, laneFloor, laneTop, type StreetLayout } from './street';

export async function loadPromoter(game: Game): Promise<Level> {
  return new PromoterLevel(game, await game.audio.track(DISCO_LOOP));
}

/** A flyer on its way from the DJ's hand, or a note over someone's head. */
interface Bit {
  kind: 'note' | 'strike';
  walker: Walker;
  age: number;
}

const BIT_LIFE = 0.9;
/** How far a finger goes, in the pixels of the page, before it counts as a swipe. */
const SWIPE = 22;

/**
 * Level 2. People and cops walk past on three lanes. The DJ stands in the middle and steps between
 * lanes; anyone who passes close by gets a flyer, whether that was a good idea or not.
 */
class PromoterLevel implements Level {
  private street = new Street();
  private music: Deck;
  private confetti = new Confetti();
  private backdrop = {};
  private bits: Bit[] = [];
  private beat = 0;
  private time = 0;
  /** The side of the person just given a flyer, for a moment after. */
  private side: 1 | -1 = 1;
  private poseLeft = 0;
  private lastTick = 10;
  private ended = false;
  private l: StreetLayout = { top: 0, wall: 0, pitch: 0, kerb: 0, bottom: 0 };
  private up = nowhere();
  private down = nowhere();
  /** Fingers get buttons. With a mouse or keys, the lanes themselves and the arrow keys do. */
  private touch = matchMedia('(any-pointer: coarse)').matches;
  /** Where each finger came down, and on which button, until it turns out to be a tap or a swipe. */
  private fingers = new Map<number, { x: number; y: number; button: 1 | -1 | undefined }>();

  constructor(
    private game: Game,
    track: Track,
  ) {
    const { ctx, master } = game.audio;
    this.music = new Deck(ctx, master, track, track.bpm, ctx.currentTime + 0.1, 0);
    this.music.gain.gain.value = 0.75;
    this.street.resize(game.view.w);
  }

  get won(): boolean {
    return this.street.won;
  }

  get lost(): { title: string; detail: string } | null {
    const { busted, late, given } = this.street;
    if (!busted && !late) return null;
    return { title: busted ? 'BUSTED!' : "TIME'S UP!", detail: `${given} OF ${RULES.flyers} FLYERS` };
  }

  get rating(): number {
    return this.street.rating;
  }

  get why(): string {
    const { time, strikes } = this.street;
    return `${Math.round(time)} SEC, ${strikes || 'NO'} STRIKE${strikes === 1 ? '' : 'S'}`;
  }

  get progress(): number {
    return this.street.given / RULES.flyers;
  }

  update(dt: number): void {
    const { audio, view, reducedMotion } = this.game;
    this.time += dt;
    this.beat = this.music.beatAt(audio.heardTime());
    this.street.resize(view.w);
    for (const e of this.street.update(dt)) {
      this.bits.push({ kind: e.type === 'flyer' ? 'note' : 'strike', walker: e.walker, age: 0 });
      if (e.type === 'flyer') {
        audio.fx.handout(this.progress);
        this.side = e.walker.x < 0 ? -1 : 1;
        this.poseLeft = 0.35;
      } else audio.fx.whistle();
    }
    this.poseLeft -= dt;
    for (const b of this.bits) b.age += dt;
    this.bits = this.bits.filter((b) => b.age < BIT_LIFE);
    this.confetti.update(dt, view.h);

    const left = Math.ceil(this.street.secondsLeft);
    if (left <= 5 && left < this.lastTick && !this.street.over) audio.fx.tick(left % 2 === 0);
    this.lastTick = left;
    if (this.street.over && !this.ended) {
      this.ended = true;
      if (this.won) {
        audio.fx.cheer();
        this.confetti.burst(view.w, view.h, reducedMotion.matches ? 40 : 170);
      } else {
        this.music.gain.gain.setTargetAtTime(0.12, audio.ctx.currentTime, 0.15);
        audio.fx.womp();
      }
    }
  }

  pointerDown(p: Pointer): void {
    const under = ([[this.up, -1], [this.down, 1]] as const).find(([r]) => this.touch && inside(r, p.x, p.y, 2));
    this.fingers.set(p.id, { x: p.x, y: p.y, button: under?.[1] });
  }

  /** A swipe up or down steps one lane, wherever it is made and before the finger lifts. */
  pointerMove(p: Pointer): void {
    const from = this.fingers.get(p.id);
    if (!from) return;
    const dy = p.y - from.y;
    if (Math.abs(dy) < this.game.view.css(SWIPE) || Math.abs(dy) < Math.abs(p.x - from.x)) return;
    // One swipe is one lane, and no longer a tap.
    this.fingers.delete(p.id);
    this.street.move(dy < 0 ? -1 : 1);
  }

  pointerUp(p: Pointer): void {
    // A quick flick may end before it was ever seen to move.
    this.pointerMove(p);
    const tap = this.fingers.get(p.id);
    if (!tap) return;
    this.fingers.delete(p.id);
    if (tap.button) return this.street.move(tap.button);
    // Touching a lane walks there.
    const lane = Math.floor((tap.y - laneTop(this.l, 0)) / this.l.pitch);
    if (lane >= 0 && lane < RULES.lanes) this.street.goTo(lane);
  }

  keyDown(key: string, repeat: boolean): void {
    if (repeat) return;
    if (key === 'ArrowUp' || key === 'w') this.street.move(-1);
    if (key === 'ArrowDown' || key === 's') this.street.move(1);
  }

  release(): void {
    this.fingers.clear();
  }

  dispose(): void {
    this.music.stop();
  }

  // ---- Picture ----

  private layout(hud: Rect): void {
    const { view } = this.game;
    const { w, h, safe } = view;
    const top = hud.y + hud.h;
    const wide = w >= 300;
    const bh = Math.max(view.css(56), 22);
    // Upright phones get the buttons under the street, wider screens beside the DJ's thumb.
    const bottom = safe.y + safe.h - (wide || !this.touch ? 0 : bh + 8);
    const space = bottom - top;
    const pitch = Math.round(clamp(space * 0.17, 25, 44));
    const road = clamp(Math.round(space * 0.1), 4, 40);
    const kerb = bottom - road;
    this.l = { top, wall: kerb - pitch * RULES.lanes - 6, pitch, kerb, bottom };
    if (wide) {
      const bw = Math.max(view.css(64), 26);
      const x = safe.x + safe.w - bw - 6;
      const mid = Math.round((laneTop(this.l, 0) + kerb) / 2);
      const y = Math.min(mid - bh - 2, h - bh * 2 - 8);
      this.up = { x, y, w: bw, h: bh };
      this.down = { x, y: y + bh + 4, w: bw, h: bh };
    } else {
      const bw = Math.floor((safe.w - 15) / 2);
      this.up = { x: safe.x + 5, y: bottom + 3, w: bw, h: bh };
      this.down = { x: safe.x + 10 + bw, y: bottom + 3, w: bw, h: bh };
    }
  }

  draw(hud: Rect): void {
    const { view } = this.game;
    const { g, w } = view;
    this.layout(hud);
    const { l, street } = this;
    view.cached(this.backdrop, (bg) => drawStreet(bg, view, l));
    drawTraffic(g, view, l, this.time);

    const cx = Math.round(w / 2);
    const s = street.step;
    const floor = lerp(laneFloor(l, street.from), laneFloor(l, street.lane), s);
    const hop = this.game.reducedMotion.matches ? 0 : Math.sin(s * Math.PI) * 6;
    const crowd = [...street.walkers].sort((a, b) => a.lane - b.lane || Number(a.cop) - Number(b.cop) || a.id - b.id);
    let hero = false;
    for (const k of crowd) {
      const y = laneFloor(l, k.lane);
      if (!hero && y > floor) {
        this.drawHero(g, cx, floor, hop);
        hero = true;
      }
      drawShadow(g, cx + k.x, y);
      drawWalker(g, cx + k.x, y, {
        who: k.cop ? 'cop' : k.id * 5,
        dir: k.dir,
        step: k.x / 6,
        happy: k.met && !k.cop,
        stop: k.stopped > 0,
      });
    }
    if (!hero) this.drawHero(g, cx, floor, hop);
    for (const b of this.bits) this.drawBit(g, cx, b);
    this.drawClock(g, w, l.top);
    if (this.touch) {
      this.drawButton(g, this.up, -1);
      this.drawButton(g, this.down, 1);
    }
    this.confetti.draw(g);
  }

  private drawHero(g: G, x: number, floor: number, hop: number): void {
    const { street } = this;
    const dazed = street.dazed > 0 || street.busted;
    drawShadow(g, x, floor, 10);
    // Blinks while dazed, like any hero of the time.
    if (dazed && !street.busted && Math.floor(this.time * 12) % 3 === 0) return;
    const facing = this.poseLeft > 0 ? this.side : street.facing;
    const pose: StreetPose = street.won ? 'win' : dazed ? 'caught' : facing < 0 ? 'left' : 'right';
    const mood = street.won || this.poseLeft > 0 ? 'happy' : dazed || street.late ? 'sad' : 'calm';
    const bob = offTheFloor(this.beat);
    drawPromoter(g, x, floor - hop, pose, bob, mood);
  }

  private drawBit(g: G, cx: number, b: Bit): void {
    const x = Math.round(cx + b.walker.x);
    const y = laneFloor(this.l, b.walker.lane) - STANDING - 8;
    if (b.kind === 'strike') {
      box(g, x - 5, y - 12, 10, 14, C.red, C.white);
      text(g, '!', x + 1, y - 5, C.white);
      return;
    }
    const rise = Math.round(b.age * 12);
    const c = [C.gold, C.pink, C.b, C.white][b.walker.id % 4]!;
    rect(g, x - 1, y - rise - 1, 5, 7, C.black);
    rect(g, x - 4, y - rise + 3, 6, 5, C.black);
    rect(g, x, y - rise, 1, 6, c);
    rect(g, x + 1, y - rise, 2, 2, c);
    rect(g, x - 3, y - rise + 4, 4, 3, c);
  }

  /** The strikes, the minute running down and the stack of flyers, under the meter. */
  private drawClock(g: G, w: number, top: number): void {
    const { street } = this;
    const { safe } = this.game.view;
    // A low street has no sky to hang the clock in, so it moves off the club's sign.
    const cx = this.l.wall - top < 72 ? safe.x + 77 : Math.round(w / 2);
    drawClock(g, cx, top + 3, street.secondsLeft, !street.over);
    for (let i = 0; i < RULES.strikes; i++) {
      const on = i < street.strikes;
      const x = safe.x + 4 + i * 16;
      box(g, x, top + 4, 14, 14, on ? C.red : C.black, on ? C.white : C.steel);
      for (let k = 0; k < 8; k++) {
        rect(g, x + 3 + k, top + 7 + k, 1, 1, on ? C.white : C.steel);
        rect(g, x + 10 - k, top + 7 + k, 1, 1, on ? C.white : C.steel);
        if (!on) continue;
        rect(g, x + 3 + k, top + 6 + k, 1, 1, C.white);
        rect(g, x + 10 - k, top + 6 + k, 1, 1, C.white);
      }
    }
    // What is left of the stack.
    const n = RULES.flyers - street.given;
    const fx = safe.x + safe.w - 34;
    box(g, fx - 2, top + 3, 32, 16, C.black, C.steel);
    if (n) flyer(g, fx + 2, top + 7);
    text(g, String(n), fx + 28, top + 12, C.white, { align: 'right' });
  }

  private drawButton(g: G, r: Rect, dir: 1 | -1): void {
    const on = [...this.fingers.values()].some((f) => f.button === dir);
    const [x, y] = keycap(g, r, C.gold, on, C.white);
    for (let i = 0; i < 8; i++) rect(g, x - 1 - i, y + dir * (4 - i), 2 + i * 2, 1, C.black);
  }
}
