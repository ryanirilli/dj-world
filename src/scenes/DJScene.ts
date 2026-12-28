import { closeBooth } from '../art/booth';
import { once } from '../art/cache';
import { keycap } from '../art/gear';
import { COLOURS, DYES, INK, IRISES, lipOf, SKINS, TINTS, type Tone } from '../art/palette';
import { drawDJ, drawWear } from '../art/people';
import { blend, curve, type P, pixels, pts, stroke } from '../art/raster';
import { nameOver, rayScreen, tiles } from '../art/screens';
import { drawSea, drawSky } from '../art/sky';
import { cleanName, CREW, type DJ, dj, lookKey, NAME_LENGTH, type Part, PARTS, setDJ, shuffle, toggle, WEARS } from '../core/dj';
import type { Game } from '../core/Game';
import { clamp, noise } from '../core/math';
import type { Pointer, Scene } from '../core/Scene';
import { inside, nowhere, type Rect } from '../core/View';
import { box, C, clipped, disc, type G, paint, rect, sprite, text } from '../ui/pixels';
import { TextEntry } from '../ui/TextEntry';

/** What a tile shows of the DJ: how many units wide and high, and where its middle is, measured from the shoulders. */
interface Shot {
  w: number;
  h: number;
  y: number;
}
const HEAD: Shot = { w: 30, h: 35, y: -11 };
const HAIR: Shot = { w: 30, h: 42, y: -14 };
const EYES: Shot = { w: 23, h: 12, y: -11.6 };
const LIPS: Shot = { w: 19, h: 13, y: -1.4 };
const JAW: Shot = { w: 28, h: 25, y: -2 };
const CLOTHES: Shot = { w: 52, h: 42, y: 25 };
const BODY: Shot = { w: 66, h: 72, y: 8 };
/** What the tiles show each part on: nobody in particular. */
const BLANK: DJ = { ...CREW[0]!, face: 'oval', hair: 'bald', dye: 'black', beard: 'none', build: 'slim', wears: [], name: '' };

/** One tab of the editor: up to two parts to pick from in tiles, and one kind of colour. */
interface Tab {
  id: 'crew' | 'face' | 'hair' | 'eyes' | 'mouth' | 'beard' | 'outfit' | 'extras';
  cols: number;
  tiles: readonly { part: Part; shot: Shot }[];
  dye?: Part;
  shades?: (d: DJ) => Record<string, Tone | string>;
}
const TABS: readonly Tab[] = [
  { id: 'crew', cols: 4, tiles: [] },
  { id: 'face', cols: 4, tiles: [{ part: 'face', shot: HEAD }], dye: 'skin', shades: () => SKINS },
  { id: 'hair', cols: 7, tiles: [{ part: 'hair', shot: HAIR }], dye: 'dye', shades: () => DYES },
  { id: 'eyes', cols: 5, tiles: [{ part: 'eyes', shot: EYES }], dye: 'iris', shades: () => IRISES },
  {
    id: 'mouth',
    cols: 5,
    tiles: [{ part: 'mouth', shot: LIPS }],
    dye: 'lips',
    shades: (d) => Object.fromEntries(PARTS.lips.map((l) => [l, lipOf(l, SKINS[d.skin])])),
  },
  { id: 'beard', cols: 4, tiles: [{ part: 'beard', shot: JAW }], dye: 'dye', shades: () => DYES },
  { id: 'outfit', cols: 5, tiles: [{ part: 'cloth', shot: CLOTHES }, { part: 'build', shot: BODY }], dye: 'colour', shades: () => COLOURS },
  { id: 'extras', cols: 7, tiles: [], dye: 'tint', shades: () => TINTS },
];
/** Behind the tiles, something every jacket and head of hair stands out from. */
const PAPERS = ['#7a6ae0', '#35b8a8', '#f0609a', '#4a86d8'];
type Spot = { row: number; col: number };
const NAME = 0;
const TAB = 1;
const UPPER = 2;
const LOWER = 3;
const DYE = 4;
const GO = 5;
/** How long the DJ hops after a change, in seconds. */
const HOP = 0.4;

