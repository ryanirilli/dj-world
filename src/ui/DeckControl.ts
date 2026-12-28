import { housing, keycap } from '../art/gear';
import { blend } from '../art/raster';
import { approach } from '../core/math';
import type { Pointer } from '../core/Scene';
import { inside, type Rect, type View } from '../core/View';
import { box, C, rect, text } from './pixels';

export type DeckId = 'a' | 'b';
export type Mode = 'bpm' | 'align';

type Part = 'a' | 'b' | 'bpm' | 'align' | 'minus' | 'plus';

const REPEAT_DELAY = 0.35;
const REPEAT_EVERY = 0.13;
const COLOR = { a: C.a, b: C.b };

/**
 * The controller: one switch picks the deck, one picks what the two big buttons change. Buttons
 * repeat while held.
 */
export class DeckControl {
  deck: DeckId = 'b';
  mode: Mode = 'bpm';
  private parts = {} as Record<Part, Rect>;
  private held: { part: 'minus' | 'plus'; pointer: number | string; wait: number } | null = null;
  /** Slides the switches across rather than snapping them. */
  private deckSlide = 1;
  private modeSlide = 0;

  constructor(private press: (deck: DeckId, mode: Mode, dir: 1 | -1) => void) {}

  pointerDown(p: Pointer): boolean {
    const part = (Object.keys(this.parts) as Part[]).find((k) => inside(this.parts[k], p.x, p.y, 1));
    if (!part) return false;
    if (part === 'a' || part === 'b') this.select(part);
    else if (part === 'bpm' || part === 'align') this.setMode(part);
    else this.hold(part, p.id);
    return true;
  }

  pointerUp(p: Pointer): void {
    this.letGo(p.id);
  }

  keyDown(key: string): void {
    if (key === 'ArrowUp') this.select('a');
    else if (key === 'ArrowDown') this.select('b');
    else if (key === ' ') this.setMode(this.mode === 'bpm' ? 'align' : 'bpm');
    else if (key === 'ArrowLeft') this.hold('minus', key);
    else if (key === 'ArrowRight') this.hold('plus', key);
  }

  keyUp(key: string): void {
    this.letGo(key);
  }

  select(deck: DeckId): void {
    if (deck !== this.deck) this.held = null;
    this.deck = deck;
  }

  release(): void {
    this.held = null;
  }

  update(dt: number): void {
    this.deckSlide = approach(this.deckSlide, this.deck === 'b' ? 1 : 0, 18, dt);
    this.modeSlide = approach(this.modeSlide, this.mode === 'align' ? 1 : 0, 18, dt);
    if (!this.held) return;
    this.held.wait -= dt;
    if (this.held.wait <= 0) {
      this.held.wait = REPEAT_EVERY;
      this.fire(this.held.part);
    }
  }

  private setMode(mode: Mode): void {
    if (mode !== this.mode) this.held = null;
    this.mode = mode;
  }

  private hold(part: 'minus' | 'plus', pointer: number | string): void {
    this.held = { part, pointer, wait: REPEAT_DELAY };
    this.fire(part);
  }

  private letGo(pointer: number | string): void {
    if (this.held?.pointer === pointer) this.held = null;
  }

  private fire(part: 'minus' | 'plus'): void {
    this.press(this.deck, this.mode, part === 'plus' ? 1 : -1);
  }

