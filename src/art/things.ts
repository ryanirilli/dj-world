import { noise } from '../core/math';
import { box, clipped, disc, type G, oval, rect } from '../ui/pixels';
import { printName, tiny } from './lettering';
import { INK } from './palette';
import { blend, fill, ink, type P, pixels, pts, stroke } from './raster';
import { drawSky } from './sky';

/** The things people fill their rooms and streets with. Each stands on (x, y), the middle of its foot, unless it says otherwise. */

type Leaf = 'fern' | 'sword' | 'round' | 'trail' | 'cactus' | 'orange';
export function plant(g: G, x: number, y: number, kind: Leaf, tall: number, pot = '#e7dff2'): void {
  const potH = Math.max(5, Math.round(tall * 0.26));
  const potW = Math.max(7, Math.round(tall * 0.3));
  const top = y - potH;
  const [lit, body, deep] = ['#7ed07a', '#3f9e6a', '#256a5c'];
  if (kind === 'fern') {
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + (i / 8) * 0.84);
      const L = tall * (0.5 + noise(i + tall) * 0.3);
      const mid: P = [x + Math.cos(a) * L * 0.6, top + Math.sin(a) * L * 0.95];
      const end: P = [x + Math.cos(a) * L * 1.05, top + Math.sin(a) * L * 0.55];
      ink(g, [[x, top], mid, end], 2, i % 3 ? body : deep);
      ink(g, [[x, top - 1], [mid[0], mid[1] - 1], [end[0], end[1] - 1]], 1, i % 2 ? lit : body);
    }
  } else if (kind === 'sword') {
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * potW * 0.17;
      const L = tall * (0.5 + noise(i + 3) * 0.32);
      fill(g, [[x + dx - 1.5, top + 1], [x + dx * 2.1, top - L], [x + dx + 2, top + 1]], i % 2 ? body : deep);
      stroke(g, [[x + dx, top], [x + dx * 2, top - L + 2]], 1, i % 2 ? lit : '#a8d88a');
    }
  } else if (kind === 'round' || kind === 'orange') {
    const r = tall * (kind === 'orange' ? 0.3 : 0.27);
    const cy = top - tall * (kind === 'orange' ? 0.48 : 0.34);
    if (kind === 'orange') rect(g, x - 1, cy, 2, top - cy, '#7a4a3c');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      disc(g, x + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.55, i > 4 ? body : deep);
    }
    disc(g, x, cy, r * 0.8, body);
    for (let i = 0; i < r * 2.4; i++) {
      const a = noise(i + 2) * 7;
      const d = noise(i + 20) * r;
      const up = Math.sin(a) * d;
      rect(g, x + Math.cos(a) * d, cy + up, 2, 1, up < 0 ? lit : deep);
    }
    if (kind === 'orange') {
      for (let i = 0; i < 7; i++)
        disc(g, x + Math.cos(i * 2.4) * r * (0.3 + (i % 3) * 0.27), cy + Math.sin(i * 2.4) * r * 0.75, Math.max(1, r * 0.13), i % 2 ? '#ffb03c' : '#f07c3e');
    }
  } else if (kind === 'trail') {
    for (let i = 0; i < 6; i++) {
      const dx = (i - 2.5) * potW * 0.24;
      const L = tall * (0.25 + noise(i + 5) * 0.45);
      const line: P[] = [[x + dx * 0.6, top], [x + dx * 1.7, top - 2], [x + dx * 2, top + L]];
      ink(g, line, 1, deep);
      for (let d = 1; d < L; d += 2) rect(g, x + dx * 2 + (d % 4 ? -1 : 0), top + d, 2, 1, d % 3 ? body : lit);
    }
  } else {
    const r = Math.max(2, tall * 0.1);
    for (const [dx, h, foot] of [[0, 0.62, 0], [-1, 0.4, 0.2], [1, 0.5, 0.28]] as const) {
      const ax = x + dx * r * 2.6;
      box(g, ax - r, top - tall * h, r * 2, tall * (h - foot), body);
      rect(g, ax - r + 1, top - tall * h + 1, 1, tall * (h - foot) - 2, lit);
      if (dx) rect(g, Math.min(ax, x), top - tall * foot - r, r * 2.6, r * 1.6, body);
    }
    disc(g, x, top - tall * 0.62, 1.5, '#f58fbd');
  }
  box(g, x - potW / 2 - 1, top - 1, potW + 2, potH + 1, pot, INK);
  rect(g, x - potW / 2, top, potW, 1, '#ffffff');
  rect(g, x + potW / 2 - 2, top + 1, 2, potH - 1, blend(pot, '#3a2a5c', 0.35));
}