/** Where the player makes the DJ their own: every part of the face, the hair, the clothes, and the name. */
export class DJScene implements Scene {
  private game!: Game;
  private time = 0;
  private hop = HOP;
  private backdrop = {};
  private entry = new TextEntry();
  private typedAt = -1;
  private gone = false;
  private stage = nowhere();
  private back = nowhere();
  /** Everything to press, row by row. */
  private rows: Rect[][] = [[], [], [], [], [], []];
  private tab = 0;
  private pressed: Spot | null = null;
  private focus: Spot = { row: TAB, col: 0 };
  /** The frame round the chosen button only shows for players on a keyboard. */
  private keys = false;

  /** `home` is where the back button goes. `next` comes after the DJ is ready, with `go` on the button to it. */
  constructor(
    private home: () => Scene,
    private next: () => Scene = home,
    private go = 'DONE',
  ) {}

  enter(game: Game): void {
    this.game = game;
  }

  exit(): void {
    this.gone = true;
    this.entry.close();
  }

  update(dt: number): void {
    this.time += dt;
    this.hop += dt;
  }

  // ---- Changes ----

  private change(next: DJ): void {
    setDJ(next);
    this.game.save.keepDJ(next);
    this.hop = 0;
  }

  private write(): void {
    this.entry.open({
      value: dj.name,
      label: 'DJ name',
      max: NAME_LENGTH,
      capitals: true,
      done: (typed) => {
        this.typedAt = this.time;
        const name = cleanName(typed);
        if (name !== dj.name) this.change({ ...dj, name });
      },
    });
  }

  /** What the tiles of this tab turn the DJ into, one after the other. */
  private options(): { next: DJ; on: boolean; shot: Shot; look: DJ; only?: Part }[] {
    const { id, tiles, dye } = TABS[this.tab]!;
    if (id === 'crew')
      return CREW.map((c) => ({
        next: { ...c, name: dj.name },
        on: lookKey({ ...c, name: '' }) === lookKey(dj),
        shot: { w: 38, h: 40, y: -9 },
        look: { ...c, name: '' },
      }));
    if (id === 'extras') return WEARS.map((w) => ({ next: toggle(dj, w), on: dj.wears.includes(w), shot: HEAD, look: BLANK }));
    return tiles.flatMap(({ part, shot }) => PARTS[part].map((o) => ({
      next: { ...dj, [part]: o } as DJ,
      on: dj[part] === o,
      shot: o === 'afro' ? { ...shot, w: 47 } : shot,
      // Nothing but this part, in the colour picked for it.
      look: { ...BLANK, ...(dye && { [dye]: dj[dye] }), [part]: o } as DJ,
      only: part,
    })));
  }

  private press({ row, col }: Spot): void {
    const { audio } = this.game;
    if (row === TAB) {
      if (col !== this.tab) audio.fx.tick(false);
      this.tab = col;
    } else if (row === UPPER || row === LOWER) {
      const i = col + (row === LOWER ? this.rows[UPPER]!.length : 0);
      const option = this.options()[i];
      if (option && option.on && TABS[this.tab]!.id !== 'extras') return;
      audio.fx.tick(!option?.on);
      // After the ready-made DJs comes the dice.
      this.change(option?.next ?? shuffle(dj));
    } else if (row === DYE) {
      const part = TABS[this.tab]!.dye!;
      const next = PARTS[part][col]!;
      if (dj[part] === next) return;
      audio.fx.tick(true);
      this.change({ ...dj, [part]: next });
    } else if (row === GO) {
      this.game.save.keepDJ(dj);
      this.game.go(this.next());
    }
  }

  // ---- Input ----

  private at(p: Pointer, pad: number): Spot | null {
    for (const [row, all] of this.rows.entries()) {
      const col = all.findIndex((r) => inside(r, p.x, p.y, pad));
      if (col >= 0) return { row, col };
    }
    return null;
  }

