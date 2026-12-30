import { blend, pixels } from '../art/raster';
import type { Game } from '../core/Game';
import { approach } from '../core/math';
import type { Pointer, Scene } from '../core/Scene';
import { inside, nowhere, type Rect } from '../core/View';
import { LEVELS } from '../levels';
import type { Level, LevelDefinition } from '../levels/Level';
import { inShort, resultOf } from '../levels/results';
import { Menu } from '../ui/Menu';
import { box, C, dither, heading, paint, rect, text, textWidth, wrap } from '../ui/pixels';
import { shareSet } from './share';

const SEGMENTS = 20;
const HOUSE = pixels`
  .....W.....
  ....WWW....
  ...WWWWW...
  ..WWWWWWW..
  .WWWWWWWWW.
  WWWWWWWWWWW
  ..WWWWWWW..
  ..WWWKWWW..
  ..WWWKWWW..
  ..WWWKWWW..
`;
/** Lets the crowd go wild for a moment before the win screen covers them. */
const WIN_DELAY = 2.2;
const LOSE_DELAY = 1.4;

interface Line {
  text: string;
  /** Something to go with it, at the other end of the line. The colour is for this, then. */
  value?: string;
  color?: string;
  /** Extra space above. */
  gap?: number;
}

/** Hosts any level: loading, the intro, the goal meter, pause, and the win screen. */
export class PlayScene implements Scene {
  private game!: Game;
  private level: Level | null = null;
  private failed = false;
  private left = false;
  private paused = false;
  /** True while the intro is up and the music waits for the player. */
  private waiting = false;
  private elapsed = 0;
  private sinceEnd = 0;
  private newBest = false;
  /** The career is complete, and the player stayed for more. */
  private afterParty = false;
  private overlay: Menu | null = null;
  private meter = 0;
  private homeButton = nowhere();
  private muteButton = nowhere();

  constructor(
    private def: LevelDefinition,
    private showIntro = true,
  ) {}

  enter(game: Game): void {
    this.game = game;
    this.def.load!(game, LEVELS).then(
      (level) => {
        if (this.left) level.dispose();
        else {
          this.level = level;
          if (this.showIntro && this.def.intro) this.wait();
          else if (document.hidden) this.pause();
        }
      },
      (error: unknown) => {
        console.error(error);
        this.failed = true;
        this.overlay = new Menu([{ label: 'MAIN MENU', action: () => this.exitToMenu(), primary: true }]);
      },
    );
  }

  exit(): void {
    this.left = true;
    this.level?.dispose();
    this.game.audio.hold(false);
  }

  update(dt: number): void {
    if (!this.level || this.paused || this.waiting) return;
    this.level.update(dt);
    const { won, lost, progress = 0 } = this.level;
    this.meter = approach(this.meter, progress, progress < this.meter ? 7 : 20, dt);
    if (!won && !lost) {
      this.elapsed += dt;
      return;
    }
    if (won && this.sinceEnd === 0) this.newBest = this.record(this.level);
    if (this.afterParty) return;
    this.sinceEnd += dt;
    if (this.overlay || (!this.level.over && this.sinceEnd < (won ? (this.def.encore ?? WIN_DELAY) : LOSE_DELAY))) return;
    const next = won ? LEVELS[LEVELS.indexOf(this.def) + 1] : undefined;
    const again = { label: 'AGAIN', action: () => this.restart() };
    const home = { label: 'MAIN MENU', action: () => this.exitToMenu() };
    if (won && this.def.finale) this.overlay = this.finale();
    else if (next?.load) this.overlay = new Menu([{ label: 'NEXT', action: () => this.game.go(new PlayScene(next)), primary: true }, again, home]);
    else if (won) this.overlay = new Menu([{ ...home, primary: true }, again]);
    else this.overlay = new Menu([{ ...again, primary: true }, home]);
  }

  draw(): void {
    const { view } = this.game;
    const { g, w, h, safe } = view;
    if (!this.level) {
      rect(g, 0, 0, w, h, C.black);
      const lines = wrap(this.failed ? 'This level could not load' : 'LOADING...', w - 16);
      lines.forEach((l, i) => text(g, l, w / 2, h * 0.42 + i * 12, C.white));
      this.overlay?.draw(view, w / 2, h * 0.55, w - 16);
      return;
    }
    const hud = { x: safe.x, y: safe.y, w: safe.w, h: Math.max(18, view.css(44)) };
    this.level.draw(hud);
    this.drawHud(hud);
    if (this.waiting) this.drawCard(this.def.name.toUpperCase(), this.introLines());
    else if (this.paused) this.drawCard('PAUSED', []);
    else if (this.overlay && this.level.lost) this.drawCard(this.level.lost.title, [{ text: this.level.lost.detail }]);
    else if (this.overlay) {
      this.drawCard(this.rated(this.level.rating) ?? this.def.winTitle ?? 'NICE!', this.outcome(this.level));
    }
  }