/** Bottles that have seen some action, 18 wide. (x, y) is the middle of the foot. */
export function bottles(g: G, x: number, y: number): void {
  const one = (cx: number, w: number, tall: number, neck: number, glass: string, label: string, cap: string) => {
    const left = cx - Math.floor(w / 2);
    box(g, left - 1, y - tall - 1, w + 2, tall + 1, glass, INK);
    box(g, cx - 2, y - tall - neck - 1, 4, neck + 1, glass, INK);
    rect(g, cx - 1, y - tall - 1, 2, 2, glass);
    rect(g, cx - 1, y - tall - neck, 2, 2, cap);
    rect(g, left, y - tall + 1, 1, tall - 2, blend(glass, '#ffffff', 0.55));
    rect(g, left + w - 1, y - tall, 1, tall, blend(glass, '#1a1034', 0.45));
    rect(g, left, y - Math.round(tall * 0.62), w, Math.round(tall * 0.38), label);
    rect(g, left + 1, y - Math.round(tall * 0.62) + 1, w - 2, 1, blend(label, '#1a1034', 0.6));
  };
  one(x - 6, 5, 9, 6, '#b8602c', '#fff4e0', '#1a1034');
  one(x + 6, 4, 8, 7, '#2f8a5a', '#f2b53c', '#e8475a');
  one(x, 5, 11, 5, '#9adcf0', '#e8475a', '#e4def4');
}

/** Red party cups, stacked up three, two, one. (x, y) is the middle of the foot. */
export function cups(g: G, x: number, y: number): void {
  const one = (cx: number, cy: number) => {
    rect(g, cx - 3, cy - 6, 7, 6, INK);
    rect(g, cx - 2, cy - 6, 5, 1, '#fff4e0');
    rect(g, cx - 2, cy - 5, 5, 3, '#e8475a');
    rect(g, cx - 1, cy - 2, 3, 1, '#e8475a');
    rect(g, cx - 2, cy - 5, 1, 3, '#ff9a90');
    rect(g, cx + 2, cy - 5, 1, 3, '#a02648');
  };
  for (const [row, n] of pts`0,3 1,2 2,1`) for (let i = 0; i < n; i++) one(x + (i - (n - 1) / 2) * 6, y - row * 6);
}

/** A traffic cone somebody brought home. (x, y) is the middle of the foot. */
export function cone(g: G, x: number, y: number, tall: number): void {
  const half = tall * 0.3;
  const side = (k: number): P[] => [[x - 2, y - tall], [x + 2, y - tall], [x + half * k, y - 3], [x - half * k, y - 3]];
  ink(g, [...side(1), [x - 2, y - tall]], 1, INK);
  fill(g, side(1), '#ff7a2c');
  fill(g, [[x, y - tall], [x + 2, y - tall], [x + half, y - 3], [x + half * 0.4, y - 3]], '#c44a24');
  for (const k of [0.36, 0.64]) {
    const w = 2 + (half - 2) * k;
    rect(g, x - w, y - tall + (tall - 3) * k, w * 2, tall * 0.13, '#fff4e0');
    rect(g, x + w * 0.35, y - tall + (tall - 3) * k, w * 0.65, tall * 0.13, '#c9bdd0');
  }
  box(g, x - half - 4, y - 4, half * 2 + 8, 4, '#c44a24', INK);
}

