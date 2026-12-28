import { clamp } from '../core/math';
import type { Pointer } from '../core/Scene';
import { inside, type Rect, type View } from '../core/View';
import { box, C, rect, text } from './pixels';

const KEY_SPEED = 0.9;
/** Height the label takes above the track. */
export const FADER_LABEL = 8;

/** The mixer's crossfader: 0 is deck A only, 1 is deck B only. */
export class Crossfader {
  value = 0;
  private rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private dragId: number | null = null;
  private grab = 0;
  private keys = { left: false, right: false };

  constructor(
    /** The part of the travel where both decks are properly audible. */
    readonly blend: [number, number],
  ) {}

  /** Equal-power curve, so the blend stays as loud as either deck alone. */
  get gains(): [number, number] {
    return [Math.cos((this.value * Math.PI) / 2), Math.sin((this.value * Math.PI) / 2)];
  }

  get blended(): boolean {
    return this.value >= this.blend[0] && this.value <= this.blend[1];
  }

  /** Takes the pointer if it lands on the fader. */
  pointerDown(p: Pointer): boolean {
    if (!inside(this.rect, p.x, p.y, 5)) return false;
    if (this.dragId === null) {
      this.dragId = p.id;
      const cap = this.rect.x + this.value * this.rect.w;
      // Grabbing the cap keeps it under the finger; touching elsewhere brings it there.
      this.grab = Math.abs(p.x - cap) < 16 ? p.x - cap : 0;
      this.pointerMove(p);
    }
    return true;
  }

  pointerMove(p: Pointer): void {
    if (p.id === this.dragId) this.value = clamp((p.x - this.grab - this.rect.x) / this.rect.w, 0, 1);
  }

  pointerUp(p: Pointer): void {
    if (p.id === this.dragId) this.dragId = null;
  }

  key(key: string, down: boolean): void {
    if (key === ',' || key === '<') this.keys.left = down;
    if (key === '.' || key === '>') this.keys.right = down;
  }

  /** Lets go of everything, for when the game is paused mid-drag. */
  release(): void {
    this.dragId = null;
    this.keys = { left: false, right: false };
  }

  update(dt: number): void {
    const dir = Number(this.keys.right) - Number(this.keys.left);
    this.value = clamp(this.value + dir * KEY_SPEED * dt, 0, 1);
  }

  draw(view: View, strip: Rect): void {
    const { g } = view;
    const w = Math.round(Math.min(strip.w - 44, 170));
    const h = Math.min(strip.h, view.css(52) + FADER_LABEL);
    const r = (this.rect = { x: Math.round(strip.x + (strip.w - w) / 2), y: Math.round(strip.y + (strip.h - h) / 2), w, h });
    const y = Math.round(r.y + (r.h + FADER_LABEL) / 2);
    text(g, 'CROSSFADER', r.x + w / 2, r.y + 4, C.white, { font: 'small', shadow: C.woodDark });
    for (let i = 0; i <= 10; i++) rect(g, r.x + (w * i) / 10 - 0.5, y + 5, 1, i % 5 ? 2 : 4, C.woodDark);
    box(g, r.x - 5, y - 4, w + 10, 9, '#3a1c30');
    box(g, r.x - 4, y - 3, w + 8, 6, C.black);
    const [lo, hi] = this.blend;
    rect(g, r.x, y - 1, w, 2, C.steel);
    rect(g, r.x + lo * w, y - 1, (hi - lo) * w, 2, this.blended ? C.gold : C.grey);
    text(g, 'A', r.x - 13, y, C.a, { shadow: C.black });
    text(g, 'B', r.x + w + 13, y, C.b, { shadow: C.black });

    const x = Math.round(r.x + this.value * w);
    const ch = Math.min(r.h - FADER_LABEL - 2, 20);
    box(g, x - 7, y - ch / 2 + 2, 14, ch + 1, '#3a1c30');
    box(g, x - 6, y - ch / 2, 12, ch + 1, '#fdf0dc', C.black);
    rect(g, x + 2, y - ch / 2 + 1, 3, ch - 1, '#b3a6cc');
    rect(g, x - 5, y - ch / 2 + 1, 1, ch - 1, '#ffffff');
    // Ridges for the finger, and the line that shows where it stands.
    for (const d of [-3, 3]) rect(g, x - 4, y + d, 8, 1, '#8f82b4');
    rect(g, x - 1, y - ch / 2 + 2, 2, ch - 3, C.red);
  }
}