  pointerDown(p: Pointer): void {
    this.entry.finish();
    this.keys = false;
    this.pressed = this.at(p, 1);
    if (this.pressed) this.focus = this.pressed;
  }

  pointerUp(p: Pointer): void {
    const { pressed } = this;
    this.pressed = null;
    if (!pressed) {
      if (inside(this.back, p.x, p.y, 2)) this.game.go(this.home());
      return;
    }
    const spot = this.rows[pressed.row]![pressed.col];
    if (!spot || !inside(spot, p.x, p.y, 5)) return;
    if (pressed.row !== NAME) return this.press(pressed);
    // Touching the name is also how to finish typing it.
    if (this.time - this.typedAt < 0.5) return;
    // The click that follows would take the keyboard away again, so wait for it.
    window.addEventListener('click', () => !this.gone && this.write(), { once: true });
  }

  keyDown(key: string, repeat: boolean): void {
    if (key === 'Escape') return this.game.go(this.home());
    this.keys = true;
    const { row, col } = this.focus;
    if (key === 'Enter' || key === ' ') {
      if (repeat || this.time - this.typedAt < 0.2) return;
      // The key that opens the field must not end up in it.
      if (row === NAME) setTimeout(() => !this.gone && this.write());
      else this.press(this.focus);
      return;
    }
    const side = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
    const down = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (!side && !down) return;
    // Rows with nothing in them are passed over, as not every tab has colours.
    const filled = this.rows.flatMap((all, i) => (i === row || all.length ? [i] : []));
    const to = filled[(filled.indexOf(row) + down + filled.length) % filled.length]!;
    const n = this.rows[to]!.length;
    if (!n) return;
    this.focus = { row: to, col: side ? (col + side + n) % n : Math.min(col, n - 1) };
  }

  // ---- Picture ----

  private layout(): void {
    const { view } = this.game;
    const { safe } = view;
    const b = view.css(44);
    this.back = { x: safe.x + 3, y: safe.y + 3, w: b, h: b };
    const go = Math.max(view.css(76), 40);
    const [left, right] = [safe.x + 5, safe.x + safe.w - 5];
    const top = this.back.y + b + 4;
    const foot = safe.y + safe.h - 4;
    const tall = foot - top;
    const button = Math.max(17, view.css(40));
    const gap = tall < 200 ? 3 : 4;
    // The stage takes what the buttons leave.
    const across = Math.min(right - left, 260);
    const width = view.portrait ? across : Math.min(Math.round((right - left) * 0.56), 260);
    const room = view.portrait ? across : Math.min(right - left - width - 7, 210);
    // Name, tabs, colours, and two rows of tiles.
    const fixed = button * 3 + gap * 4;
    const tile = Math.round(view.portrait ? clamp((tall * 0.62 - fixed) / 2, view.css(44), 46) : clamp((tall - fixed) / 2, 18, 46));
    const height = fixed + tile * 2;
    const x0 = Math.round(view.portrait ? safe.x + (safe.w - across) / 2 : safe.x + (safe.w - room - width - 7) / 2);
    const x = view.portrait ? x0 : x0 + room + 7;
    this.stage = { x: x0, y: top, w: Math.round(room), h: view.portrait ? Math.min(tall - height - gap - 1, 230) : Math.min(tall, 210) };
    const span = view.portrait ? this.stage.h + gap + 1 + height : this.stage.h;
    const drop = Math.max(0, Math.floor((tall - span) / 2));
    this.stage.y += drop;
    let y = view.portrait ? this.stage.y + this.stage.h + gap + 1 : Math.round(this.stage.y + (this.stage.h - height) / 2);
    /** A row of `n` in places for `of`. The last one can take what is left. */
    const line = (n: number, h: number, of = n, wide = false): Rect[] => {
      const w = (width - (of - 1) * 2) / of;
      const all = Array.from({ length: n }, (_, i) => {
        const from = Math.round(x + i * (w + 2));
        return { x: from, y, w: (wide && i === n - 1 ? x + width : Math.round(x + i * (w + 2) + w)) - from, h };
      });
      y += h + gap;
      return all;
    };
    const tab = TABS[this.tab]!;
    const n = this.options().length;
    const name = line(1, button);
    const tabs = line(TABS.length, button);
    const bare = !tab.dye;
    const h = bare ? tile + Math.floor((button + gap) / 2) : tile;
    const upper = line(tab.cols, h);
    const lower = line(n - tab.cols + (bare ? 1 : 0), h, tab.cols, bare);
    this.rows = [name, tabs, upper, lower, tab.dye ? line(PARTS[tab.dye].length, button) : [], [{ x: safe.x + safe.w - 3 - go, y: safe.y + 3, w: go, h: b }]];
  }

