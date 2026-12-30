import { Deck } from '../../audio/Deck';
import type { Track } from '../../audio/Track';
import { LOVE_HURTS } from '../../audio/tracks';
import type { Game } from '../../core/Game';
import { approach, clamp } from '../../core/math';
import type { View } from '../../core/View';
import { C, dither, type G, rect } from '../../ui/pixels';
import type { Level, LevelDefinition } from '../Level';
import { type Result, resultOf } from '../results';
import { lightAt } from './evening';
import { MARGIN } from './layers';
import { Recap } from './recap';
import { powerAt, RULES, Shuffle } from './rules';
import { SCENES } from './scenes';

/** How long a cannon burns, in seconds. */
const BURN = 0.75;
const FLASH = 0.09;
/** The sky is repainted this many times on its way from sunset to night. */
const SKY_STEPS = 60;
/** How long the camera shakes after a cut. */
const SHAKE = 0.45;

/** A picture that is only drawn again when the screen or the hour changes, and is wide enough to slide sideways. */
class Layer {
  private img: HTMLCanvasElement | null = null;
  private key = '';

  constructor(private paint: (g: G, w: number, h: number, night: number) => void) {}

  draw(view: View, night = 0): void {
    const key = `${view.version} ${night}`;
    if (!this.img || this.key !== key) {
      this.img ??= document.createElement('canvas');
      // Setting the size also wipes it.
      this.img.width = view.w + MARGIN * 2;
      this.img.height = view.h;
      const g = this.img.getContext('2d')!;
      g.translate(MARGIN, 0);
      this.paint(g, view.w, view.h, night);
      this.key = key;
    }
    view.g.drawImage(this.img, -MARGIN, 0);
  }
}

export async function loadIbiza(game: Game, career: readonly LevelDefinition[]): Promise<Level> {
  const results = career.filter((l) => !l.finale).map((l) => resultOf(l, game.save));
  return new IbizaLevel(game, await game.audio.track(LOVE_HURTS), results);
}

/**
 * Level 5, the last one. There is nothing left to prove: the whole song plays, the show follows its
 * breakdowns and drops, and a tap or a drop cuts to another camera. On the way up to the first drop, the
 * whole career comes by once more, and halfway through that drop the set is complete.
 */
class IbizaLevel implements Level {
  private music: Deck;
  private recap: Recap;
  private shuffle = new Shuffle(SCENES.length, 0);
  private scene = 0;
  private layers = SCENES.map(({ far, middle }) => ({ far: new Layer(far), middle: middle && new Layer(middle.draw) }));
  /** Which way the camera drifts. A tap or a drop turns it around. */
  private drift = 1;
  /** How hard the last cut hit: 1 for a tap, more for a drop, less for the beats after it. */
  private hit = 1;
  private beat = 0;
  private lastBeat = 0;
  private time = 0;
  private since = 9;
  /** The screen size that the figures were last made ready for. */
  private warmed = -1;
  private power = 0.3;
  private target = 0.3;
  /** Seconds since each cannon went off, and until it does again. */
  private cannons = [
    { since: 9, wait: 0.5 },
    { since: 9, wait: 1.1 },
  ];

  constructor(
    private game: Game,
    private track: Track,
    results: Result[],
  ) {
    this.recap = new Recap(results);
    const { ctx, master } = game.audio;
    this.music = new Deck(ctx, master, track, track.bpm, ctx.currentTime + 0.1, 0);
    this.music.gain.gain.value = 0.95;
  }

  get won(): boolean {
    return this.beat >= RULES.recap.end;
  }

  update(dt: number): void {
    const { audio, reducedMotion } = this.game;
    this.time += dt;
    this.since += dt;
    this.beat = Math.max(0, this.music.beatAt(audio.heardTime()));
    const target = powerAt(this.beat % this.track.beats);
    // A drop lands with a big cut, and then every beat of it is another.
    const beat = Math.floor(this.beat);
    if (target === 1 && this.target < 1) {
      audio.fx.roar(0.9);
      this.cut(1.6);
    } else if (target === 1 && beat !== this.lastBeat && (!reducedMotion.matches || beat % 4 === 0)) this.cut(0.6);
    this.lastBeat = beat;
    this.target = target;
    this.power = approach(this.power, target, target > this.power ? 12 : 2, dt);
    this.fire(dt);
  }

