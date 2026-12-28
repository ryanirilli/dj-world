import { INK } from '../../art/palette';
import { blend, fill } from '../../art/raster';
import { drawSky } from '../../art/sky';
import { array, deckFront, type Stage, tower, truss, wedge, wheel } from '../../art/stage';
import { noise } from '../../core/math';
import { box, C, type G, rect } from '../../ui/pixels';
import { wallOf } from './wall';

/** Where the Ferris wheel turns behind the stage, if there is room for one. */
export function wheelAt(s: Stage): { x: number; y: number; r: number } | null {
  const free = wallOf(s).x - 40;
  const tall = s.booth - s.truss;
  return free < 46 ? null : { x: Math.round(free * 0.5), y: Math.round(s.truss + tall * 0.46), r: Math.round(Math.min(free * 0.4, tall * 0.36)) };
}

/** A festival in a field after sunset. Drawn once per screen size. */
export function drawFestival(g: G, w: number, h: number, s: Stage): void {
  const { area, truss: top, booth } = s;
  drawSky(g, 0, area.y, w, booth - 4, { night: 0.52, seed: 6, clouds: 1.2 });
  // Hills, a wood on the nearer one, and the lights of the camp site.
  const hill = (base: number, tall: number, seed: number, c: string) => {
    for (let x = 0; x < w; x++) {
      const y = base - tall * (0.55 + 0.3 * Math.sin(x * 0.021 + seed) + 0.15 * Math.sin(x * 0.06 + seed * 2));
      rect(g, x, y, 1, booth - y + 4, c);
    }
  };
  hill(booth, 34, 1, '#54307c');
  hill(booth, 22, 4, '#3a2262');
  for (let i = 0; i < w / 5; i++) {
    const x = i * 5 + noise(i) * 4;
    const y = booth - 9 - 5 * Math.sin(x * 0.03 + 2);
    const t = 6 + noise(i + 9) * 7;
    fill(g, [[x - 3, y + 4], [x + 1, y - t], [x + 5, y + 4]], i % 2 ? '#28184a' : '#301d56');
  }
  for (let i = 0; i < w / 14; i++) rect(g, noise(i + 3) * w, booth - 1 - noise(i + 60) * 9, 1, 1, i % 3 ? '#ffd98a' : '#ff9fca');
  const r = wallOf(s);
  // Big tops with bunting, wherever there is space beside the stage.
  if (r.x > 70) {
    for (const [x, tw, c] of [[r.x * 0.2, 44, '#e8475a'], [w - r.x * 0.62, 50, '#2f9c98'], [w - r.x * 0.12, 40, '#f07c3e']] as const)
      tent(g, x, booth + 1, tw, c);
  }
  const wheelSpot = wheelAt(s);
  if (wheelSpot) wheel(g, wheelSpot.x, wheelSpot.y, wheelSpot.r, 0, true);
  // The stage: towers, the roof, speakers hung either side and flags on top.
  for (const side of [-1, 1]) {
    const x = side < 0 ? r.x - 13 : r.x + r.w + 4;
    tower(g, x, top, booth - top);
    array(g, side < 0 ? x - 25 : x + 13, top + 14, Math.max(2, Math.min(8, Math.floor((booth - top - 30) / 10))), side);
  }
  truss(g, 0, top, w);
  box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
  rect(g, r.x - 2, r.y - 3, r.w + 4, 1, '#c9c2ec');
  box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
  deckFront(g, 0, booth, w, h - booth);
  for (const side of [-1, 1]) wedge(g, w / 2 + side * 84, booth + 2);
}

function tent(g: G, x: number, y: number, w: number, c: string): void {
  const h = w * 0.62;
  const wallH = h * 0.42;
  const cream = '#f4dcc8';
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (w * i) / n;
    const b = a + w / n;
    const tone = blend(i % 2 ? cream : c, '#3a1c60', 0.25 + (i / n) * 0.25);
    fill(g, [[x, y - h], [b, y - wallH], [a, y - wallH]], tone);
    rect(g, a + 1, y - wallH, w / n, wallH, blend(tone, '#3a1c60', 0.25));
    rect(g, a + 1, y - wallH, w / n - 1, 2, tone);
  }
  fill(g, [[x - 5, y], [x, y - wallH], [x + 5, y]], '#ffd98a');
  rect(g, x, y - h - 7, 1, 8, INK);
  rect(g, x + 1, y - h - 7, 6, 3, c);
}
