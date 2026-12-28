import { keycap } from '../art/gear';
import type { Pointer } from '../core/Scene';
import { inside, type Rect, type View } from '../core/View';
import { C, rect, text, textWidth } from './pixels';

export interface MenuItem {
  label: string;
  action: () => void;
  primary?: boolean;
}

const GAP = 5;

/** A row or column of buttons that works with touch, mouse and keyboard. */
export class Menu {
  private rects: Rect[] = [];
  private focus = 0;
  private pressed = -1;

  /** `flow` puts what does not fit in one row on the next, in place of a column. */
  constructor(
    private items: MenuItem[],
    private flow = false,
  ) {}

  private measure(view: View, maxWidth: number) {
    const h = Math.max(18, view.css(48));
    const long = (row: number[]) => row.reduce((a, i) => a + textWidth(this.items[i]!.label) + 26, GAP * (row.length - 1));
    const all = this.items.map((_, i) => i);
    let rows = [all];
    if (long(all) > maxWidth) {
      rows = [];
      for (const i of all) {
        const last = rows[rows.length - 1];
        if (this.flow && last && long([...last, i]) <= maxWidth) last.push(i);
        else rows.push([i]);
      }
    }
    // Rows under each other are all as wide as the widest.
    const wide = Math.min(maxWidth, Math.max(...rows.map(long)));
    return { h, rows, long, wide, height: rows.length * (h + GAP) - GAP };
  }

  /** How tall the buttons will be, so a panel can be sized around them. */
  height(view: View, maxWidth: number): number {
    return this.measure(view, maxWidth).height;
  }

  /** Lays the buttons out centred on `cx`, starting at `y`. */
  draw(view: View, cx: number, y: number, maxWidth: number): void {
    const { g } = view;
    const { h, rows, long, wide } = this.measure(view, maxWidth);
    y = Math.round(y);
    this.rects = rows.flatMap((row, j) => {
      let x = Math.round(cx - wide / 2);
      const more = (wide - long(row)) / row.length;
      return row.map((i) => {
        const w = Math.round(long([i]) + more);
        const r = { x, y: y + j * (h + GAP), w, h };
        x += w + GAP;
        return r;
      });
    });
    this.items.forEach((item, i) => {
      const r = this.rects[i]!;
      const [, my] = keycap(g, r, item.primary ? C.a : '#4a43a0', this.pressed === i, C.white);
      text(g, item.label, r.x + r.w / 2 + (this.focus === i ? 5 : 0), my, C.white, { shadow: C.black });
      if (this.focus === i) { for (let k = 0; k < 4; k++) rect(g, r.x + 7 + k, my - 4 + k, 1, 7 - k * 2, C.gold); }
    });
  }

  pointerDown(p: Pointer): void {
    this.pressed = this.rects.findIndex((r) => inside(r, p.x, p.y, 2));
    if (this.pressed >= 0) this.focus = this.pressed;
  }

  pointerUp(p: Pointer): void {
    const i = this.pressed;
    this.pressed = -1;
    if (i >= 0 && inside(this.rects[i]!, p.x, p.y, 5)) this.items[i]!.action();
  }

  keyDown(key: string, repeat: boolean): void {
    const n = this.items.length;
    if (key === 'ArrowRight' || key === 'ArrowDown') this.focus = (this.focus + 1) % n;
    else if (key === 'ArrowLeft' || key === 'ArrowUp') this.focus = (this.focus + n - 1) % n;
    else if ((key === 'Enter' || key === ' ') && !repeat) this.items[this.focus]!.action();
  }
}
