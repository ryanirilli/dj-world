import { drawHero, drawHeroArms, playing } from '../art/people';
import { drawBooth, sunRecord, sunset } from '../art/props';
import { noise } from '../art/raster';
import { drawPalm, rock, rockTone } from '../art/sky';
import { DISCO_LOOP, NEON_SPIN_CYCLE } from '../audio/tracks';
import type { Game } from '../core/Game';
import type { Pointer, Scene } from '../core/Scene';
import { LEVELS } from '../levels';
import { LinkArea } from '../ui/LinkArea';
import { Menu } from '../ui/Menu';
import { C, rect, text, textWidth, wrap } from '../ui/pixels';
import { CareerScene } from './CareerScene';
import { DJScene } from './DJScene';
import { PlayScene } from './PlayScene';

const CREDIT = ['SLOPPED BY', 'RYAN IRILLI'] as const;
/** Where a tap on the credit goes. */
const CREDIT_LINK = 'https://www.linkedin.com/in/ryanirilli';

/** The dream: the sun going down over Ibiza as a spinning record. */
export class TitleScene implements Scene {
  private game!: Game;
  private time = 0;
  private backdrop = {};
  private link: LinkArea | null = null;
  private menu = new Menu(
    [
      { label: 'PLAY', action: () => this.play(), primary: true },
      { label: 'CAREER', action: () => this.game.go(new CareerScene()) },
      { label: 'MY DJ', action: () => this.game.go(new DJScene(() => new TitleScene())) },
    ],
    true,
  );

  enter(game: Game): void {
    this.game = game;
    this.link = new LinkArea(CREDIT_LINK, 'Slopped by Ryan Irilli, on LinkedIn');
    // Get the first records ready while the player looks at the title.
    for (const t of [NEON_SPIN_CYCLE, DISCO_LOOP]) game.audio.track(t).catch(() => undefined);
  }

  exit(): void {
    this.link?.remove();
  }

  update(dt: number): void {
    this.time += dt;
  }

