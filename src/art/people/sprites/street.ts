import { box, C, rect, type G } from '../../../ui/pixels';
import { flip, once } from '../../cache';
import { INK } from '../../palette';

/** From the top of the head to the soles, for the people on the street. */
export const STANDING = 46;
/** The paper they are drawn on, the middle of the body on it, and the top of the head. */
export const PAPER = { w: 56, h: 72, cx: 28, headTop: 20 };

/** Puts someone on the street with their feet at (x, y). Everyone is drawn looking right, and turned round if they go `left`. */
export function stage(g: G, x: number, y: number, key: string, left: boolean, make: () => HTMLCanvasElement): void {
  const right = once(key, make);
  g.drawImage(left ? once(`${key}/left`, () => flip(right)) : right, Math.round(x) - PAPER.cx, Math.round(y) - PAPER.headTop - STANDING);
}

export function flyer(g: G, x: number, y: number): void {
  box(g, x - 1, y - 1, 9, 11, '#fff8e8', INK);
  rect(g, x + 1, y + 1, 5, 4, '#f0609a');
  rect(g, x + 2, y + 2, 3, 2, C.gold);
  rect(g, x + 1, y + 6, 5, 1, '#34305c');
  rect(g, x + 1, y + 8, 3, 1, '#9a90b8');
}