/** A keg. (x, y) is the middle of the foot. */
export function keg(g: G, x: number, y: number): void {
  box(g, x - 13, y - 34, 26, 34, '#a9a6cc', INK);
  rect(g, x - 12, y - 33, 4, 32, '#dcd8f2');
  rect(g, x + 5, y - 33, 7, 32, '#6e6a9c');
  for (const d of [33, 23, 12, 3]) {
    rect(g, x - 14, y - d, 28, 2, '#8a86b8');
    rect(g, x - 14, y - d, 28, 1, '#f0ecff');
  }
  rect(g, x - 5, y - 20, 10, 7, '#e8475a');
  rect(g, x - 3, y - 18, 6, 1, '#fff4e0');
  rect(g, x - 2, y - 16, 4, 1, '#fff4e0');
}

/** A mirror ball on a wire from `top`, its middle at (x, y). */
export function mirrorBall(g: G, x: number, y: number, r: number, top: number): void {
  rect(g, x, top, 1, y - top, INK);
  disc(g, x, y, r + 1, INK);
  disc(g, x, y, r, '#8a86c8');
  for (let j = -r; j < r; j += 3)
    for (let i = -r; i < r; i += 3) {
      if (Math.hypot(i + 1, j + 1) > r - 0.5) continue;
      const k = noise(i * 7 + j * 13 + 90);
      rect(g, x + i, y + j, 2, 2, k > 0.82 ? '#ffffff' : k > 0.66 ? '#ff8ac0' : k > 0.5 ? '#7ce8e0' : i + j < 0 ? '#c9c4f4' : '#5c5698');
    }
}

/** An acid smiley in neon tubes with its tongue out, `r` from the middle at (x, y) to the edge. */
export function neonSmiley(g: G, x: number, y: number, r: number, wall: string): void {
  for (const [k, t] of pts`1.7,0.1 1.4,0.2 1.15,0.32`) disc(g, x, y, r * k, blend(wall, '#ff4aa8', t));
  const ring: P[] = Array.from({ length: 33 }, (_, i) => [x + Math.cos((i / 32) * Math.PI * 2) * r, y + Math.sin((i / 32) * Math.PI * 2) * r]);
  const grin: P[] = Array.from({ length: 13 }, (_, i) => [x + Math.cos((i / 12) * Math.PI) * r * 0.6, y + r * 0.12 + Math.sin((i / 12) * Math.PI) * r * 0.45]);
  const tubes: [P[], string, string][] = [[ring, '#ffd63d', '#fffbd0'], [grin, '#ffd63d', '#fffbd0']];
  tubes.push([[[x + 1, y + r * 0.56], [x + 1, y + r * 0.86], [x + 5, y + r * 0.86], [x + 5, y + r * 0.5]], '#ff4aa8', '#ffc0e0']);
  for (const [line, color] of tubes) stroke(g, line, 3, color);
  for (const [line, , core] of tubes) stroke(g, line, 1, core);
  // Crosses for eyes.
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) for (const k of i ? [-1, 1] : [0]) rect(g, x + s * Math.round(r * 0.4) + i, y - Math.round(r * 0.35) + k, 1, 1, '#5ffce0');
}

/** Empties from last night, two with a third on top. (x, y) is the middle of the foot. */
export function beerCans(g: G, x: number, y: number): void {
  const can = (cx: number, cy: number, label: string) => {
    box(g, cx - 3, cy - 10, 6, 10, INK);
    rect(g, cx - 2, cy - 9, 4, 8, label);
    rect(g, cx - 2, cy - 9, 4, 1, '#e4def4');
    rect(g, cx - 2, cy - 2, 4, 1, '#a49dd0');
    rect(g, cx - 2, cy - 8, 1, 6, blend(label, '#ffffff', 0.55));
    rect(g, cx + 1, cy - 8, 1, 6, blend(label, '#2a1450', 0.4));
    rect(g, cx - 1, cy - 6, 2, 2, '#fff4e0');
  };
  can(x - 3, y, '#f2b53c');
  can(x + 3, y, '#e8475a');
  can(x, y - 9, '#3fa86a');
}