  /** `phase` is how many beats the chosen deck is ahead of the other. */
  draw(view: View, r: Rect, o: { bpm: number; phase: number; good: boolean }): void {
    const { g } = view;
    const color = COLOR[this.deck];
    const pad = 4;
    const switchH = Math.max(view.css(38), Math.round(r.h * 0.34));
    const half = Math.floor((r.w - pad * 3) / 2);
    const y2 = r.y + pad * 2 + switchH;
    const bh = r.y + r.h - pad - y2;
    const bw = Math.round(Math.min(64, (r.w - pad * 2) * 0.31));
    const seg = (x: number, i: number): Rect => ({ x: x + Math.round((i * half) / 2), y: r.y + pad, w: Math.floor(half / 2), h: switchH });
    const right = r.x + pad * 2 + half;
    this.parts = {
      a: seg(r.x + pad, 0),
      b: seg(r.x + pad, 1),
      bpm: seg(right, 0),
      align: seg(right, 1),
      minus: { x: r.x + pad, y: y2, w: bw, h: bh },
      plus: { x: r.x + r.w - pad - bw, y: y2, w: bw, h: bh },
    };

    // The housing wears the colour of the deck it controls.
    housing(g, r, color);

    this.drawSwitch(g, r.x + pad, half, switchH, this.deckSlide, color);
    text(g, 'A', ...middle(this.parts.a), this.deck === 'a' ? C.black : C.a);
    text(g, 'B', ...middle(this.parts.b), this.deck === 'b' ? C.black : C.b);
    this.drawSwitch(g, right, half, switchH, this.modeSlide, C.white);
    text(g, 'BPM', ...middle(this.parts.bpm), this.mode === 'bpm' ? C.black : C.grey, { font: 'small' });
    text(g, 'ALIGN', ...middle(this.parts.align), this.mode === 'align' ? C.black : C.grey, { font: 'small' });

    for (const part of ['minus', 'plus'] as const) this.drawButton(g, part);

    const x = r.x + pad * 2 + bw;
    const screen = { x, y: y2, w: r.w - (pad * 2 + bw) * 2, h: bh };
    box(g, screen.x, screen.y, screen.w, screen.h, C.black, C.steel);
    if (this.mode === 'bpm') {
      const size = screen.w > 54 && screen.h > 20 ? 16 : 8;
      text(g, String(o.bpm), screen.x + screen.w / 2 + 1, screen.y + screen.h / 2, o.good ? C.gold : color, { size });
    } else {
      this.drawGap(g, screen, o.phase, o.good);
    }
  }

  /**
   * One beat of each deck, A above B like the waveforms. The other deck stays in the middle and the
   * chosen one moves the way its waveform does, so the aim is plainly to make one line of the two.
   */
  private drawGap(g: CanvasRenderingContext2D, r: Rect, phase: number, good: boolean): void {
    const cx = Math.round(r.x + r.w / 2);
    const half = Math.floor((r.h - 6) / 2);
    for (let x = cx % 6; x < r.w; x += 6) if (x > 2 && x < r.w - 2) rect(g, r.x + x, r.y + 3 + half, 1, 1, C.steel);
    for (const deck of ['a', 'b'] as const) {
      const x = deck === this.deck ? cx - phase * (r.w - 10) : cx;
      rect(g, x - 2, deck === 'a' ? r.y + 3 : r.y + 3 + half, 4, half, good ? C.gold : COLOR[deck]);
    }
  }

  private drawSwitch(g: CanvasRenderingContext2D, x: number, w: number, h: number, slide: number, color: string): void {
    const { y } = this.parts.a;
    box(g, x, y, w, h, C.black, C.steel);
    box(g, x + 1 + (slide * w) / 2, y + 1, Math.ceil(w / 2) - 2, h - 2, color);
    const left = x + 1 + (slide * w) / 2;
    rect(g, left + 1, y + 1, Math.ceil(w / 2) - 4, 1, C.white);
    rect(g, left + 1, y + h - 3, Math.ceil(w / 2) - 4, 2, blend(color, '#2a1a50', 0.35));
  }

  private drawButton(g: CanvasRenderingContext2D, part: 'minus' | 'plus'): void {
    const r = this.parts[part];
    const dir = part === 'plus' ? 1 : -1;
    const [cx, cy] = keycap(g, r, COLOR[this.deck], this.held?.part === part);
    const k = r.h > 25 ? 6 : 5;
    rect(g, cx - k, cy - 1, k * 2, 3, C.black);
    if (this.mode === 'bpm') {
      if (dir > 0) rect(g, cx - 1.5, cy - k + 0.5, 3, k * 2 - 1, C.black);
    } else {
      // An arrowhead, stepping in one pixel at a time.
      for (let i = 0; i < k; i++) rect(g, dir > 0 ? cx + k - i - 1 : cx - k + i, cy - i, 2, i * 2 + 1, C.black);
    }
  }
}

const middle = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h / 2];