  /** The last buttons of the career: show it off, stay a little longer, or go home. */
  private finale(): Menu {
    const { save, audio } = this.game;
    audio.fx.cheer();
    const results = LEVELS.map((l) => resultOf(l, save));
    const share = { label: 'SHARE MY SET', action: () => void send().then((copied) => copied && (share.label = 'LINK COPIED!')), primary: true };
    const send = shareSet(results);
    return new Menu([
      share,
      {
        label: 'DANCE ON',
        action: () => {
          this.afterParty = true;
          this.overlay = null;
        },
      },
      { label: 'MAIN MENU', action: () => this.exitToMenu() },
    ], true);
  }

  /** Keeps the win, and says whether it is the best one yet. */
  private record({ rating }: Level): boolean {
    const { save } = this.game;
    const faster = save.win(this.def.id, this.elapsed);
    return rating === undefined ? faster : save.rate(this.def.id, rating);
  }

  private rated(rating: number | undefined): string | undefined {
    return rating === undefined ? undefined : this.def.ratings?.[rating]?.toUpperCase();
  }

  /** Every level and its best, one to a line. */
  private summary(): Line[] {
    return LEVELS.map((l, i) => {
      const result = resultOf(l, this.game.save);
      const done = !!l.finale || !!result.value;
      return { text: result.name, value: inShort(result, !!l.finale), color: done ? C.gold : C.grey, gap: i ? 0 : 2 };
    });
  }

  /** What the win screen says: how it went, and the best it ever went. */
  private outcome({ result, rating }: Level): Line[] {
    if (result) return [{ text: result }];
    const { save } = this.game;
    if (this.def.finale) return this.summary();
    const { id } = this.def;
    const news = { text: 'NEW BEST!', color: C.gold };
    if (rating === undefined) return [{ text: `TIME ${this.elapsed.toFixed(1)}` }, this.newBest ? news : { text: `BEST ${save.best(id)?.toFixed(1)}` }];
    // The rating itself is the headline.
    const best = save.rating(id);
    return this.newBest ? [news] : best === rating ? [] : [{ text: `BEST: ${this.rated(best)}` }];
  }

  pointerDown(p: Pointer): void {
    if (this.overlay) return this.overlay.pointerDown(p);
    if (inside(this.homeButton, p.x, p.y)) return this.pause();
    if (inside(this.muteButton, p.x, p.y)) return this.game.audio.toggleMute();
    this.level?.pointerDown?.(p);
  }

  pointerMove(p: Pointer): void {
    if (!this.overlay) this.level?.pointerMove?.(p);
  }

  pointerUp(p: Pointer): void {
    this.overlay?.pointerUp(p);
    this.level?.pointerUp?.(p);
  }

  keyDown(key: string, repeat: boolean): void {
    if (key === 'm' && !repeat) return this.game.audio.toggleMute();
    if ((key === 'Escape' || key === 'p') && !repeat) return this.paused ? this.resume() : this.pause();
    if (this.overlay) this.overlay.keyDown(key, repeat);
    else this.level?.keyDown?.(key, repeat);
  }

  keyUp(key: string): void {
    this.level?.keyUp?.(key);
  }

  suspend(): void {
    this.pause();
  }

  /** Holds the music until the player has read what to do. */
  private wait(): void {
    this.waiting = true;
    this.game.audio.hold(true);
    this.overlay = new Menu([
      {
        label: "LET'S GO",
        primary: true,
        action: () => {
          this.waiting = false;
          this.overlay = null;
          this.game.audio.hold(false);
        },
      },
      { label: 'MAIN MENU', action: () => this.exitToMenu() },
    ]);
  }

  private pause(): void {
    if (this.paused || this.overlay || !this.level) return;
    this.paused = true;
    this.level.release?.();
    this.game.audio.hold(true);
    this.overlay = new Menu([
      { label: 'RESUME', action: () => this.resume(), primary: true },
      { label: 'RESTART', action: () => this.restart() },
      { label: 'MAIN MENU', action: () => this.exitToMenu() },
    ]);
  }

  private resume(): void {
    this.paused = false;
    this.overlay = null;
    this.game.audio.hold(false);
  }

  private restart(): void {
    this.game.go(new PlayScene(this.def, false));
  }

  private exitToMenu(): void {
    this.game.goHome();
  }