/** A glass bong with water in the bottom. (x, y) is the middle of the foot. */
export function bong(g: G, x: number, y: number): void {
  const [glass, lit, water, deep] = ['#5fd8c8', '#d8fff4', '#3a9cc0', '#2a6c9c'];
  // The stem leans out to the side, with the bowl at its end.
  for (let d = 0; d < 6; d++) rect(g, x + 2 + d, y - 5 - d, 2, 3, INK);
  for (let d = 0; d < 6; d++) rect(g, x + 2 + d, y - 4 - d, 1, 1, lit);
  box(g, x + 6, y - 13, 5, 4, INK);
  rect(g, x + 7, y - 12, 3, 2, '#f07c3e');
  // The mouth, the neck, and a round belly.
  rect(g, x - 2, y - 21, 5, 13, INK);
  box(g, x - 3, y - 22, 7, 3, INK);
  disc(g, x + 0.5, y - 5, 5.6, INK);
  rect(g, x - 4, y - 1, 9, 1, INK);
  rect(g, x - 2, y - 21, 5, 1, lit);
  rect(g, x - 1, y - 20, 3, 13, glass);
  disc(g, x + 0.5, y - 5, 4.4, glass);
  rect(g, x - 3, y - 5, 7, 2, water);
  rect(g, x - 2, y - 3, 5, 1, water);
  rect(g, x - 1, y - 2, 3, 1, deep);
  rect(g, x - 1, y - 19, 1, 9, lit);
  rect(g, x - 2, y - 7, 1, 2, lit);
  rect(g, x - 1, y - 12, 3, 1, '#f58fbd');
}

export function lavaLamp(g: G, x: number, y: number): void {
  fill(g, [[x - 4, y], [x - 2, y - 4], [x + 2, y - 4], [x + 4, y]], '#b79af0');
  fill(g, [[x - 3, y - 4], [x - 2, y - 16], [x + 2, y - 16], [x + 3, y - 4]], '#f0609a');
  disc(g, x, y - 7, 2, '#ffd07c');
  disc(g, x + 0.5, y - 12, 1.4, '#ffd07c');
  fill(g, [[x - 2, y - 16], [x - 1, y - 19], [x + 1, y - 19], [x + 2, y - 16]], '#8468c0');
}

/** A lamp and the pool of light it throws on the wall behind it. */
export function lamp(g: G, x: number, y: number, tall: number, wall: string): void {
  const h = Math.min(18, tall * 0.36);
  const [w1, w2] = [h * 0.55, h * 0.95];
  disc(g, x, y - tall + h * 0.6, h * 1.8, blend(wall, '#ffb86a', 0.16));
  rect(g, x - 1, y - tall + h, 2, tall - h, '#8c503e');
  rect(g, x, y - tall + h, 1, tall - h, '#d08a5c');
  box(g, x - 6, y - 3, 13, 3, '#5c3448', INK);
  fill(g, [[x - w1, y - tall], [x + w1, y - tall], [x + w2, y - tall + h], [x - w2, y - tall + h]], '#ffe0a0');
  fill(g, [[x + w1 * 0.4, y - tall], [x + w1, y - tall], [x + w2, y - tall + h], [x + w2 * 0.4, y - tall + h]], '#f2b06c');
  rect(g, x - w2, y - tall + h, w2 * 2, 1, '#fff6d8');
  rect(g, x - w1, y - tall - 1, w1 * 2, 1, '#8c503e');
}

const SKULL = pixels`
  ...XXXXXXXXXXX...
  ..XWWWWWWWWWWWX..
  .XWWWWWWWWWWWSSX.
  XWWWWWWWWWWWWWSSX
  XWWWWWWWWWWWWWSSX
  XWWXXXWWWWWXXXWSX
  XWXXXXXWWWXXXXXSX
  XWXXPXXWWWXXPXXSX
  XWXXXXXWXWXXXXXSX
  XWWXXXWXXXWXXXSSX
  .XWWWWWXXXWWWWSX.
  ..XXWWWWWWWWWSX..
  ...XWXWXWXWXWSX..
  ...XWXWXGXWXWSX..
  ...XXXWXWXWXXXX..
  .....XXXXXXXX....
`;