  draw(): void {
    const { view, reducedMotion } = this.game;
    const { g, w, h } = view;
    this.layout();
    view.cached(this.backdrop, (bg) => {
      const hy = Math.round(h * 0.8);
      drawSky(bg, 0, 0, w, hy, { night: 0.7, moon: 0.86, moonY: h * 0.1, seed: 9, clouds: 1.1 });
      drawSea(bg, 0, hy, w, h - hy, { night: 0.7, glow: 0.86, size: 14 });
    });
    const { x, y, w: b } = this.back;
    box(g, x, y, b, b, C.wall, C.white);
    const [ax, ay] = [Math.round(x + b / 2), Math.round(y + b / 2)];
    for (let i = 0; i < 5; i++) rect(g, ax - 3 + i, ay - i, 1, i * 2 + 1, C.gold);
    text(g, 'YOUR DJ', x + b + 8, ay, C.white, { align: 'left', shadow: C.red });

    const beat = reducedMotion.matches ? 0 : this.time * 2.1;
    this.drawStage(g, beat);
    this.drawName(g, this.rows[NAME]![0]!);
    this.rows[TAB]!.forEach((r, i) => {
      const on = i === this.tab;
      const [mx, my] = keycap(g, r, on ? '#e0409a' : '#39347c', this.is(this.pressed, TAB, i), on ? C.gold : C.black);
      clipped(g, { x: r.x + 1, y: r.y - 2, w: r.w - 2, h: r.h + 4 }, () => tabIcon(g, TABS[i]!.id, mx, my, on));
    });
    const options = this.options();
    const tiles = [...this.rows[UPPER]!, ...this.rows[LOWER]!];
    tiles.forEach((r, i) => {
      const o = options[i];
      const down = i < this.rows[UPPER]!.length ? this.is(this.pressed, UPPER, i) : this.is(this.pressed, LOWER, i - this.rows[UPPER]!.length);
      if (TABS[this.tab]!.id === 'extras') {
        const [mx, my] = keycap(g, r, o!.on ? '#e0409a' : '#39347c', down, o!.on ? C.gold : C.black);
        const size = Math.min(r.w - 6, r.h + 2, 30);
        const img = once(`wear/${WEARS[i]}/${dj.tint}/${size}`,
          () => sprite(size + 10, size + 14, (s) => drawWear(s, (size + 10) / 2, (size + 14) / 2, size, WEARS[i]!, TINTS[dj.tint]), null));
        g.drawImage(img, Math.round(mx - img.width / 2), Math.round(my - img.height / 2));
      } else if (o) this.drawTile(g, r, o.look, o.only, o.shot, o.on, down);
      else {
        const [mx, my] = keycap(g, r, '#ff8a3c', down, C.white);
        dice(g, mx - 8, my - 1, 5);
        dice(g, mx + 8, my + 1, 3);
      }
    });
    const { dye, shades } = TABS[this.tab]!;
    if (dye) this.rows[DYE]!.forEach((r, i) => this.drawDye(g, r, Object.values(shades!(dj))[i]!, dj[dye] === PARTS[dye][i], this.is(this.pressed, DYE, i)));
    const go = this.rows[GO]![0]!;
    const [gx, gy] = keycap(g, go, C.a, this.is(this.pressed, GO, 0), C.white);
    text(g, this.go, gx, gy, C.white, { shadow: C.black });
    if (this.keys) {
      const row = this.rows[this.focus.row]!;
      const f = row[Math.min(this.focus.col, row.length - 1)] ?? this.rows[TAB]![this.tab]!;
      const c = Math.floor(this.time * 2.5) % 2 ? C.gold : C.white;
      for (const [fx, fy, fw, fh] of [[-2, -2, f.w + 4, 1], [-2, f.h + 2, f.w + 4, 1], [-2, -2, 1, f.h + 4], [f.w + 1, -2, 1, f.h + 4]] as const)
        rect(g, f.x + fx, f.y + fy, fw, fh, c);
    }
  }