  /** The cannons go off on their own, at random, and much more often in a drop. */
  private fire(dt: number): void {
    for (const c of this.cannons) {
      c.since += dt;
      c.wait -= dt;
      if (c.wait > 0) continue;
      c.since = 0;
      c.wait = BURN + 0.1 + Math.random() * (2.6 - this.power * 1.9);
      if (SCENES[this.scene]!.id === 'fire') this.game.audio.fx.whoosh();
    }
  }

  private cut(hit = 1): void {
    this.scene = this.shuffle.next();
    this.since = 0;
    this.hit = hit;
    // Turning around on every beat would make the drift a wobble.
    if (hit >= 1) this.drift = -this.drift;
    // Give the new shot something to do straight away.
    if (SCENES[this.scene]!.id === 'fire') this.cannons.forEach((c, i) => (c.wait = hit < 1 ? 0 : i * 0.35));
  }

  /**
   * Draws every scene through a few beats while the first screen is still up, so that all the figures
   * are ready and the first cuts of a drop don't stutter.
   */
  private warm(calm: boolean): void {
    const { view } = this.game;
    this.warmed = view.version;
    const { g, w, h } = view;
    SCENES.forEach((scene, i) => {
      this.layers[i]!.far.draw(view, 0);
      this.layers[i]!.middle?.draw(view);
      for (let beat = 0; beat < 4; beat += 0.25)
        scene.draw({
          g,
          w,
          h,
          beat: beat * (beat % 0.5 ? 1 : 3),
          time: beat,
          power: beat % 0.5 ? 1 : 0.4,
          fire: [0.8, 0],
          calm,
          night: 0,
          depth: () => undefined,
        });
    });
  }

  draw(): void {
    const { view, reducedMotion } = this.game;
    this.drawShow();
    this.recap.draw(view, this.beat, reducedMotion.matches);
  }

  private drawShow(): void {
    const { view, reducedMotion } = this.game;
    const { g, w, h } = view;
    const calm = reducedMotion.matches;
    if (this.warmed !== view.version) this.warm(calm);
    const scene = SCENES[this.scene]!;
    const { far, middle } = this.layers[this.scene]!;
    const night = Math.round(clamp(this.time / RULES.sunset, 0, 1) * SKY_STEPS) / SKY_STEPS;
    // The camera drifts across, then slowly back again.
    const pan = calm ? 0 : this.drift * Math.sin(this.time * 0.24 - 0.9) * clamp(w * 0.07, 12, 22);
    const depth = (near: number) => g.setTransform(1, 0, 0, 1, Math.round(pan * near), 0);
    depth(0);
    far.draw(view, night);
    if (scene.middle) {
      depth(scene.middle.near);
      middle!.draw(view);
    }
    const [left, right] = this.cannons.map(({ since }) => (since > BURN ? 0 : Math.min(1, since * 14) * Math.min(1, (BURN - since) * 4)));
    scene.draw({ g, w, h, beat: this.beat, time: this.time, power: this.power, fire: [left!, right!], calm, night, depth });
    depth(0);
    g.globalCompositeOperation = 'multiply';
    rect(g, 0, 0, w, h, lightAt(night));
    g.globalCompositeOperation = 'source-over';
    if (calm) return;
    if (this.since < SHAKE) {
      // Moves the finished picture. What it uncovers at the edges is still the same scene underneath.
      const size = clamp(h * 0.022, 5, 9) * this.hit * (1 - this.since / SHAKE) ** 1.5;
      const step = Math.floor(this.since * 30);
      g.drawImage(view.canvas, Math.round(Math.cos(step * 2.5) * size), Math.round(Math.sin(step * 3.7 + 1) * size));
    }
    if (this.since < FLASH && this.hit >= 1) rect(g, 0, 0, w, h, this.since < FLASH / 3 ? C.white : dither(g, C.white));
  }

  pointerDown(): void {
    this.cut();
  }

  keyDown(key: string, repeat: boolean): void {
    if (!repeat && [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) this.cut();
  }

  dispose(): void {
    this.music.stop();
  }
}