/** The poster for the player's own night: a photocopied skull, taped up crooked. `(x, y)` is where its top left would hang if it were straight. */
export function gigPoster(g: G, x: number, y: number, w: number, h: number, name: string): void {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  const s = sheet.getContext('2d')!;
  const [acid, pink] = ['#ffe03c', '#ff3c90'];
  const block = Math.round(h * 0.5);
  const line = h - block;
  const mx = Math.floor(w / 2);
  const my = Math.round(line * 0.54);
  rect(s, 0, 0, w, h, acid);
  // Jagged rays, then dots from a tired copier.
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.2;
    fill(s, [[mx, my], [mx + Math.cos(a) * 60, my + Math.sin(a) * 60], [mx + Math.cos(a + 0.27) * 60, my + Math.sin(a + 0.27) * 60]], pink);
  }
  for (let j = 0; j < line; j += 3) for (let i = (j / 3) % 2; i < w; i += 4) if (noise(i + j * 5) > 0.45) rect(s, i, j, 1, 1, INK);
  // The name on black, with the paint still running.
  rect(s, 0, line, w, block, INK);
  for (let i = 0; i < w; i++) rect(s, i, line - 1 - Math.floor(noise(i + 7) * 2), 1, 3, INK);
  for (let i = 0; i < 5; i++) rect(s, 4 + i * Math.floor((w - 6) / 5) + Math.floor(noise(i + 3) * 3), h - 5, 1, 2 + Math.floor(noise(i + 11) * 3), pink);
  rect(s, 2, h - 6, w - 4, 2, pink);
  // Corners that have been torn off.
  for (let j = 0; j < 5; j++) s.clearRect(w - 5 + j, j, 5 - j, 1);
  for (let j = 0; j < 4; j++) s.clearRect(0, h - 1 - j, 4 - j, 1);
  // Crooked in whole pixels: every column slips down a little, then every row slips across.
  const tilt = 0.105;
  const turned = document.createElement('canvas');
  const [tw, th] = [w + Math.ceil(h * tilt) + 2, h + Math.ceil(w * tilt) + 2];
  turned.width = tw;
  turned.height = th;
  const slip = document.createElement('canvas');
  slip.width = w;
  slip.height = th;
  const a = slip.getContext('2d')!;
  for (let i = 0; i < w; i++) a.drawImage(sheet, i, 0, 1, h, i, Math.round((w - 1 - i) * tilt), 1, h);
  const b = turned.getContext('2d')!;
  for (let j = 0; j < th; j++) b.drawImage(slip, 0, j, w, 1, Math.round(j * tilt), j, w, 1);
  // The skull and the letters are put on after that, in one piece, so nothing cuts through them.
  const at = (i: number, j: number): [number, number] => {
    const down = j + (w - 1 - i) * tilt;
    return [i + down * tilt, down];
  };
  const [sx, sy] = at(mx, my).map(Math.round) as [number, number];
  SKULL.forEach((row, j) => [...row].forEach((c, i) => {
    const color = { X: INK, W: '#fff8e8', S: '#c9b8d8', P: pink, G: '#ffb02c' }[c];
    if (color) rect(b, sx - 8 + i, sy - 8 + j, 1, 1, color);
  }));
  printName(b, name, mx, line + 1, w - 3, block - 8, '#ffffff', at);
  // Its shadow is the same shape in one colour.
  const shade = document.createElement('canvas');
  shade.width = tw;
  shade.height = th;
  const c = shade.getContext('2d')!;
  c.drawImage(turned, 0, 0);
  c.globalCompositeOperation = 'source-in';
  rect(c, 0, 0, tw, th, '#241a48');
  const [px, py] = [Math.round(x - (tw - w) / 2), Math.round(y - (th - h) / 2)];
  g.drawImage(shade, px + 2, py + 2);
  g.drawImage(turned, px, py);
  // Silver tape.
  const tape = (tx: number, ty: number, way: 1 | -1) => {
    for (let i = 0; i < 11; i++) {
      const up = Math.round(i * 0.6) * -way;
      rect(g, tx + i, ty + up, 1, 5, i % 10 ? '#c9c4de' : '#8a84ac');
      rect(g, tx + i, ty + up, 1, 1, '#f4f0ff');
      rect(g, tx + i, ty + up + 4, 1, 1, '#8a84ac');
    }
  };
  tape(px - 4, py + 6, 1);
  tape(px + tw - 10, py + th - 11, 1);
}