  private is(s: Spot | null, row: number, col: number): boolean {
    return s?.row === row && s.col === col;
  }

  /** The DJ at the decks in front of a video wall with their name on it. */
  private drawStage(g: G, beat: number): void {
    const r = this.stage;
    box(g, r.x - 1, r.y + 1, r.w + 3, r.h + 2, '#0c0a20');
    box(g, r.x, r.y, r.w, r.h, '#544f8a', INK);
    rect(g, r.x + 2, r.y + 1, r.w - 4, 1, '#c9c2ec');
    const p = { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 };
    clipped(g, p, () => {
      // Without a name there is more room for the DJ.
      const u = Math.min(p.h / (dj.name ? 126 : 104), p.w / 92);
      const cx = Math.round(p.x + p.w / 2);
      const foot = p.y + p.h;
      const desk = Math.round(foot - 17 * u);
      const room = desk - 77 * u - p.y;
      rayScreen(g, p, beat, 0.7, room);
      tiles(g, p);
      nameOver(g, p, dj.name, beat, room);
      rect(g, p.x, desk + 6 * u, p.w, foot, '#2c2658');
      rect(g, p.x, desk + 6 * u, p.w, 1, '#8d88b8');
      const f = beat - Math.floor(beat);
      const pulse = beat ? (1 - f) ** 2 : 0;
      const t = this.hop / HOP;
      const jump = t < 1 && beat ? Math.sin(t * Math.PI) * 7 * u : 0;
      const right = Math.floor(beat / 8) % 2 > 0;
      drawDJ(g, cx, desk - Math.round(41 * u) + Math.round(pulse * 2.4 * u - jump), u, {
        raised: right ? 'right' : 'left',
        pump: Math.round(pulse * 2),
        open: Math.round(pulse),
        reach: 38,
      });
      closeBooth(g, cx, desk, foot, u, beat, right ? -1 : 1);
      // Every change is met with a burst of sparks.
      if (t < 1 && beat) {
        for (let i = 0; i < 18; i++) {
          const a = noise(i) * Math.PI * 2;
          const d = (24 + noise(i + 30) * 34) * u * (0.55 + t * 0.6);
          const size = t < 0.5 ? 3 : 2;
          rect(g, cx + Math.cos(a) * d, desk - 48 * u + Math.sin(a) * d * 0.8, size, size, [C.gold, C.pink, C.b, C.white][i % 4]!);
        }
      }
    });
  }

  private drawName(g: G, r: Rect): void {
    const [, my] = keycap(g, r, '#1c1a40', this.is(this.pressed, NAME, 0), C.pink);
    text(g, dj.name || 'DJ NAME', r.x + 10, my, dj.name ? C.gold : C.grey, { align: 'left' });
    if (!dj.name && Math.floor(this.time * 2) % 2) rect(g, r.x + 7, my - 5, 1, 9, C.gold);
    pencil(g, r.x + r.w - 16, my);
  }