  private drawHud(hud: Rect): void {
    const { view, audio } = this.game;
    const { g } = view;
    if (!this.def.free) {
      rect(g, 0, 0, view.w, hud.y + hud.h, '#1b1840');
      rect(g, 0, hud.y + hud.h - 2, view.w, 1, '#544f8a');
      rect(g, 0, hud.y + hud.h - 1, view.w, 1, C.black);
    }
    const b = Math.max(18, view.css(44));
    this.homeButton = { x: hud.x, y: hud.y, w: b, h: hud.h };
    this.muteButton = { x: hud.x + hud.w - b, y: hud.y, w: b, h: hud.h };
    const y = Math.round(hud.y + hud.h / 2);
    // The way home stands up like the buttons in the menus. It pauses and offers the main menu.
    const hx = Math.round(this.homeButton.x + b / 2);
    box(g, hx - 9, y - 7, 18, 17, C.black, C.black);
    box(g, hx - 9, y - 9, 18, 17, C.a, C.white);
    rect(g, hx - 7, y + 5, 14, 1, '#b0403a');
    paint(g, HOUSE, hx - 6, y - 6, { W: C.white, K: '#b0403a' });
    const mx = Math.round(this.muteButton.x + b / 2);
    // Without the bar behind it, the speaker needs a dark patch of its own.
    if (this.def.free) box(g, mx - 9, y - 9, 18, 18, C.black, C.black);
    this.drawSpeaker(mx, y, audio.muted);
    if (this.def.free) return;

    // The goal meter, like an energy bar.
    const segments = this.def.segments ?? SEGMENTS;
    const seg = Math.floor(Math.min(hud.w - b * 2 - 6, 230) / segments);
    const w = seg * segments + 3;
    const x = Math.round(hud.x + (hud.w - w) / 2);
    const barH = Math.max(6, Math.round(hud.h * 0.4));
    const top = Math.round(y - barH / 2);
    box(g, x - 2, top - 3, w + 4, barH + 6, '#544f8a', C.black);
    box(g, x - 1, top - 2, w + 2, barH + 4, '#13102e', C.white);
    for (let i = 0; i < segments; i++) {
      const on = this.meter * segments >= i + 0.5;
      const color = i < segments * 0.6 ? C.green : i < segments * 0.85 ? C.gold : C.red;
      rect(g, x + 2 + i * seg, top, seg - 1, barH, on ? color : '#2a2658');
      if (!on) continue;
      rect(g, x + 2 + i * seg, top, seg - 1, 1, C.white);
      rect(g, x + 2 + i * seg, top + barH - 2, seg - 1, 2, blend(color, '#2a1a50', 0.35));
    }
  }

  private drawSpeaker(x: number, y: number, muted: boolean): void {
    const { g } = this.game.view;
    rect(g, x - 6, y - 2, 3, 5, C.white);
    for (let i = 0; i < 3; i++) rect(g, x - 3 + i, y - 2 - i, 1, 5 + i * 2, C.white);
    if (muted) {
      for (let i = 0; i < 5; i++) {
        rect(g, x + 2 + i, y - 2 + i, 1, 1, C.red);
        rect(g, x + 2 + i, y + 2 - i, 1, 1, C.red);
      }
    } else {
      rect(g, x + 2, y - 1, 1, 3, C.white);
      rect(g, x + 4, y - 3, 1, 7, C.white);
    }
  }

  private get cardWidth(): number {
    return Math.min(this.game.view.safe.w - 8, 210);
  }

  private introLines(): Line[] {
    const steps = this.def.intro!;
    return steps.flatMap((step, i) =>
      wrap(step.toUpperCase(), this.cardWidth - 18).map((text, j) => ({
        text,
        color: i === steps.length - 1 ? C.gold : C.white,
        gap: j ? 0 : i ? 5 : 3,
      }))
    );
  }

  private drawCard(title: string, lines: Line[]): void {
    const { view } = this.game;
    const { g, w, h, safe } = view;
    const cw = this.cardWidth;
    rect(g, 0, 0, w, h, dither(g, C.black));
    const buttons = this.overlay!.height(view, cw - 16);
    const body = lines.reduce((sum, l) => sum + 12 + (l.gap ?? 0), 0);
    const ch = 17 + 12 + body + (lines.length ? 6 : 0) + buttons + 10;
    const x = Math.round(safe.x + (safe.w - cw) / 2);
    const y = Math.round(safe.y + (safe.h - ch) / 2);
    // A double border, like a dialogue box in an old role-playing game.
    box(g, x + 2, y + 4, cw, ch, '#0c0a20');
    box(g, x, y, cw, ch, C.black, C.black);
    box(g, x + 1, y + 1, cw - 2, ch - 2, '#2a2658', C.white);
    box(g, x + 3, y + 3, cw - 6, ch - 6, '#2a2658', '#6d68a4');
    // The title stands on a strip of sunset.
    ['#7c3f96', '#c04a86', '#e8694e', '#f9a04c'].forEach((c, i) => rect(g, x + 4, y + 4 + i * 5, cw - 8, 6, c));
    rect(g, x + 4, y + 24, cw - 8, 1, '#ffe48c');
    heading(g, title, x + cw / 2, y + 14, C.white);
    let ly = y + 34;
    for (const l of lines) {
      ly += l.gap ?? 0;
      if (l.value) {
        // On a very small screen a long name loses its last word.
        const room = cw - 23 - textWidth(l.value, { font: 'small' });
        text(g, wrap(l.text, room, { font: 'small' })[0]!, x + 9, ly, C.white, { font: 'small', align: 'left' });
        text(g, l.value, x + cw - 8, ly, l.color ?? C.white, { font: 'small', align: 'right' });
      } else text(g, l.text, x + cw / 2, ly, l.color ?? C.white);
      ly += 12;
    }
    this.overlay!.draw(view, x + cw / 2, y + ch - 9 - buttons, cw - 16);
  }
}