/** A great eye in stepped layers. `blink` closes it, from 0 to 1, and `look` moves the pupil. */
export function eye(
  g: G,
  x: number,
  y: number,
  r: number,
  blink: number,
  look = 0,
  lids: readonly string[] = ['#ffd9b0', '#f58a5a', '#e8475a', '#8c2a64'],
  swell = 0,
  lookY = 0,
): void {
  const lens = (k: number, open: number, c: string) => {
    const w = r * k;
    const step = Math.max(1, Math.round(r / 26));
    for (let d = -Math.ceil(w); d < w; d += step) {
      const h = Math.max(0, (1 - Math.abs(d / w) ** 1.7) * w * 0.62 * open);
      const q = Math.round(h / step) * step;
      if (q > 0) rect(g, x + d, y - q, step, q * 2, c);
    }
  };
  lids.forEach((c, i) => lens(1.25 - i * 0.085, 1, c));
  const open = 1 - blink;
  lens(0.93, 1, '#1b1138');
  if (open < 0.08) return;
  lens(0.88, open, '#6a34d8');
  lens(0.76, open, '#c05cf0');
  g.save();
  g.beginPath();
  // The lids cover whatever part of the iris turns beyond them.
  const white = r * 0.88;
  for (let d = -Math.ceil(white); d < white; d++) {
    const h = Math.round(Math.max(0, (1 - Math.abs(d / white) ** 1.7) * white * 0.62 * open));
    if (h > 0) g.rect(Math.round(x) + d, Math.round(y) - h, 1, h * 2);
  }
  g.clip();
  const px = x + look * r * 0.26;
  y += lookY * r * 0.26;
  // The iris swells and lights up, and the pupil opens wide with it.
  const iris = r * (0.39 + swell * 0.13);
  disc(g, px, y, iris, '#fff6ee');
  disc(g, px, y, iris * 0.84, blend('#e8475a', '#ffd63d', swell));
  disc(g, px, y + r * 0.03, iris * 0.71, blend('#ff9a3c', '#fff0b0', swell));
  disc(g, px, y, r * (0.17 + swell * 0.16), '#0c0820');
  disc(g, px - r * 0.09, y - r * 0.12, Math.max(1, r * 0.07), '#8ff0ff');
  disc(g, px + r * 0.1, y - r * 0.02, Math.max(1, r * 0.045), '#7aa8ff');
  g.restore();
}

/** A shelf on the wall, from (x, y) at its left end. */
export function plank(g: G, x: number, y: number, w: number): void {
  rect(g, x, y, w, 1, '#d08a5c');
  rect(g, x, y + 1, w, 2, '#9c5840');
  rect(g, x, y + 3, w, 1, '#5c3040');
  rect(g, x + 1, y + 4, w, 2, '#2f2556');
  for (const bx of [x + 4, x + w - 7]) fill(g, [[bx, y + 4], [bx + 3, y + 4], [bx + 3, y + 9]], '#5c3040');
}