  /** One option: a ready-made DJ, or a single part on a blank figure. */
  private drawTile(g: G, r: Rect, look: DJ, only: Part | undefined, shot: Shot, chosen: boolean, down: boolean): void {
    const y = r.y + (down ? 1 : 0);
    if (chosen) box(g, r.x - 1, y - 1, r.w + 2, r.h + 2, C.gold, INK);
    const paper = PAPERS[this.tab % PAPERS.length]!;
    const img = once(`tile/${only}/${lookKey(look)}/${r.w}/${r.h}/${shot.y}/${chosen}`, () =>
      sprite(r.w, r.h, (s) => {
        box(s, 0, 0, r.w, r.h, chosen ? blend(paper, '#ffffff', 0.3) : blend(paper, '#2a2658', 0.45), chosen ? C.gold : INK);
        clipped(s, { x: 1, y: 1, w: r.w - 2, h: r.h - 2 }, () => {
          const u = Math.min(r.w / shot.w, r.h / shot.h);
          drawDJ(s, Math.round(r.w / 2), Math.round(r.h / 2 - shot.y * u), u, { raised: 'none', pump: 0, open: 0, reach: 38 }, look, only);
        });
      }, null));
    if (!chosen) box(g, r.x, y + 1, r.w, r.h, '#0c0a20');
    g.drawImage(img, r.x, y);
  }

  private drawDye(g: G, r: Rect, t: Tone | string, chosen: boolean, down: boolean): void {
    const [light, base, dark] = typeof t === 'string' ? [blend(t, '#ffffff', 0.5), t, blend(t, INK, 0.35)] : t;
    const h = Math.min(r.h, 26);
    const y = r.y + Math.floor((r.h - h) / 2) + (down ? 1 : 0);
    if (chosen) box(g, r.x - 1, y - 1, r.w + 2, h + 2, C.gold, INK);
    box(g, r.x, y, r.w, h, base, INK);
    rect(g, r.x + 1, y + h - 5, r.w - 2, 4, dark);
    rect(g, r.x + 2, y + 2, r.w - 4, 1, light);
    rect(g, r.x + 2, y + 2, 1, 4, light);
    if (chosen) {
      for (const [dx, dy] of pts`-3,0 -2,1 -1,2 0,1 1,0 2,-1 3,-2`) {
        rect(g, r.x + (r.w >> 1) + dx - 1, y + (h >> 1) + dy - 2, 3, 4, INK);
      }
    }
    if (chosen) { for (const [dx, dy] of pts`-3,0 -2,1 -1,2 0,1 1,0 2,-1 3,-2`) rect(g, r.x + (r.w >> 1) + dx, y + (h >> 1) + dy - 1, 1, 2, '#ffffff'); }
  }
}

function dice(g: G, x: number, y: number, n: 3 | 5): void {
  box(g, x - 6, y - 6, 13, 13, '#fff8ec', INK);
  rect(g, x - 5, y + 4, 11, 2, '#d8cbe0');
  const dots = pts`0,0 -3,-3 3,3 3,-3 -3,3`;
  for (const [dx, dy] of dots.slice(0, n)) rect(g, x + dx - 0.5, y + dy - 0.5, 2, 2, '#e0304a');
}

