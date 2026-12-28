import { once } from '../../../art/cache';
import { INK } from '../../../art/palette';
import { fill, pts } from '../../../art/raster';
import type { View } from '../../../core/View';
import { box, disc, type G, oval, rect, sprite } from '../../../ui/pixels';
import { plan, type StreetLayout } from './layout';

const taxi = () => once('taxi', () =>
  sprite(62, 26, (s) => {
    const roof = pts`14,12 20,3 41,3 49,12`;
    fill(s, pts`12,13 19,1 43,1 52,13`, INK);
    fill(s, roof, '#ffc233');
    fill(s, pts`17,11 22,5 30,5 30,11`, '#35627a');
    fill(s, pts`32,11 32,5 40,5 46,11`, '#35627a');
    rect(s, 22, 6, 5, 2, '#a9dccc');
    rect(s, 34, 6, 5, 2, '#a9dccc');
    box(s, 1, 10, 60, 13, '#ffc233', INK);
    rect(s, 3, 11, 56, 1, '#ffe48a');
    rect(s, 2, 19, 58, 3, '#d98a2b');
    for (let i = 0; i < 24; i++) rect(s, 7 + i * 2, 14 + (i % 2), 2, 1, INK);
    rect(s, 31, 11, 1, 10, '#b06a2c');
    rect(s, 57, 13, 4, 3, '#fff6d0');
    rect(s, 1, 13, 3, 3, '#e8364f');
    for (const x of [14, 47]) {
      disc(s, x, 21, 5, INK);
      disc(s, x, 21, 2.4, '#b8c0c8');
    }
    box(s, 26, 0, 11, 4, '#fff6d0', INK);
  }, null));

/** Taxis that go by behind everyone, one each way. */
export function drawTraffic(g: G, view: View, l: StreetLayout, time: number): void {
  const p = plan(view.w, l);
  const car = taxi();
  const span = view.w + 260;
  // The far lane first, so the car nearer to us passes in front.
  for (const [dir, speed, late, y] of [[-1, 38, 0.55, l.wall - p.road * 0.5], [1, 46, 0, l.wall - 1]] as const) {
    const x = ((time * speed + late * span) % span) - 90;
    g.save();
    g.translate(Math.round(dir > 0 ? x : view.w - x), Math.round(y) - 25);
    g.scale(dir, 1);
    g.drawImage(car, 0, 0);
    g.restore();
  }
}

export function drawShadow(g: G, x: number, y: number, wide = 9): void {
  oval(g, x, y, wide + 3, 2.5, '#9d96a4');
  oval(g, x, y, wide, 1.6, '#7f7890');
}