/** Curtains around a window, open on the city at night. (x, y) is the top left of the glass. */
export function nightWindow(g: G, x: number, y: number, w: number, h: number): void {
  box(g, x - 3, y - 3, w + 6, h + 6, '#c98058', INK);
  rect(g, x - 2, y - 2, w + 4, 1, '#f0b080');
  clipped(g, { x, y, w, h }, () => {
    drawSky(g, x, y, w, y + h, { night: 0.95, moon: 0.7, moonY: y + h * 0.26, clouds: 0, seed: 5 });
    // Two rows of towers with their lights on.
    for (let row = 0; row < 2; row++) {
      for (let i = 0, bx = x - 2; bx < x + w; i++) {
        const bw = 5 + Math.floor(noise(i + row * 9) * 5);
        const bh = h * (row ? 0.22 : 0.4) * (0.7 + noise(i + row * 20) * 0.8);
        rect(g, bx, y + h - bh, bw, bh, row ? '#15163e' : '#2a2c6c');
        rect(g, bx, y + h - bh, 1, bh, row ? '#262a60' : '#40448c');
        for (let wy = y + h - bh + 2; wy < y + h; wy += 3)
          for (let wx = bx + 1; wx < bx + bw - 1; wx += 2)
            if (noise(wx * 7 + wy * 3) > 0.55) rect(g, wx, wy, 1, 1, noise(wx + wy) > 0.3 ? '#ffd07c' : '#8fe0cf');
        bx += bw;
      }
    }
  });
  rect(g, x + w / 2 - 1, y, 2, h, '#c98058');
  rect(g, x, y + h * 0.45, w, 1, '#c98058');
  box(g, x - 5, y + h + 2, w + 10, 4, '#e8a878', INK);
  // The rod, its rings, and starry cloth to either side.
  rect(g, x - 13, y - 8, w + 26, 2, '#8c503e');
  rect(g, x - 13, y - 8, w + 26, 1, '#d08a5c');
  for (const s of [-1, 1]) {
    disc(g, x + w / 2 + s * (w / 2 + 14), y - 7, 2, '#d08a5c');
    const cw = 10;
    const cx = s < 0 ? x - 12 : x + w + 2;
    for (let i = 0; i < cw; i++) {
      const c = ['#7c3f96', '#9450ac', '#6a3486', '#512a70'][i % 4]!;
      rect(g, cx + i, y - 6, 1, h + 14 + (i % 4 === 1 ? 1 : 0), c);
    }
    for (let i = 0; i < 6; i++) rect(g, cx + 1 + ((i * 5) % (cw - 2)), y + i * (h / 6), 1, 1, '#f0c8f4');
  }
}

export function clockRadio(g: G, x: number, y: number): void {
  box(g, x - 9, y - 9, 19, 9, '#4a4682', INK);
  rect(g, x - 7, y - 7, 15, 5, INK);
  tiny(g, '3', x - 5, y - 7, '#ff6a8a');
  tiny(g, '00', x + 1, y - 7, '#ff6a8a');
  for (const dy of [6, 4]) rect(g, x - 1, y - dy, 1, 1, '#ff6a8a');
}

/** A stack of sleeves leaning in a crate. */
export function crate(g: G, x: number, y: number, w: number): void {
  const covers = ['#f58fbd', '#2f9c98', '#fdf0dc', '#f2b53c', '#4238a8', '#e8475a', '#8fe0cf'];
  for (let i = 0; i < w / 4 - 1; i++) {
    const c = covers[i % covers.length]!;
    box(g, x - w / 2 + 2 + i * 4, y - 20 - (i % 3), 12, 18, c, INK);
    if (i % 2) disc(g, x - w / 2 + 8 + i * 4, y - 13, 2, INK);
  }
  box(g, x - w / 2, y - 12, w + 6, 12, '#c98058', INK);
  for (const dy of [4, 8]) rect(g, x - w / 2 + 1, y - 12 + dy, w + 4, 1, '#7a4438');
  box(g, x - 4, y - 9, 12, 3, '#5c3040');
}

export function rug(g: G, x: number, y: number, rx: number, ry: number): void {
  for (
    const [k, c] of [[1, '#5c3a8c'], [0.93, '#b79af0'], [0.84, '#8468c0'], [0.6, '#f58fbd'], [0.5, '#8468c0'], [0.26, '#fdf0dc'], [0.18, '#f58fbd']] as const
  ) oval(g, x, y, rx * k, ry * k, c);
}
