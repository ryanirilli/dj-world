import { once } from '../art/cache';
import { heat } from '../art/palette';
import { drawBooth, sunset } from '../art/props';
import { eyeScreen, GLOWS, petalScreen } from '../art/screens';
import { drawPalm, rock, rockTone } from '../art/sky';
import { lavaLamp, nightWindow, plant } from '../art/things';
import { cycle } from '../core/math';
import { C, disc, type G, rect } from '../ui/pixels';
import { drawStreet } from './promoter/street';

const COVERS = [C.b, C.gold, C.pink, C.a, C.red];
/** The colour of the record of level `i`. */
export const coverOf = (i: number): string => cycle(COVERS, i);

/** The picture on the sleeve of level `i`: a view of the level itself. */
export const sleeve = (i: number, w: number, h: number): HTMLCanvasElement => once(`sleeve${i}/${w}x${h}`, () => paintSleeve(i, w, h));

function paintSleeve(i: number, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d')!;
  const r = { x: 0, y: 0, w, h };
  if (i === 0) {
    rect(g, 0, 0, w, h, '#54427e');
    for (let x = 0; x < w; x += 12) rect(g, x, 0, 6, h, '#5c4a88');
    const y = Math.round(h * 0.8);
    nightWindow(g, Math.round(w * 0.5 - 13), Math.round(h * 0.2), 26, Math.round(h * 0.4));
    rect(g, 0, y, w, h, '#a5573c');
    rect(g, 0, y, w, 2, '#ffc890');
    lavaLamp(g, w * 0.14, y);
    if (w > 60) plant(g, w * 0.9, y, 'fern', 26, '#f2b53c');
    drawBooth(g, w / 2, y + 3, { a: 0.1, b: 0.3, reach: 33 });
  } else if (i === 1) {
    const wall = Math.round(h * 0.86);
    drawStreet(g, { w, h }, { top: 0, wall, pitch: 20, kerb: h + 20, bottom: h + 30 });
  } else if (i === 2) eyeScreen(g, r, 3.2, 0.8, GLOWS.candy);
  else if (i === 3) {
    petalScreen(g, r, 2.1, 0.4, GLOWS.heat);
    for (let x = 0; x < w; x += 5) {
      const tall = h * (0.06 + 0.5 * (x / w) ** 1.7);
      rect(g, x, h - tall, 4, tall, '#1c143c');
      rect(g, x + 1, h - tall + 1, 2, tall, heat(x / w));
    }
  } else {
    const hy = Math.round(h * 0.66);
    sunset(g, 0, 0, w, h, hy, { sun: 0.42, size: h * 0.26, seed: 6, clouds: 0.7 });
    rock(g, w * 0.55, hy, w * 0.42, rockTone(0));
    drawPalm(g, w * 0.14, h, h * 0.62);
    drawPalm(g, w * 0.92, h, h * 0.74, { flip: true, seed: 4 });
    drawCrowdLine(g, w, h);
  }
  return c;
}

/** Heads and raised hands along the foot of a picture, only as shapes. */
function drawCrowdLine(g: G, w: number, h: number): void {
  for (let i = 0; i * 7 < w + 6; i++) {
    const x = i * 7 + 1;
    const y = h - 5 - (i % 3);
    disc(g, x, y, 3, '#1a1436');
    rect(g, x - 4, y + 3, 8, 8, '#1a1436');
    if (i % 2) { for (const s of [-4, 3]) rect(g, x + s, y - 7, 1, 10, '#1a1436'); }
  }
}
