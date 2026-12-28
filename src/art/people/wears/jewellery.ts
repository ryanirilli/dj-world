import { box, C, type G, rect } from '../../../ui/pixels';
import { INK } from '../../palette';
import type { Pen } from '../../pen';
import { blend, curve, type P, pts } from '../../raster';

/** Thick links and a golden record. The pen is the DJ's. */
export function chain(p: Pen): void {
  const line = curve(pts`-7.4,9.6 -6,15 -2.6,19.4 0.2,20.6 3,19.4 6.2,15 7.6,9.6`, false, 6);
  p.stroke(line, 2.4, INK);
  p.stroke(line, 1.5, '#ffc53d');
  line.forEach(([x, y], i) => i % 3 === 1 && p.dot(x, y, 0.5, i % 2 ? '#fff4c0' : '#b8702f'));
  p.dot(0.2, 23.4, 4.4, INK);
  p.dot(0.2, 23.4, 3.7, '#ffc53d');
  p.stroke(pts`-2.4,23 -1,21 1,20.6`, 0.7, '#fff4c0');
  p.dot(0.2, 23.4, 1.6, '#b8702f');
  p.dot(0.2, 23.4, 0.6, INK);
}

/** The same on a sprite: a gold chain on the chest, with a record on it. `y` is the top of the shoulders. */
export function smallChain(g: G, cx: number, y: number): void {
  for (const [dx, dy] of pts`4,0 4,1 3,2 3,3 2,4`)
    for (const s of [-1, 1]) {
      rect(g, cx + (s < 0 ? -dx - 1 : dx), y + dy, 1, 1, (dx + dy) % 2 ? '#fff0a8' : C.gold);
    }
  box(g, cx - 3, y + 4, 6, 6, INK);
  box(g, cx - 2, y + 5, 4, 4, C.gold);
  rect(g, cx - 1, y + 6, 2, 2, '#b8702f');
}

/** Hoops in both ears. The pen is the middle of the head. */
export const hoops = (p: Pen, c: string): void => {
  for (const s of [-1, 1]) {
    p.dot(s * 11.4, 5.4, 2.6, INK);
    p.dot(s * 11.4, 5.4, 2, c);
    p.dot(s * 11.4, 5.4, 1.1, blend(c, INK, 0.75));
  }
};

/** A golden ring, for a button. */
export function loop(p: Pen, x: number, y: number, r: number): void {
  const ring = Array.from({ length: 13 }, (_, i): P => [x + Math.sin((i * Math.PI) / 6) * r, y - Math.cos((i * Math.PI) / 6) * r]);
  p.stroke(ring, r * 0.8, INK);
  p.stroke(ring, r * 0.36, '#ffd63d');
  p.stroke(ring.slice(8, 12), r * 0.3, '#fff4c0');
}

/** Gold teeth by themselves, for a button. */
export function grill(p: Pen): void {
  const m = pts`-6.6,4 0,4.8 6.6,4 5.4,10 0,12 -5.4,10`;
  p.shape(m, '#ffc53d');
  p.within(m, () => {
    p.rect(-7, 4, 14, 1.6, '#fff4c0');
    for (let i = -1; i < 2; i++) p.rect(i * 3.2 - 0.3, 4, 0.7, 9, '#a8582f');
    p.rect(-7, 7.6, 14, 0.8, '#a8582f');
  });
}