  draw(): void {
    const { view } = this.game;
    const { g, w, h, safe } = view;
    const t = this.game.reducedMotion.matches ? 0 : this.time;
    const wide = w > h * 1.15;
    const hy = Math.round(h * (wide ? 0.66 : 0.6));
    const sunX = Math.round(wide ? w * 0.7 : w / 2);
    const sunR = Math.round(wide ? Math.min(h * 0.36, w * 0.24) : Math.min(w * 0.4, h * 0.2));
    view.cached(this.backdrop, (bg) => {
      sunset(bg, 0, 0, w, h, hy, { clouds: wide ? 1.1 : 0.8, seed: wide ? 21 : 4 });
    });

    g.save();
    g.beginPath();
    g.rect(0, 0, w, hy);
    g.clip();
    sunRecord(g, sunX, hy - Math.round(sunR * 0.45), sunR, t * 0.25);
    g.restore();
    if (wide) rock(g, w * 0.83, hy, w * 0.2, rockTone(0));
    const width = wide ? w * 0.44 : safe.w - 12;
    // Room for the credit, clear of a phone's home bar.
    const beach = Math.min(h, safe.y + safe.h) - 15;
    const buttons = this.menu.height(view, width);
    // The sun on the water, in strips that shuffle. On a phone they begin under the buttons.
    const clear = wide ? 0 : Math.min(hy + 6, beach - 42 - buttons) + buttons;
    for (let i = 0; hy + 2 + i * 3 < h; i++) {
      if (hy + 1 + i * 3 < clear) continue;
      const rw = Math.max(4, sunR * (0.98 - i * 0.034) * (0.6 + noise(i + Math.floor(t * 3)) * 0.42));
      const off = (noise(i + 40 + Math.floor(t * 3)) - 0.5) * sunR * 0.2;
      rect(g, sunX - rw + off, hy + 1 + i * 3, rw * 2, i > 6 ? 2 : 1, i < 4 ? '#fff0b8' : i < 10 ? '#ffd07c' : '#fb9a62');
    }
    const [p1, p2] = [wide ? w * 0.46 : 6, w - (wide ? 14 : 9)];
    if (wide) drawPalm(g, p1, beach, h * 0.42);
    drawPalm(g, p2, beach, wide ? h * 0.55 : h * 0.37, { flip: true, seed: 4 });
    // Party lights from one to the other, over the DJ's head. A phone has no room for them.
    const [y1, y2] = [beach - 74, beach - 80];
    // Tied to the trunks, which lean in as they rise.
    const tie = (up: number, tall: number) => (up / tall) ** 1.8 * tall * 0.2;
    const from = p1 + tie(74, h * 0.42);
    const span = wide && h > 220 ? p2 - tie(80, h * 0.55) - from : 0;
    for (let d = 0; d < span; d++) {
      const v = d / span;
      const y = y1 + (y2 - y1) * v + Math.sin(v * Math.PI) * 13;
      rect(g, from + d, y, 1, 1, '#1a1436');
      if (d % 11 === 6) {
        const on = (Math.floor(d / 11) + Math.floor(t * 2)) % 3;
        rect(g, from + d - 1, y + 1, 3, 4, '#1a1436');
        rect(g, from + d, y + 2, 2, 2, ['#ffe48c', '#ff9fca', '#8fe0cf'][on]!);
      }
    }
    rect(g, 0, beach, w, h - beach, '#130f2c');
    // Leaves along the front, lit at their tips.
    for (let i = 0; i < w / 5; i++) {
      const x = i * 5 + noise(i) * 5;
      const edge = Math.min(1, Math.abs(x - sunX) / 80);
      const tall = (3 + noise(i + 60) * 8) * edge + 1;
      const lean = (noise(i + 90) - 0.5) * 8;
      for (let d = 0; d < tall; d++) rect(g, x + (lean * d * d) / (tall * tall), beach - d, d > tall * 0.6 ? 1 : 2, 1, d > tall - 2 ? '#5a3a78' : '#130f2c');
    }

    const beat = t * 2;
    const heroY = beach - 32 - (beat % 1 < 0.45 ? 1 : 0);
    const pose = playing(beat);
    drawHero(g, sunX, heroY, pose, 'happy');
    drawBooth(g, sunX, beach + 2, { a: beat, b: beat * 0.92, fader: 0.5 + Math.sin(t * 0.7) * 0.5 });
    drawHeroArms(g, sunX, heroY, pose);
    // The dark ground hides the rest of the DJ.
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    rect(g, sunX - 66, beach + 2, 132, h - beach, '#130f2c');
    g.restore();

    this.drawCredit(Math.round(w / 2), beach + 8);

    const cx = Math.round(wide ? w * 0.24 + safe.x / 2 : w / 2);
    const fits = Math.floor(width / textWidth('WORLD')) * 8;
    const size = Math.max(16, Math.min(fits, Math.floor((h * (wide ? 0.17 : 0.1)) / 8) * 8));
    let y = Math.round(wide ? h * 0.2 : safe.y + size * 0.9);
    for (const word of ['DJ', 'WORLD']) {
      // A chunky stacked shadow, one step per colour.
      const d = size / 8;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) text(g, word, cx + dx * 2, y + dy * 2, '#2a1240', { size });
      for (const [n, c] of [[3, '#2a1240'], [2, '#8c2a64'], [1, '#e8475a']] as const) text(g, word, cx + n * d * 0.6, y + n * d * 0.6, c, { size });
      text(g, word, cx, y, C.white, { size });
      // The lower half of the letters takes the colour of the sky.
      g.save();
      g.beginPath();
      g.rect(0, y + size * 0.02, w, size);
      g.clip();
      text(g, word, cx, y, '#ffe48c', { size });
      g.beginPath();
      g.rect(0, y + size * 0.24, w, size);
      g.clip();
      text(g, word, cx, y, '#ffb65c', { size });
      g.restore();
      y += Math.round(size * 1.12);
    }
    y -= Math.round(size * 0.3);
    for (const line of wrap('BEDROOM TO IBIZA', width)) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]] as const) text(g, line, cx + dx, y + dy, '#2a1240');
      text(g, line, cx, y, '#ffe48c');
      y += 11;
    }
    const above = beach - 42 - buttons;
    this.menu.draw(view, cx, wide ? Math.max(y + 2, Math.min(h * 0.68, beach - 4 - buttons)) : Math.max(y, Math.min(hy + 6, above)), width);
  }

  /** Who made it, along the bottom. The name is a link. */
  private drawCredit(cx: number, y: number): void {
    const { view } = this.game;
    const { g } = view;
    const o = { font: 'small', align: 'left' } as const;
    const [by, name] = CREDIT;
    const gap = 5;
    const [a, b] = [textWidth(by, o), textWidth(name, o)];
    const x = Math.round(cx - (a + gap + b) / 2);
    text(g, by, x, y, C.grey, o);
    text(g, name, x + a + gap, y, C.gold, o);
    rect(g, x + a + gap, y + 4, b - 1, 1, C.gold);
    const tall = Math.max(16, view.css(44));
    this.link?.place(view, { x: x - 6, y: Math.min(y - tall / 2, view.h - tall), w: a + gap + b + 12, h: tall });
  }

  /** Picks up the career at the first level that is still to beat. A new player makes their DJ first. */
  private play(): void {
    const { save } = this.game;
    const ready = LEVELS.filter((l) => l.load);
    const level = () => new PlayScene(ready.find((l) => !save.beaten(l.id)) ?? ready[0]!);
    this.game.go(save.hasDJ ? level() : new DJScene(() => new TitleScene(), level, 'PLAY'));
  }

  pointerDown(p: Pointer): void {
    this.menu.pointerDown(p);
  }

  pointerUp(p: Pointer): void {
    this.menu.pointerUp(p);
  }

  keyDown(key: string, repeat: boolean): void {
    this.menu.keyDown(key, repeat);
  }
}
