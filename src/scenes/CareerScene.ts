import { record } from '../art/props';
import { pixels } from '../art/raster';
import { drawPalm, drawSea, drawSky, rock, rockTone } from '../art/sky';
import type { Game } from '../core/Game';
import type { Pointer, Scene } from '../core/Scene';
import { inside, nowhere, type Rect } from '../core/View';
import { LEVELS } from '../levels';
import { resultOf } from '../levels/results';
import { coverOf, sleeve } from '../levels/sleeves';
import { box, C, clipped, disc, dither, type G, paint, rect, text, wrap } from '../ui/pixels';
import { PlayScene } from './PlayScene';

const LOCK = pixels`
  ..WWWW..
  .W....W.
  .W....W.
  GGGGGGGG
  GGGKKGGG
  GGGKKGGG
  GGGGGGGG
`;

/** The road from the bedroom to Ibiza, one record sleeve per level. */
export class CareerScene implements Scene {
  private game!: Game;
  private time = 0;
  private backdrop = {};
  private cards: Rect[] = [];
  private back = nowhere();
  private focus = 0;

  enter(game: Game): void {
    this.game = game;
  }

  update(dt: number): void {
    this.time += dt;
  }

  draw(): void {
    const { view } = this.game;
    const { g, w, h, safe } = view;
    // Night sky over the island at the end of the road.
    view.cached(this.backdrop, (bg) => this.drawSky(bg, w, h));
    const b = view.css(44);
    this.back = { x: safe.x + 3, y: safe.y + 3, w: b, h: b };
    box(g, this.back.x, this.back.y, b, b, C.wall, C.white);
    const ax = Math.round(this.back.x + b / 2);
    const ay = Math.round(this.back.y + b / 2);
    for (let i = 0; i < 5; i++) rect(g, ax - 3 + i, ay - i, 1, i * 2 + 1, C.gold);
    text(g, 'CAREER', this.back.x + b + 8, ay, C.white, { align: 'left', shadow: C.red });

    const top = this.back.y + b + 7;
    const n = LEVELS.length;
    if (view.portrait) {
      const gap = 5;
      const ch = Math.floor(Math.min(56, (safe.y + safe.h - top - 5 - gap * (n - 1)) / n));
      LEVELS.forEach((_, i) => {
        this.cards[i] = { x: safe.x + 6, y: top + i * (ch + gap), w: safe.w - 12, h: ch };
        this.drawCard(i, true);
      });
    } else {
      const gap = 5;
      const cw = Math.floor(Math.min(84, (safe.w - 12 - gap * (n - 1)) / n));
      const ch = Math.min(118, safe.y + safe.h - top - 8);
      const x = Math.round(safe.x + (safe.w - (cw * n + gap * (n - 1))) / 2);
      const y = Math.round(top + (safe.y + safe.h - top - 8 - ch) * 0.4);
      LEVELS.forEach((_, i) => {
        this.cards[i] = { x: x + i * (cw + gap), y, w: cw, h: ch };
        this.drawCard(i, false);
      });
    }
  }

  private drawSky(g: G, w: number, h: number): void {
    const hy = Math.round(h * 0.78);
    drawSky(g, 0, 0, w, hy, { night: 0.7, moon: 0.82, moonY: h * 0.12, seed: 3, clouds: 1.3 });
    rock(g, w * 0.55, hy, Math.min(w * 0.5, 170), rockTone(0.7));
    drawSea(g, 0, hy, w, h - hy, { night: 0.7, glow: 0.82, size: 14 });
    drawPalm(g, 8, h, h * 0.34);
    drawPalm(g, w - 12, h, h * 0.42, { flip: true, seed: 4 });
  }

  private drawCard(i: number, row: boolean): void {
    const { view, save, reducedMotion } = this.game;
    const { g } = view;
    const def = LEVELS[i]!;
    const r = this.cards[i]!;
    const open = !!def.load;
    const cover = coverOf(i);
    const { value, unit } = resultOf(def, save);
    const best = value && unit ? `BEST ${value}` : value;

    if (open && this.focus === i) box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, Math.floor(this.time * 2.5) % 2 ? C.gold : C.white);
    box(g, r.x + 1, r.y + 2, r.w, r.h, '#0c0a20');
    box(g, r.x, r.y, r.w, r.h, open ? '#2a2658' : C.black, C.black);
    rect(g, r.x + 1, r.y + 1, r.w - 2, 1, '#6d68a4');
    const art = row ? r.h : Math.min(r.w, Math.round(r.h * 0.62));
    const aw = row ? art : r.w;
    const ax = Math.round(r.x + aw / 2);
    const ay = Math.round(r.y + art / 2);
    // The record slides out of its sleeve, further when it is the chosen one.
    const out = this.focus === i ? 0.36 : 0.22;
    const radius = Math.round(Math.min(aw, art) * 0.44);
    clipped(g, { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 },
      () =>
        record(g, row ? r.x + aw - radius + radius * out * 2 : ax, row ? ay : r.y + art - radius + radius * out * 1.2, radius, open ? cover : C.steel,
          open && !reducedMotion.matches ? this.time * 0.5 : 0.1));
    g.drawImage(sleeve(i, aw - 2, art - 2), r.x + 1, r.y + 1);
    rect(g, r.x + 1, r.y + 1, 1, art - 2, '#fff4dc');
    rect(g, r.x + aw - 1, r.y + 1, 1, art - 2, C.black);
    if (!row) rect(g, r.x + 1, r.y + art - 1, aw - 2, 1, C.black);
    if (!open) rect(g, r.x + 1, r.y + 1, aw - 2, art - 2, dither(g, C.night));
    if (!open) {
      disc(g, ax, ay, 8, C.black);
      paint(g, LOCK, ax - 4, ay - 4, { W: C.white, G: C.gold, K: C.black });
    }

    const peek = row ? Math.round(art * 0.3) : 0;
    const max = row ? r.w - art - peek - 8 : r.w - 6;
    const name = wrap(def.name.toUpperCase(), max);
    const lines = name.map((s) => ({ s, color: open ? C.white : C.grey, font: 'big' as const }));
    // The best time or rating appears once there is one. Locked levels just show the lock.
    const extra = best ? [{ s: best, color: C.gold, font: 'small' as const }] : [];
    const all = [...lines, ...extra];
    const mid = row ? r.y + r.h / 2 : r.y + art + (r.h - art) * 0.62;
    all.forEach((l, k) => {
      const y = mid + (k - (all.length - 1) / 2) * 11;
      text(g, l.s, row ? r.x + art + peek + 4 : ax, y, l.color, { font: l.font, align: row ? 'left' : 'center', shadow: '#0c0a20' });
    });
  }

  pointerUp(p: Pointer): void {
    if (inside(this.back, p.x, p.y, 2)) return this.game.goHome();
    const i = this.cards.findIndex((r) => inside(r, p.x, p.y));
    if (i >= 0) this.open(i);
  }

  keyDown(key: string, repeat: boolean): void {
    if (key === 'Escape') this.game.goHome();
    else if ((key === 'Enter' || key === ' ') && !repeat) this.open(this.focus);
    else if (key === 'ArrowRight' || key === 'ArrowDown') this.move(1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') this.move(-1);
  }

  private move(dir: number): void {
    const open = LEVELS.map((l, i) => (l.load ? i : -1)).filter((i) => i >= 0);
    this.focus = open[(open.indexOf(this.focus) + dir + open.length) % open.length]!;
  }

  private open(i: number): void {
    const def = LEVELS[i]!;
    if (def.load) this.game.go(new PlayScene(def));
  }
}