/** What a tab is about, as a picture. (x, y) is the middle. */
function tabIcon(g: G, id: Tab['id'], x: number, y: number, on: boolean): void {
  const skin = '#ffcfae';
  if (id === 'crew') {
    for (const [dx, dy, c] of [[-5, -1, '#4fd8b0'], [5, -1, '#ffc53d'], [0, 1, '#ff77a8']] as const) {
      box(g, x + dx - 4, y + dy + 3, 9, 6, c, INK);
      disc(g, x + dx, y + dy - 1, 4, INK);
      disc(g, x + dx, y + dy - 1, 3, skin);
    }
  } else if (id === 'face') {
    disc(g, x, y, 8, INK);
    disc(g, x, y, 7, skin);
    for (const s of [-3, 2]) rect(g, x + s, y - 3, 2, 3, INK);
    rect(g, x - 3, y + 3, 7, 1, INK);
    for (const s of [-4, 4]) rect(g, x + s, y + 2, 1, 1, INK);
  } else if (id === 'hair') {
    // A comb.
    box(g, x - 9, y - 5, 18, 5, '#4fd8f0', INK);
    rect(g, x - 8, y - 4, 16, 1, '#d0fbf6');
    for (let i = 0; i < 6; i++) {
      rect(g, x - 9 + i * 3, y - 1, 3, 8, INK);
      rect(g, x - 8 + i * 3, y - 1, 1, 7, '#4fd8f0');
    }
    rect(g, x - 9, y + 6, 18, 1, INK);
  } else if (id === 'eyes') {
    const lid: P[] = [[x - 9, y], [x - 4, y - 5], [x + 4, y - 5], [x + 9, y], [x + 4, y + 5], [x - 4, y + 5], [x - 9, y]];
    for (let d = 0; d < 5; d++) rect(g, x - 8 + d, y - 1 - d, 16 - d * 2, 2 + d * 2, '#ffffff');
    stroke(g, curve(lid, false, 6), 1.6, INK);
    disc(g, x, y, 4, '#3fa8ea');
    disc(g, x, y, 2, INK);
    rect(g, x - 2, y - 2, 1, 1, '#ffffff');
  } else if (id === 'mouth') {
    const lips = pixels`
      ...KKK..KKK...
      ..KRRRKKRRRK..
      .KRPRRRRRRRRK.
      KRRRRRRRRRRRRK
      KKKKKKKKKKKKKK
      KRRRRRRRRRRRrK
      .KRRPPPPRRRrK.
      ..KRRRRRRrrK..
      ...KKKKKKKK...
    `;
    paint(g, lips, x - 7, y - 4, { K: INK, R: '#ff3a5c', r: '#b8204a', P: '#ffb0b4' });
  } else if (id === 'beard') {
    const tache = pixels`
      ....KKKK..KKKK....
      KK.KHHHHKKHHHHK.KK
      KHKHHLHHHHHLHHHKHK
      KHHHHHHHHHHHHHHHHK
      .KHHHHHKKHHHHHHHK.
      ..KKKKK..KKKKKKK..
    `;
    paint(g, tache, x - 9, y - 4, { K: INK, H: '#c4703c', L: '#f0a86a' });
  } else if (id === 'outfit') {
    const shirt = pixels`
      ..KKKK...KKKK..
      .KBBBWKKKWBBBK.
      KBBBBWWWWWBBBBK
      KBBKBBWWWBBKBbK
      KBBKBBBWBBBKBbK
      KBBKBBBWBBBKBbK
      .KKKBBBWBBBKKK.
      ...KBBBWBBbK...
      ...KBBBWBBbK...
      ...KBBBWBBbK...
      ...KKKKKKKKK...
    `;
    paint(g, shirt, x - 7, y - 5, { K: INK, B: '#ff5a6e', b: '#a82850', W: '#fff4e0' });
  } else {
    // Shades with a glint.
    rect(g, x - 9, y - 4, 19, 2, INK);
    for (const s of [-1, 1]) {
      disc(g, x + s * 5, y, 5, INK);
      disc(g, x + s * 5, y, 4, on ? '#ffc53d' : '#ff8a3c');
      rect(g, x + s * 5 - 3, y - 2, 4, 2, '#fff4c0');
    }
  }
}

function pencil(g: G, x: number, y: number): void {
  for (let i = 0; i < 9; i++) rect(g, x + i - 1, y + 3 - i, 4, 4, INK);
  for (let i = 0; i < 8; i++) rect(g, x + i, y + 4 - i, 2, 2, i < 2 ? '#ffe0b8' : i > 6 ? '#ff77a8' : C.gold);
  rect(g, x, y + 5, 1, 1, '#8c2a64');
}
