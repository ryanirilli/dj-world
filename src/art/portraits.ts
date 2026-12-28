import { disc, oval, rect, type G } from '../ui/pixels';
import { INK } from './people';
import { blend, curve, fill, noise, stroke, type P } from './raster';
import { tone, type Tone } from './wardrobe';

/**
 * People big enough to fill the screen: drawn shapes with an inked edge, light from the left, real faces
 * and hair with strands in it. Every pose is drawn once for each size and kept.
 */


/** Draws in the figure's own units, `u` pixels each, around a point of its own. */
export class Pen {
  readonly line: number;
  constructor(
    readonly g: G,
    readonly x: number,
    readonly y: number,
    readonly u: number,
  ) {
    this.line = Math.max(1, Math.round(u * 0.62));
  }

  private map(points: readonly P[]): P[] {
    return points.map(([x, y]) => [this.x + x * this.u, this.y + y * this.u]);
  }
  /** A filled shape. `edge` false leaves off the ink. */
  shape(points: readonly P[], color: string, edge = true, curved = true): void {
    const p = this.map(points);
    const all = curved ? curve(p, true, 6) : p;
    if (edge) stroke(this.g, [...all, all[0]!], this.line * 2 + (this.line === 1 ? 0 : -1), INK);
    fill(this.g, all, color);
  }
  /** Shapes that share one edge, as if cut from one piece. */
  joined(shapes: readonly (readonly P[])[], color: string): void {
    const all = shapes.map((s) => curve(this.map(s), true, 6));
    for (const s of all) stroke(this.g, [...s, s[0]!], this.line * 2 + (this.line === 1 ? 0 : -1), INK);
    for (const s of all) fill(this.g, s, color);
  }
  stroke(points: readonly P[], wide: number, color: string): void {
    stroke(this.g, curve(this.map(points), false, 8), Math.max(1, wide * this.u), color);
  }
  oval(x: number, y: number, rx: number, ry: number, color: string): void {
    oval(this.g, this.x + x * this.u, this.y + y * this.u, Math.max(1, rx * this.u), Math.max(1, ry * this.u), color);
  }
  dot(x: number, y: number, r: number, color: string): void {
    disc(this.g, this.x + x * this.u, this.y + y * this.u, Math.max(1, r * this.u), color);
  }
  rect(x: number, y: number, w: number, h: number, color: string): void {
    rect(this.g, this.x + x * this.u, this.y + y * this.u, Math.max(1, w * this.u), Math.max(1, h * this.u), color);
  }
  /** Keeps what `draw` does inside a shape. */
  within(points: readonly P[], draw: () => void, curved = true): void {
    // The clip is cut row by row like the shape itself, so its edge stays hard.
    const { g } = this;
    const all = curved ? curve(this.map(points), true, 6) : this.map(points);
    let top = Infinity;
    let bottom = -Infinity;
    for (const [, y] of all) [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
    g.save();
    g.beginPath();
    for (let y = Math.floor(top); y <= bottom; y++) {
      const mid = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < all.length; i++) {
        const [ax, ay] = all[i]!;
        const [bx, by] = all[(i + 1) % all.length]!;
        if (ay <= mid !== by <= mid) xs.push(ax + ((mid - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) g.rect(Math.round(xs[i]!), y, Math.round(xs[i + 1]!) - Math.round(xs[i]!), 1);
    }
    g.clip();
    draw();
    g.restore();
  }
  /**
   * Joins a sleeve to a jacket drawn over it: the sleeve again without its ink, so no line is left between
   * them. `upto` is how much of it, from the shoulder. `print` draws the cloth on it.
   */
  sleeve(points: readonly P[], wide: readonly number[], t: Tone, upto = 1, print?: () => void): void {
    const line = curve(points, false, 8);
    const last = line.length - 1;
    const end = Math.max(2, Math.round(last * upto));
    const down = line[last]![1] > line[last - 1]![1] ? -1 : 1;
    // From `a` to `b` across the sleeve. Light and shade only grow in once it has left the shoulder.
    const strip = (a: number, b: number, grow: boolean): P[] => {
      const edge = (k: number, rim: number) =>
        line.slice(0, end + 1).map(([x, y], i): P => {
          const [ax, ay] = line[Math.max(0, i - 1)]!;
          const [bx, by] = line[Math.min(last, i + 1)]!;
          const n = Math.hypot(bx - ax, by - ay) || 1;
          const at = (i / last) * (wide.length - 1);
          const j = Math.min(wide.length - 2, Math.floor(at));
          const w = wide[j]! + (wide[j + 1]! - wide[j]!) * (at - j);
          const f = grow ? Math.min(1, Math.max(0, (i / last - 0.22) / 0.3)) : 1;
          const off = (rim + (k - rim) * f) * w;
          return [x - ((by - ay) / n) * off, y + ((bx - ax) / n) * off];
        });
      const rim = Math.abs(a) > Math.abs(b) ? a : b;
      return [...edge(a, rim), ...edge(b, rim).reverse()];
    };
    const all = strip(-0.5, 0.5, false);
    fill(this.g, this.map(all), t[1]);
    fill(this.g, this.map(strip(0.2 * down, 0.5 * down, true)), t[2]);
    fill(this.g, this.map(strip(-0.42 * down, -0.28 * down, true)), t[0]);
    if (print) this.within(all, print, false);
  }
  /** An arm or a leg in one piece, `wide` at each point, with its dark side on the right. */
  limb(points: readonly P[], wide: readonly number[], t: Tone, end?: 'hand' | 'fist', thumb: 1 | -1 = 1): void {
    const line = curve(points, false, 8);
    const at = (i: number): number => {
      const f = (i / (line.length - 1)) * (wide.length - 1);
      const k = Math.min(wide.length - 2, Math.floor(f));
      return wide[k]! + (wide[k + 1]! - wide[k]!) * (f - k);
    };
    const side = (from: number, to: number): P[] => {
      const edge = (k: number) =>
        line.map(([x, y], i): P => {
          const [ax, ay] = line[Math.max(0, i - 1)]!;
          const [bx, by] = line[Math.min(line.length - 1, i + 1)]!;
          const n = Math.hypot(bx - ax, by - ay) || 1;
          return [x - ((by - ay) / n) * at(i) * k, y + ((bx - ax) / n) * at(i) * k];
        });
      return [...edge(from), ...edge(to).reverse()];
    };
    const body = side(-0.5, 0.5);
    const [ex, ey] = line[line.length - 1]!;
    const w = wide[wide.length - 1]!;
    const [px, py] = line[line.length - 4] ?? line[0]!;
    const n = Math.hypot(ex - px, ey - py) || 1;
    const [dx, dy] = [(ex - px) / n, (ey - py) / n];
    // A point `a` along the arm and `b` to its right.
    const H = (a: number, b: number): P => [ex + dx * a * w - dy * b * w, ey + dy * a * w + dx * b * w];
    const palm: P[] = end === 'fist' ? [H(-0.3, -0.5), H(0.3, -0.75), H(1.1, -0.7), H(1.4, 0), H(1.1, 0.7), H(0.3, 0.75), H(-0.3, 0.5)] : [H(-0.4, -0.46), H(0.4, -0.72), H(1.4, -0.72), H(2.3, -0.42), H(2.45, 0.1), H(2.1, 0.56), H(1.2, 0.74), H(0.4, 0.68), H(-0.4, 0.46)];
    const digit: P[] = [H(0.1, 0.4 * thumb), H(0.5, 1.05 * thumb), H(1.25, 1.34 * thumb), H(1.45, 1 * thumb), H(0.95, 0.5 * thumb)];
    const p = this.map(body);
    stroke(this.g, [...p, p[0]!], this.line * 2 + (this.line === 1 ? 0 : -1), INK);
    if (end === 'hand') this.joined([palm, digit], t[1]);
    else if (end) this.shape(palm, t[1]);
    fill(this.g, p, t[1]);
    // Light down one side and shade down the other, whichever way it points.
    const down = dy > 0 ? -1 : 1;
    fill(this.g, this.map(side(0.2 * down, 0.5 * down)), t[2]);
    fill(this.g, this.map(side(-0.42 * down, -0.28 * down)), t[0]);
    if (end === 'hand') this.shape([H(0, 0.24 * down), H(0.8, 0.4 * down), H(1.9, 0.3 * down), H(2, 0.5 * down), H(1.2, 0.68 * down), H(0.2, 0.6 * down)], t[2], false);
  }
}

const kept = new Map<string, HTMLCanvasElement>();
/** Draws a figure from its picture, making the picture the first time. (ox, oy) is where its own middle is. */
export function figure(g: G, key: string, x: number, y: number, u: number, [ox, oy, w, h]: readonly [number, number, number, number], draw: (p: Pen) => void): void {
  const name = `${key} ${u.toFixed(3)}`;
  let c = kept.get(name);
  if (!c) {
    // Sizes change with the window, and the old ones are no use after that.
    if (kept.size > 1000) kept.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil(w * u) + 4;
    c.height = Math.ceil(h * u) + 4;
    draw(new Pen(c.getContext('2d')!, Math.round(ox * u) + 2, Math.round(oy * u) + 2, u));
    kept.set(name, c);
  }
  g.drawImage(c, Math.round(x) - Math.round(ox * u) - 2, Math.round(y) - Math.round(oy * u) - 2);
}

export const FLESH = {
  pale: tone('#ffcfae', '#e0987f', '#ffe9d2'),
  tan: tone('#e6a272', '#b9705a', '#ffcb98'),
  brown: tone('#a8683f', '#7a4234', '#d29160'),
  deep: tone('#7a4a38', '#532f34', '#a56d4c'),
};

// ---- Faces ----

export const FACE: P[] = [[-10.4, -4], [-9.4, -11], [0, -15], [9.4, -11], [10.5, -3.5], [9.9, 3.6], [6.8, 9.6], [1.2, 13], [-5.4, 10.6], [-9.5, 4]];

/** The same face with a fuller jaw and a broader chin. */
export const JAW: P[] = [[-10.4, -4], [-9.6, -11], [0, -15], [9.6, -11], [10.6, -3.5], [10.3, 3.8], [8.6, 9.2], [4.6, 13], [0.8, 13.8], [-3.4, 13], [-7.6, 9.4], [-9.9, 3.8]];

interface Look {
  skin: Tone;
  brow: string;
  lip: string;
  iris: string;
  /** A square jaw, heavy brows and no make-up. */
  man?: boolean;
  /** Wears a beard, so no stubble or shade is drawn where it goes. */
  bearded?: boolean;
}
export type Feeling = 'joy' | 'gasp' | 'shout' | 'smile';

/** Eyes, nose, mouth and blush on a head whose middle is at the pen. `open` from 0 to 2 is how wide the mouth is. */
function features(p: Pen, o: Look, feeling: Feeling, open: number, wet = false): void {
  const { skin } = o;
  const { man } = o;
  if (o.bearded) p.shape([[13, -6], [13, 2], [8, 3], [8, -9]], skin[2], false);
  else if (man) {
    // A trace of stubble, then the shade down one side.
    p.shape([[-13, 3], [-8.4, 5.4], [-5.6, 8.6], [-4.4, 5], [0.8, 4], [6, 5], [7, 8.6], [9, 5.4], [14, 3], [14, 18], [-13, 18]], blend(skin[1], '#3a3058', 0.1), false);
    p.shape([[13, -6], [13, 17], [2, 17], [5.6, 13.4], [7.6, 9], [8, 3], [8, -9]], skin[2], false);
  } else p.shape([[10.5, -5], [9.9, 3.6], [6.8, 9.6], [1.2, 13], [-3, 11.8], [2.6, 10], [6.4, 5], [7.6, -2], [8, -9]], skin[2], false);
  p.shape([[-9.4, -5], [-8.6, -9], [-7, -8], [-8, -3], [-8.4, 2]], skin[0], false);
  if (!man) for (const s of [-1, 1]) {
    p.oval(s * 6.4 + 0.5, 4.2, 2.5, 1.4, blend(skin[1], '#f0506a', 0.4));
    p.rect(s * 6.4 - 0.5, 3.6, 0.7, 0.5, blend(skin[1], '#ffd0c8', 0.6));
  }
  // The nose: a lit ridge, its shade and the tip.
  p.stroke([[1.6, -2.4], [2.6, 1.4], [2.9, 3]], 0.9, skin[2]);
  p.stroke([[2.8, 3.4], [1.4, 4], [-0.2, 3.3]], 0.8, blend(skin[2], '#4a1530', 0.35));
  if (man) for (const x of [-1.2, 3.6]) p.dot(x, 3.2, 0.8, skin[2]);
  p.stroke([[0.6, -2], [1, 1.4]], 0.7, skin[0]);

  const wide = feeling === 'gasp';
  for (const s of [-1, 1]) {
    const ex = s * 4.9 + 0.5;
    const ey = -1.2;
    // Brows: up in the middle when it is almost too much.
    if (wet || wide) p.stroke([[ex + s * 2.8, ey - 3.6], [ex + s * 0.4, ey - 5], [ex - s * 2.2, ey - 6]], 1.1, o.brow);
    // A man's are thick, straight and low.
    else if (man) p.stroke([[ex - s * 3, ey - 3.5], [ex + s * 0.8, ey - 4.7], [ex + s * 3.4, ey - 3.5]], 1.6, o.brow);
    else p.stroke([[ex - s * 2.4, ey - 4], [ex + s * 0.4, ey - 5.3], [ex + s * 3, ey - 3.6]], 1.1, o.brow);
    if (wide) {
      p.shape([[ex - 2.9, ey + 0.2], [ex - 1.4, ey - 2.2], [ex + 1.4, ey - 2.2], [ex + 2.9, ey + 0.2], [ex + 1.2, ey + 2.1], [ex - 1.4, ey + 2]], '#fffaf2');
      p.dot(ex + 0.2, ey - 0.1, 1.8, INK);
      p.dot(ex + 0.2, ey, 1.4, o.iris);
      p.dot(ex + 0.2, ey, 0.75, INK);
      p.rect(ex - 0.9, ey - 1.4, 1, 1, '#ffffff');
      p.rect(ex + 0.8, ey + 0.6, 0.6, 0.6, '#ffffff');
      p.stroke([[ex - s * 2.6, ey - 0.6], [ex, ey - 2.6], [ex + s * 3.2, ey - 0.6]], 1.1, INK);
    } else {
      if (!man) p.stroke([[ex - s * 2.8, ey - 1.6], [ex, ey - 2.9], [ex + s * 3, ey - 1.2]], 0.7, blend(skin[2], o.lip, 0.35));
      p.stroke([[ex - 2.8, ey + 1], [ex - 1.4, ey - 1], [ex, ey - 1.5], [ex + 1.4, ey - 1], [ex + 2.8, ey + 1]], 1.15, INK);
      p.stroke([[ex - 1.6, ey + 1.4], [ex, ey + 0.8], [ex + 1.6, ey + 1.4]], 0.5, skin[2]);
    }
    // Lashes.
    if (!man) for (const [a, b] of [[2.7, 0.9], [1.7, 1.5]] as const) p.stroke([[ex + s * a, ey - (wide ? 1.2 : 0.2) - (a < 2 ? 0.8 : 0)], [ex + s * (a + 0.9), ey - (wide ? 1.2 : 0.2) - b - (a < 2 ? 0.8 : 0)]], 0.55, INK);
  }

  mouth(p, o, feeling, open);
}

function mouth(p: Pen, o: Look, feeling: Feeling, open: number): void {
  const drop = open * 0.9;
  if (feeling === 'gasp') {
    // Both lips pulled together, too full to speak.
    const m: P[] = [[-1.8, 6.4], [0.8, 5.7], [3.4, 6.4], [3.9, 8.2], [2.6, 9.7 + drop * 0.4], [0.8, 10.2 + drop * 0.4], [-1.2, 9.7 + drop * 0.4], [-2.3, 8.2]];
    p.shape(m, '#5a1436', false);
    p.within(m, () => {
      p.rect(-3, 5, 8, 1.9, '#fffaf2');
      p.oval(0.8, 10.4 + drop * 0.4, 2, 1.4, '#f0607a');
    });
    p.stroke([...m, m[0]!], 0.8, o.lip);
    return;
  }
  const w = feeling === 'smile' ? 0.8 : 1;
  const m: P[] = [[-5 * w + 0.6, 5.3], [-2, 6], [0.8, 6.2], [3.6, 6], [6 * w + 0.2, 5.1], [5 * w, 8 + drop * 0.7], [2.8, 9.6 + drop], [0.4, 10 + drop], [-2, 9.4 + drop], [-4 * w, 7.8 + drop * 0.6]];
  p.shape(m, '#5a1436', false);
  p.within(m, () => {
    p.oval(1, 10.6 + drop, 3.2, 2.1, '#f0607a');
    p.oval(0.6, 10 + drop, 1.6, 0.8, '#ff96a4');
  });
  p.stroke([...m, m[0]!], 0.8, o.lip);
  // The teeth go on last as one clean row, so the lip never chips them, however small the face is.
  p.rect(-3.2 * w, 6.6, 8.2 * w, 1.5, '#fffaf2');
  if (p.u > 1.8) p.rect(-3.2 * w, 7.7, 8.2 * w, 0.4, '#d9c8d8');
}

export const ears = (p: Pen, skin: Tone): void => {
  for (const s of [-1, 1]) {
    p.shape([[s * 9.6, -3.6], [s * 11.6, -4], [s * 12.4, -1.4], [s * 11.4, 2], [s * 9.4, 2.6]], s < 0 ? skin[1] : skin[2]);
    p.stroke([[s * 10.6, -2.4], [s * 11.2, -0.8], [s * 10.4, 0.6]], 0.6, s < 0 ? skin[2] : blend(skin[2], INK, 0.4));
  }
};
export const hoops = (p: Pen, c: string): void => {
  for (const s of [-1, 1]) {
    p.dot(s * 11.4, 5.4, 2.6, INK);
    p.dot(s * 11.4, 5.4, 2, c);
    p.dot(s * 11.4, 5.4, 1.1, blend(c, INK, 0.75));
  }
};
/** Locks that follow the hair, darker and lighter by turns. */
export const locks = (p: Pen, lines: readonly (readonly P[])[], t: Tone, wide = 0.6): void => lines.forEach((l, i) => p.stroke(l, wide, i % 3 === 2 ? t[0] : t[2]));

/** Round shades with the sunset in them. */
export function shades(p: Pen, glass: string, glow: string): void {
  for (const s of [-1, 1]) {
    p.dot(s * 4.9 + 0.5, -1.2, 4.2, INK);
    p.dot(s * 4.9 + 0.5, -1.2, 3.4, glass);
    p.within([[s * 4.9 - 3, -1], [s * 4.9 + 0.5, -4.6], [s * 4.9 + 4, -1], [s * 4.9 + 0.5, 2.2]], () => p.rect(s * 4.9 - 3.4, -4.6, 8, 2.8, glow));
    p.stroke([[s * 4.9 - 1.6, -2.2], [s * 4.9 + 0.2, -3.8]], 0.8, '#fff4dc');
    p.stroke([[s * 9 + 0.4, -1.8], [s * 11, -2.2]], 0.8, INK);
  }
  p.stroke([[-0.8, -1.8], [1.6, -1.8]], 0.8, INK);
}

/** A band with flowers in the hair. */
function blossoms(p: Pen): void {
  p.stroke([[-11.4, -9.4], [-6, -13.2], [0, -14.4], [6, -13.2], [11.6, -9.4]], 2.6, INK);
  p.stroke([[-11.2, -9.4], [-6, -13.2], [0, -14.4], [6, -13.2], [11.4, -9.4]], 1.6, '#ffd63d');
  for (const [fx, fy, c] of [[-8.6, -12.4, '#fff4dc'], [-4.4, -14.8, '#ff77a8'], [0.2, -15.6, '#fff4dc'], [4.8, -14.8, '#8fd8ff'], [9, -12.4, '#fff4dc']] as const) {
    p.dot(fx, fy, 2.4, INK);
    for (let k = 0; k < 5; k++) p.dot(fx + Math.cos(k * 1.257) * 1.1, fy + Math.sin(k * 1.257) * 1.1, 0.9, c);
    p.dot(fx, fy, 0.7, '#ff9a3c');
  }
}

const NECK: P[] = [[-4.6, 7], [4.8, 7], [5, 16], [8, 19], [-8, 19], [-4.8, 16]];
export const neck = (p: Pen, skin: Tone): void => {
  p.shape(NECK, skin[1], false);
  p.stroke([[-4.9, 8], [-5.1, 15.4], [-7.6, 18]], 0.62, INK);
  p.stroke([[5.1, 8], [5.3, 15.4], [7.8, 18]], 0.62, INK);
  p.within(NECK, () => p.shape([[-6, 8], [6, 8], [6, 15], [2, 17], [-5, 13]], skin[2], false));
};

// ---- The two on the festival field ----

const AUBURN = tone('#9a4638', '#5e2438', '#e08a5a');
export const JEANS = tone('#4a72c4', '#2c4488', '#8fb4ee');
const BLUSH = tone('#ff7fae', '#c44a8a', '#ffc0d4');
const TEAL = tone('#2fae9e', '#1b6f7a', '#7ce0c4');
const GIRL: Look = { skin: FLESH.tan, brow: AUBURN[2], lip: '#d83a5a', iris: '#5a9a5c' };

/** She sits on a friend's shoulders with both arms up. The pen is where she sits; `lean` goes from -4 to 4. */
export function drawPair(g: G, x: number, y: number, u: number, lean: number, open: number): void {
  figure(g, `pair ${lean} ${open}`, x, y, u, [42, 92, 84, 150], (p) => {
    const t = lean;
    const head = new Pen(p.g, p.x + t * 0.9 * u, p.y - 49 * u, u);
    // Her hair flies out behind her.
    const back: P[] = [[-10, -12], [0, -17], [10, -12], [14, -2], [15, 9], [17 - t, 21], [11 - t, 27], [4, 24], [-4, 24], [-11 - t, 27], [-17 - t, 20], [-15, 8], [-14, -2]];
    head.shape(back, AUBURN[1]);
    head.within(back, () => {
      head.shape([[9, -10], [15, 0], [18, 22], [9, 28], [10, 8]], AUBURN[2], false);
      locks(head, [[[-13, 0], [-14, 12], [-11 - t, 24]], [[-11, 4], [-10, 14], [-6, 24]], [[-14, 6], [-15.5, 14], [-14 - t, 22]], [[12, 0], [13, 12], [11 - t, 24]], [[14, 6], [15, 14], [15 - t, 22]]], AUBURN);
    });
    // Arms, each one piece from the shoulder to the hand.
    p.limb([[-8, -27], [-15, -39], [-21 + t * 1.6, -66]], [7.6, 6.4, 4.6], GIRL.skin, 'hand', 1);
    p.limb([[9, -27], [16, -39], [22 + t * 1.6, -68]], [7.6, 6.4, 4.6], GIRL.skin, 'hand', -1);
    // Bracelets from every summer.
    for (const s of [-1, 1]) for (const [k, c] of [[0, '#ffd63d'], [1, '#35e8c8'], [2, '#ff77a8']] as const) {
      const bx = s * 20.2 + t * 1.45 - s * k * 0.35;
      p.stroke([[bx - 2.1, -62 + k * 1.7], [bx + 2.1, -62 + k * 1.7 + s * -0.6]], 1, c);
    }
    const waist = new Pen(p.g, p.x, p.y, u);
    waist.shape([[-9, -6], [-8.4, -16], [8.6, -16], [9.4, -6], [9, 14], [-9, 14]], GIRL.skin[1]);
    waist.shape([[5, -16], [8.6, -16], [9.4, -6], [9, 3], [6, 3], [6.6, -7]], GIRL.skin[2], false);
    waist.stroke([[0.4, -7], [0.6, -5.8]], 0.8, GIRL.skin[2]);
    neck(new Pen(p.g, head.x - t * 0.2 * u, head.y, u), GIRL.skin);
    // A knotted top.
    const top: P[] = [[-11, -27], [-6, -32], [-3.6, -27], [0, -25.4], [3.8, -27], [6.4, -32], [11.4, -27], [10.2, -20], [10, -14], [2.4, -12.6], [0, -10], [-2.2, -12.6], [-9.6, -14], [-9.8, -20]].map(([a, b]) => [a! + t * 0.35 * (-b! / 30), b!] as P);
    p.shape(top, BLUSH[1]);
    p.within(top, () => {
      p.shape([[5, -32], [12, -28], [11, -13], [4, -12], [7, -20]], BLUSH[2], false);
      p.stroke([[-9, -26], [-8.4, -20], [-8.4, -15]], 1.2, BLUSH[0]);
      p.stroke([[-6, -15], [-1, -18]], 0.7, BLUSH[2]);
      p.stroke([[6, -15], [1.4, -18]], 0.7, blend(BLUSH[2], INK, 0.3));
      for (const [sx, sy] of [[-5, -23], [1, -21], [5, -24], [-2, -17], [6.5, -18]] as const) p.dot(sx, sy, 0.8, '#fff4dc');
    });
    p.stroke([[-5.4, -30.6], [-2, -26.6], [0.6, -25.8], [3, -26.8], [5.8, -30.6]], 0.6, '#ffd63d');
    p.dot(0.6 + t * 0.2, -24.8, 1.1, '#ffd63d');

    ears(head, GIRL.skin);
    head.shape(FACE, GIRL.skin[1]);
    head.within(FACE, () => features(head, GIRL, 'joy', open));
    hoops(head, '#ffd63d');
    // Her fringe parts in the middle, under a band with flowers.
    const fringe: readonly P[][] = [[[0, -15.6], [-7, -14.6], [-11.6, -9], [-12.4, 0], [-11, 6], [-10.2, 0], [-8.6, -5.4], [-4, -8.8], [0.6, -11.6]], [[0, -15.6], [7, -14.6], [11.8, -9], [12.6, 0], [11.2, 6], [10.4, 0], [8.8, -5.4], [4.6, -8.8], [0.4, -11.6]]];
    head.joined(fringe, AUBURN[1]);
    locks(head, [[[-1, -13.6], [-7, -11], [-10.6, -4]], [[2, -13.4], [8, -10.6], [11, -4]], [[-2, -14.4], [-8, -12.4], [-11.4, -5]], [[-10.8, -3], [-11.4, 3]], [[11, -3], [11.6, 3]]], AUBURN);
    blossoms(head);

    // The friend below: shoulders first, then her legs over them, then the head in front of her.
    // The shoulders sit well under his chin, so there is a neck between the two.
    const low = new Pen(p.g, p.x, p.y + 11 * u, u);
    const sit = [[-31, 90], [-31, 50], [-30, 24], [-27, 12], [-18, 6], [-7, 3], [7, 3], [18, 6], [27, 12], [30, 24], [31, 50], [31, 90]] as P[];
    low.shape(sit, TEAL[1]);
    low.within(sit, () => {
      low.shape([[22, 6], [33, 14], [33, 90], [23, 90], [25, 30]], TEAL[2], false);
      low.stroke([[-28.4, 60], [-27.6, 26], [-24, 14]], 1.6, TEAL[0]);
      low.stroke([[-22, 60], [-22.6, 38], [-24, 30]], 0.8, TEAL[2]);
      // A big print on the front.
      low.dot(0, 32, 9, '#ffd63d');
      for (let k = 0; k < 4; k++) low.rect(-10, 33 + k * 2.4, 20, 0.7 + k * 0.3, TEAL[1]);
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI;
        low.stroke([[Math.cos(a) * 10.6, 32 + Math.sin(a) * 10.6], [Math.cos(a) * 13, 32 + Math.sin(a) * 13]], 0.9, '#ff9a3c');
      }
    });
    for (const s of [-1, 1]) {
      const leg: P[] = [[s * 4, -6], [s * 12.6, 1.6], [s * 17.6, 13], [s * 17, 30]];
      // Legs hang down, so their light side is worked out by hand.
      low.limb(leg, [12, 12.4, 10.6, 8.6], s < 0 ? JEANS : [JEANS[0], blend(JEANS[1], JEANS[2], 0.25), JEANS[2]]);
      low.stroke([[s * 12, 6.4], [s * 15.4, 13]], 0.6, JEANS[2]);
      low.stroke([[s * 14.6, 10.4], [s * 19.6, 11.6]], 0.6, JEANS[2]);
      low.rect(s * 17 - 4.4, 28, 8.8, 2.2, JEANS[0]);
      // Socks and trainers.
      low.shape([[s * 17 - 3.2, 30], [s * 17 + 3.2, 30], [s * 17 + 3.2, 33.6], [s * 17 - 3.2, 33.6]], '#fff4dc');
      const shoe: P[] = [[s * 17 - 4, 32.6], [s * 17 + 4, 32.6], [s * 18 + 5, 37], [s * 18 + 4.6, 40.4], [s * 18 - 4.6, 40.4], [s * 18 - 5, 37]];
      low.shape(shoe, '#fff4dc');
      low.rect(s * 18 - 4.6, 38.4, 9.4, 1.8, '#e8475a');
      for (const d of [34.4, 36]) low.rect(s * 17.6 - 1.8, d, 3.6, 0.7, '#8f82b4');
    }
    low.shape([[-9, -8], [-9, -16], [9, -16], [9, -8], [5, -3], [-5, -3]], JEANS[1]);
    low.stroke([[-8.4, -15], [8.4, -15]], 1.6, '#8c503e');
    low.dot(0, -15, 1.3, '#ffd63d');

    const pal = new Pen(p.g, p.x, p.y, u);
    const HAIR = tone('#38243c', '#1e1430', '#6a4a5c');
    const look: Look = { skin: FLESH.brown, brow: HAIR[2], lip: '#9a3a44', iris: '#6a4030', man: true, bearded: true };
    neck(pal, look.skin);
    ears(pal, look.skin);
    pal.shape(JAW, look.skin[1]);
    pal.within(JAW, () => {
      // A short beard round a big smile.
      pal.shape([[-11, 0], [-8.8, 3], [-6.4, 5.4], [-3.4, 4.2], [0.8, 3.8], [5, 4.2], [7.4, 5], [9, 2.6], [11, 0], [11, 16], [-11, 16]], HAIR[1], false);
      features(pal, look, 'joy', Math.max(0, open - 1));
      pal.stroke([[-3.4, 4.9], [0.8, 4.4], [5, 4.8]], 0.9, HAIR[1]);
    });
    shades(pal, '#ff7a4a', '#ffc24a');
    // Tight curls on top.
    const crop: P[] = [[-11, -4], [-11.6, -10], [-8, -15.6], [0, -18], [8, -15.6], [11.8, -10], [11, -4], [9.4, -8.4], [4, -10.4], [-4, -10.4], [-9.4, -8.4]];
    pal.shape(crop, HAIR[1]);
    pal.within(crop, () => {
      for (let i = 0; i < 46; i++) pal.dot(-11 + noise(i) * 22, -17.4 + noise(i + 70) * 11, 0.7, i % 3 ? HAIR[2] : HAIR[0]);
    });
  });
}

// ---- Tears of joy ----

const LILAC = tone('#b565dc', '#6e35a4', '#ecb4ff');
const GOLD = tone('#ffc53d', '#d9822f', '#ffeb9a');
const CRY: Look = { skin: FLESH.pale, brow: '#7a3a9c', lip: '#e0405e', iris: '#3aa0c8' };

/** Someone overcome, from the waist up. The pen is the middle of the face, in units half as big as the pair's. */
export function drawTears(g: G, x: number, y: number, u: number, gasp: boolean, open: number, lift: number): void {
  const k = 2.05;
  figure(g, `tears ${gasp} ${open} ${lift}`, x, y, u, [42, 52, 84, 150], (p) => {
    const head = new Pen(p.g, p.x, p.y, u * k);
    // Hair down the back, then two buns.
    const back: P[] = [[-11, -12], [0, -17], [11, -12], [14, -2], [14.6, 9], [16, 19], [9, 22], [-9, 22], [-16, 19], [-14.6, 9], [-14, -2]];
    head.shape(back, LILAC[1]);
    head.within(back, () => {
      head.shape([[8, 0], [16, -4], [18, 22], [6, 24]], LILAC[2], false);
      locks(head, [[[-12.6, 0], [-13, 10], [-14, 19]], [[-11, 6], [-11.4, 13], [-11, 21]], [[-13.6, 4], [-14.4, 12], [-15, 18]], [[12.4, 2], [12.8, 12], [13, 20]], [[14, 4], [14.8, 14], [15, 18]]], LILAC, 0.45);
    });
    for (const s of [-1, 1]) {
      const bx = s * 9.6;
      const bun: P[] = [[bx - 5.6, -17], [bx - 4, -21.6], [bx, -23.2], [bx + 4, -21.6], [bx + 5.6, -17], [bx + 3.6, -13.4], [bx - 3.6, -13.4]];
      head.shape(bun, LILAC[1]);
      head.within(bun, () => {
        head.shape([[bx + 2, -23], [bx + 7, -17], [bx + 3, -12], [bx + 2.6, -17]], LILAC[2], false);
        for (const [r, c] of [[3.6, LILAC[2]], [2.9, LILAC[1]], [1.7, LILAC[2]], [1.1, LILAC[1]]] as const) head.dot(bx - 0.2, -18, r, c);
        head.stroke([[bx - 3.8, -19.4], [bx - 1.6, -21.8], [bx + 0.8, -22]], 0.7, LILAC[0]);
      });
      head.stroke([[bx - 3.4, -13.8], [bx, -13], [bx + 3.4, -13.8]], 1.2, '#35e8c8');
    }
    // Shoulders and a top with thin straps.
    const { skin } = CRY;
    const body: P[] = [[-17, 90], [-17, 50], [-18.6, 24], [-14, 18.4], [-6, 16], [6, 16], [14, 18.4], [18.8, 24], [17, 50], [17, 90]];
    head.shape(body, skin[1]);
    head.within(body, () => {
      head.shape([[11, 16], [20, 22], [18, 60], [13, 60], [15, 28]], skin[2], false);
      for (const s of [-1, 1]) head.stroke([[s * 9.6, 20.4], [s * 5, 21.4], [s * 1.6, 22.8]], 0.5, skin[2]);
    });
    neck(head, skin);
    for (const s of [-1, 1]) head.stroke([[s * 9.6, 30], [s * 8.8, 18]], 1.6, INK);
    for (const s of [-1, 1]) head.stroke([[s * 9.6, 30], [s * 8.8, 17.8]], 0.9, GOLD[s < 0 ? 0 : 2]);
    const vest: P[] = [[-11.6, 90], [-11.8, 50], [-12.6, 32], [-11, 27.4], [-5, 29], [0, 30], [5, 29], [11, 27.4], [12.8, 32], [11.8, 50], [11.6, 90]];
    head.shape(vest, GOLD[1]);
    head.within(vest, () => {
      head.shape([[8, 27], [14, 28], [13, 60], [8.6, 60], [10, 38]], GOLD[2], false);
      for (let j = 0; j < 12; j++) for (let i = -3; i <= 3; i++) head.dot(i * 3.8 + (j % 2) * 1.9, 32 + j * 3.4, 0.8, j % 2 ? '#fff4dc' : '#ff77a8');
    });
    head.stroke([[-5.6, 17.6], [-2.4, 22], [0.4, 23.4], [3.2, 22], [6, 17.6]], 0.45, '#ffd63d');
    head.dot(0.4, 24.2, 1.1, '#35e8c8');
    head.rect(0, 23.6, 0.5, 0.5, '#ffffff');

    ears(head, skin);
    head.shape(FACE, skin[1]);
    head.within(FACE, () => {
      features(head, CRY, gasp ? 'gasp' : 'joy', open, true);
    });
    hoops(head, '#ffd63d');
    const fringe: P[] = [[-11.4, -4], [-12.4, -10], [-8, -16], [0, -18], [8.4, -16], [12.6, -10], [11.6, -3], [10, -7.4], [6.4, -10.4], [1, -11.2], [-3, -9.6], [-7, -6.6], [-10, -5.4]];
    head.shape(fringe, LILAC[1]);
    head.within(fringe, () => {
      head.shape([[6, -18], [14, -12], [12, -2], [9, -8], [4, -11]], LILAC[2], false);
      locks(head, [[[3, -16.4], [-3, -13.4], [-9.4, -6]], [[4, -15], [-1, -12.4], [-5.4, -8.4]], [[1, -17], [-6, -14.4], [-11, -7.4]], [[4.4, -16.4], [8.6, -13], [11, -6]], [[4.6, -14.4], [7.6, -12], [9.6, -8.4]]], LILAC, 0.45);
      head.stroke([[-9.4, -12.6], [-5, -15.4], [0.4, -16.4]], 0.9, LILAC[0]);
    });
    for (const s of [-1, 1]) {
      const lock: P[] = [[s * 10.4, -7], [s * 12.4, -5], [s * 13, 4], [s * 12, 12], [s * 13.4, 16], [s * 10.6, 13], [s * 10.8, 4]];
      head.shape(lock, s < 0 ? LILAC[1] : LILAC[2]);
      head.stroke([[s * 11.6, -4], [s * 12, 4], [s * 11.4, 11]], 0.4, s < 0 ? LILAC[0] : LILAC[1]);
    }
    // Hands up by her face, arms in one piece.
    for (const s of [-1, 1]) {
      p.limb([[s * 41, 150], [s * 38, 70], [s * 33, 30 - lift]], [14, 11.4, 8.4], skin, 'hand', s < 0 ? 1 : -1);
      for (const [i, c] of (['#ff77a8', '#35e8c8', '#ffd63d'] as const).entries()) p.stroke([[s * 33.8 - 3.9, 37 - lift + i * 3], [s * 33.8 + 3.9, 37.4 - lift + i * 3]], 1.5, c);
    }
  });
}

// ---- From behind ----

export type Cut = 'bald' | 'mohawk' | 'curls' | 'plain' | 'dreads' | 'mullet' | 'bob' | 'afro' | 'buns' | 'bun' | 'long' | 'spikes' | 'cap' | 'braids' | 'fade';
interface Back {
  skin: Tone;
  hair: Tone;
  cut: Cut;
  top: Tone;
  wear: 'tee' | 'stripes' | 'hoodie' | 'vest' | 'jacket';
}
export const BACKS: Back[] = [
  { skin: FLESH.tan, hair: tone('#f4c04e', '#b06a34', '#fff0a4'), cut: 'long', top: tone('#e8475a'), wear: 'vest' },
  { skin: FLESH.deep, hair: tone('#38243c', '#1e1430', '#7a5468'), cut: 'afro', top: tone('#f2b53c'), wear: 'jacket' },
  { skin: FLESH.pale, hair: tone('#e8603c', '#a02c3c', '#ffac6a'), cut: 'bun', top: tone('#2f9c8a'), wear: 'stripes' },
  { skin: FLESH.brown, hair: tone('#3a2438', '#1e1430', '#6a4a60'), cut: 'braids', top: tone('#fdf0dc', '#b7a6c8'), wear: 'tee' },
  { skin: FLESH.tan, hair: tone('#4ad0dc', '#2a7ca8', '#c0fff4'), cut: 'spikes', top: tone('#f58fbd'), wear: 'hoodie' },
  { skin: FLESH.pale, hair: tone('#7a4a34', '#472838', '#b9804e'), cut: 'cap', top: tone('#6a5ad0'), wear: 'tee' },
  { skin: FLESH.deep, hair: tone('#2e2238', '#17102a', '#5c4a64'), cut: 'fade', top: tone('#8fd08a'), wear: 'jacket' },
  { skin: FLESH.brown, hair: tone('#ff9ac4', '#c04a94', '#ffdcec'), cut: 'bob', top: tone('#4a7ac8'), wear: 'stripes' },
];

/** A round bun, wound up. */
export function knot(p: Pen, x: number, y: number, hair: Tone): void {
  p.dot(x, y, 6.2, INK);
  p.dot(x, y, 5.3, hair[1]);
  p.within([[x + 1, y - 6], [x + 7, y - 6], [x + 7, y + 6], [x + 1, y + 6]], () => p.dot(x, y, 5.3, hair[2]));
  p.dot(x + 0.2, y + 0.2, 2.8, blend(hair[1], hair[2], 0.6));
  p.stroke([[x - 2.6, y + 0.4], [x, y + 2.4], [x + 2.6, y], [x + 0.4, y - 2.2], [x - 1, y]], 0.6, hair[2]);
  p.stroke([[x - 3.8, y - 1], [x - 2, y - 3.6], [x + 0.6, y - 4]], 0.9, hair[0]);
}

/** A plait hanging down from (x, y), tied at the end. */
export function plait(p: Pen, x: number, y: number, hair: Tone): void {
  p.shape([[x - 3, y], [x + 3, y], [x + 3, y + 20], [x, y + 25], [x - 3, y + 20]], hair[1]);
  for (let d = y + 2; d < y + 21; d += 3.4) {
    p.stroke([[x - 2.6, d], [x, d + 2], [x + 2.6, d]], 0.7, hair[2]);
    p.stroke([[x - 2, d + 1.4], [x - 0.6, d + 2.6]], 0.5, hair[0]);
  }
  p.stroke([[x - 2.4, y + 20], [x + 2.4, y + 20]], 1.4, '#ff77a8');
}

/** One thick lock, with rings of shade round it. */
export function rope(p: Pen, line: readonly P[], hair: Tone): void {
  p.stroke(line, 4, INK);
  p.stroke(line, 2.8, hair[1]);
  const all = curve(line, false, 7);
  for (let i = 1; i < all.length - 1; i += 2) p.stroke([[all[i]![0] - 1.1, all[i]![1] - 0.3], [all[i]![0] + 1.1, all[i]![1] + 0.5]], 0.7, hair[2]);
  p.stroke(line.slice(0, 2).map(([x, y]): P => [x - 0.8, y]), 0.6, hair[0]);
}

const RED = tone('#e8475a', '#a92c5a', '#ff9a94');
/** A cap from behind. */
export function domeBack(p: Pen, hair: Tone, hat: Tone = RED): void {
  const dome: P[] = [[-11.6, -3], [-11, -10.4], [-6, -16], [0, -17.6], [6, -16], [11.2, -10.4], [11.8, -3], [0, -1.4]];
  p.shape(dome, hat[1]);
  p.within(dome, () => {
    p.shape([[5, -18], [13, -12], [12, 0], [6, 0], [8, -8]], hat[2], false);
    p.stroke([[0, -18], [0.4, -10], [0, -1]], 0.6, hat[2]);
    p.stroke([[-8.6, -9], [-5.6, -13.4], [-2, -15.4]], 1.2, hat[0]);
  });
  p.shape([[-4, -5], [4, -5], [3.4, -1.8], [-3.4, -1.8]], blend(hair[1], INK, 0.3));
  p.dot(0, -17.6, 1.2, hat[0]);
}

export const TATTOO = '#34407c';
export function backOfHead(p: Pen, { hair, cut, skin, tattoo }: Pick<Back, 'hair' | 'cut' | 'skin'> & { tattoo?: boolean }): void {
  const strands = (n: number, from: number, to: number, wide: number) => {
    for (let i = 0; i < n; i++) {
      const v = (i / (n - 1)) * 2 - 1;
      p.stroke([[v * 2, -14.4], [v * wide * 0.92, from], [v * wide, to - noise(i) * 3]], 0.55, i % 3 === 1 ? hair[0] : hair[2]);
    }
  };
  const mass = (points: P[], inside: () => void) => {
    p.shape(points, hair[1]);
    p.within(points, () => {
      p.shape([[6, -16], [16, -10], [18, 30], [8, 30], [9.6, 4]], hair[2], false);
      inside();
      // Light across the crown.
      p.stroke([[-8.4, -7], [-5.6, -11.4], [-1, -13.4]], 1.3, hair[0]);
    });
  };
  if (cut !== 'long' && cut !== 'bob') ears(p, [skin[0], skin[1], skin[2]]);
  if (cut === 'long') mass([[-10.6, -8], [-6, -14.4], [0, -16], [6, -14.4], [10.8, -8], [12, 4], [13, 17], [10, 25], [3, 27], [-4, 26], [-11, 25], [-13, 16], [-12, 4]], () => strands(9, 4, 25, 12));
  else if (cut === 'bob') mass([[-10.8, -8], [-6, -14.6], [0, -16.2], [6, -14.6], [11, -8], [13, 3], [13, 11], [7, 12.4], [0, 11.4], [-7, 12.4], [-13, 11], [-13, 3]], () => strands(9, 0, 12, 12.4));
  else if (cut === 'afro') {
    const round: P[] = [[-12, 5], [-15.6, -3], [-14, -12], [-7.6, -18.6], [0, -20.4], [7.8, -18.6], [14.2, -12], [15.8, -3], [12.2, 5], [6, 8.6], [-6, 8.6]];
    p.shape(round, hair[1]);
    p.within(round, () => {
      p.shape([[6, -20], [17, -10], [16, 8], [5, 10], [11, -4]], hair[2], false);
      for (let i = 0; i < 90; i++) {
        const cx = -15 + noise(i) * 30;
        const cy = -20 + noise(i + 200) * 28;
        p.dot(cx, cy, 0.8, cx + cy < -14 ? hair[0] : hair[2]);
      }
    });
  } else {
    const skull: P[] = [[-10.6, -6], [-6, -14], [0, -16], [6, -14], [10.8, -6], [10, 4], [6, 9], [0, 10], [-6, 9], [-10, 4]];
    if (cut === 'bald' || cut === 'mohawk') {
      p.shape(skull, skin[1]);
      p.within(skull, () => {
        p.shape([[5, -16], [13, -10], [12, 10], [4, 11], [7.6, -2]], skin[2], false);
        if (cut === 'mohawk') for (let i = 0; i < 60; i++) p.rect(-10 + noise(i) * 20, -13 + noise(i + 100) * 17, 0.6, 0.6, blend(skin[2], INK, 0.35));
        else p.stroke([[-7.4, -7], [-5, -11.6], [-1.4, -13.4]], 1.3, skin[0]);
        if (tattoo) {
          // An eye that watches your back.
          p.stroke([[-5, -3], [0, -6.6], [5, -3], [0, 0], [-5, -3]], 0.8, TATTOO);
          p.dot(0, -3.2, 1.6, TATTOO);
          for (const k of [-3.4, 0, 3.4]) p.stroke([[k, 1.6], [k * 1.2, 4]], 0.7, TATTOO);
        }
        p.stroke([[-4, 7.4], [0, 8], [4, 7.4]], 0.7, blend(skin[2], INK, 0.25));
      });
      if (cut === 'mohawk') {
        const strip: P[] = [[-3, 9], [-4, -4], [-5.6, -14], [-8, -22], [-3.6, -20.6], [-2.8, -27], [0.4, -22], [3.4, -27], [4.2, -20.6], [8.4, -22.4], [5.8, -14], [4.2, -4], [3, 9], [0, 11]];
        p.shape(strip, hair[1], true, false);
        p.shape([[2, -22], [7, -20], [5.4, -13], [3.8, -4], [2.4, 9], [0.8, 8]], hair[2], false, false);
        for (const [a, b] of [[[-6.4, -20], [-1.6, -4]], [[-2.4, -24], [-0.6, -8]], [[-3, -8], [-1.6, 6]]] as const) p.stroke([a, b], 0.8, hair[0]);
      }
    } else if (cut === 'curls') {
      const mop: P[] = [[-11.4, 1], [-13.8, -5], [-13.4, -12], [-9, -17.6], [-3, -19], [3, -19.4], [9.4, -17.6], [13.8, -12], [14, -5], [11.6, 1], [8, 5.6], [3, 4.6], [-3, 5.6], [-8, 4.6]];
      mass(mop, () => {
        for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) {
          const [cx, cy] = [i * 5.4 + (j % 2) * 2.7, -14 + j * 5.2];
          p.stroke([[cx - 2.2, cy + 0.6], [cx - 0.6, cy + 2.2], [cx + 1.8, cy + 1.4], [cx + 2.2, cy - 0.6]], 0.8, hair[2]);
        }
      });
    } else if (cut === 'mullet') mass([[-10.6, -8], [-6, -14.6], [0, -16.2], [6, -14.6], [10.8, -8], [10.6, 3], [11.4, 12], [9, 19], [5, 16.6], [2, 21], [-2, 17], [-5, 20.4], [-8.6, 17], [-11.2, 11], [-10.4, 3]], () => strands(8, 2, 18, 9.4));
    else if (cut === 'fade') {
      p.shape(skull, blend(skin[1], hair[1], 0.55));
      p.within(skull, () => {
        for (let i = 0; i < 70; i++) p.rect(-10 + noise(i) * 20, -4 + noise(i + 100) * 12, 0.5, 0.5, hair[1]);
        p.shape([[-13, -4], [-8, -18], [8, -18], [13, -4], [7, -3], [0, -1.6], [-7, -3]], hair[1], false);
        for (let i = 0; i < 40; i++) p.dot(-9 + noise(i + 5) * 18, -15 + noise(i + 60) * 11, 0.7, i % 4 ? hair[2] : hair[0]);
      });
    } else if (cut === 'spikes') {
      const s: P[] = [[-10.8, 2], [-14, -6], [-10.8, -8], [-13.6, -15], [-7.6, -13.6], [-7, -21], [-1.4, -16], [2, -22.4], [5, -15.4], [11.4, -19], [10.2, -11], [15, -8], [11, -4], [11, 3], [6, 8.6], [0, 7.4], [-6, 8.6]];
      p.shape(s, hair[1], true, false);
      const all = s;
      p.shape([[6, -14], [14, -9], [11, 3], [6, 8], [7, -4]], hair[2], false);
      for (const [a, b] of [[1, [-6, -4]], [3, [-5, -7]], [5, [-3, -8]], [7, [1, -8]], [9, [5, -7]], [11, [6, -4]]] as const) p.stroke([all[a]!, b as unknown as P], 0.7, a < 6 ? hair[0] : hair[2]);
      for (let i = 0; i < 6; i++) p.stroke([[-6 + i * 2.4, 0], [-6.4 + i * 2.5, 7]], 0.6, hair[2]);
    } else mass(skull, () => strands(7, -2, 10, 9.6));
    if (cut === 'buns') for (const s of [-1, 1]) knot(p, s * 8.6, -15.6, hair);
    if (cut === 'bun') {
      const bun: P[] = [[-6.4, -17], [-4, -22.4], [1, -24], [5.6, -21.4], [6.6, -16.6], [3, -13.4], [-3.4, -13.4]];
      p.shape(bun, hair[1]);
      p.within(bun, () => {
        p.shape([[2, -24], [8, -19], [5, -12], [3, -17]], hair[2], false);
        p.stroke([[-4.6, -17], [-1, -21], [3, -20], [2, -16.4], [-1.4, -16.8]], 0.7, hair[2]);
        p.stroke([[-4.2, -19.6], [-1, -22.4]], 0.9, hair[0]);
      });
      p.stroke([[-3.6, -13.4], [0, -12.6], [3.4, -13.4]], 1.2, '#ffd63d');
      for (const s of [-1, 1]) p.stroke([[s * 7.4, 6], [s * 8, 10], [s * 7, 12]], 0.5, hair[1]);
    }
    if (cut === 'braids') for (const s of [-1, 1]) plait(p, s * 7.6, 4, hair);
    if (cut === 'dreads') for (let i = 0; i < 7; i++) {
      const v = i / 3 - 1;
      rope(p, [[v * 6, -8], [v * 10.6, 2], [v * 11.6, 20 + (i % 2) * 3]], hair);
    }
    if (cut === 'cap') domeBack(p, hair);
  }
}

const SHOULDERS: P[] = [[-14, 90], [-14, 40], [-14, 14], [-15, 7], [-12.4, 2.4], [-6, -0.6], [0, -1.6], [6, -0.6], [12.4, 2.4], [15, 7], [14, 14], [14, 40], [14, 90]];

/** A back in whatever it wears, hung from between the shoulders at the pen. */
function back(p: Pen, { top, wear, skin }: Pick<Back, 'top' | 'wear' | 'skin'>): void {
  const shape: P[] = wear === 'vest' ? [[-12, 90], [-12, 40], [-12, 16], [-9.6, 9], [-9, 0.4], [-5.6, -0.6], [-4, 5], [0, 7], [4, 5], [5.6, -0.6], [9, 0.4], [9.6, 9], [12, 16], [12, 40], [12, 90]] : SHOULDERS;
  if (wear === 'vest') {
    p.shape(SHOULDERS, skin[1]);
    p.within(SHOULDERS, () => p.shape([[8, 0], [16, 4], [15, 60], [11, 60], [11.6, 12]], skin[2], false));
  }
  p.shape(shape, top[1]);
  p.within(shape, () => {
    if (wear === 'stripes') for (let d = 4; d < 64; d += 6) p.rect(-16, d, 32, 2.8, '#fdf0dc');
    if (wear === 'jacket') {
      p.shape([[-16, -4], [16, -4], [15, 8], [0, 10], [-15, 8]], blend(top[1], top[2], 0.45), false);
      p.stroke([[-15, 8], [0, 10], [15, 8]], 0.7, top[2]);
      p.dot(0, 22, 6.4, '#fdf0dc');
      p.dot(0, 22, 5.4, '#e8475a');
      p.dot(0, 22, 2, '#fdf0dc');
      p.dot(0, 22, 0.8, INK);
    }
    p.shape([[8, -2], [17, 4], [17, 90], [9.6, 90], [10.4, 40], [11, 12]], top[2], false);
    p.stroke([[-12.6, 30], [-13, 10], [-10.6, 4]], 1.1, top[0]);
    p.stroke([[-4, 60], [-3, 34], [-6, 18]], 0.6, top[2]);
  });
  if (wear === 'hoodie') {
    const hood: P[] = [[-9.6, 0], [-6, -4], [6, -4], [9.8, 0], [8, 9], [0, 13], [-8, 9]];
    p.shape(hood, top[1]);
    p.within(hood, () => {
      p.shape([[3, -4], [11, -1], [7, 11], [0, 14], [5, 5]], top[2], false);
      p.stroke([[-7.4, 1], [-5.6, 7], [-1, 10]], 0.8, top[0]);
    });
  } else if (wear !== 'vest') p.stroke([[-6, -1], [0, 1.2], [6, -1]], 1.4, top[2]);
}

/**
 * Someone from behind with both arms up, leaning into the sway, from -1 to 1. (x, y) is between the
 * shoulders and `u` is half the width of a hand or so. `n` picks who.
 */
export function drawBack(g: G, x: number, y: number, u: number, sway: number, n: number, up = true): void {
  const s = Math.round(Math.max(-1, Math.min(1, sway)) * 5) / 5;
  const who = BACKS[((n % BACKS.length) + BACKS.length) % BACKS.length]!;
  figure(g, `back ${n % BACKS.length} ${s} ${up}`, x, y, u, [32, 44, 64, 106], (p) => {
    const lean = s * 3;
    if (up) armsUp(p, who.skin, who.wear === 'vest' ? null : who.top, lean);
    back(p, who);
    if (up && who.wear !== 'vest') for (const k of [-1, 1]) p.sleeve(...sleeveUp(k, lean, false, 0), who.top);
    const neckAt = new Pen(p.g, p.x + lean * 0.6 * u, p.y - 9 * u, u * 0.82);
    neckAt.shape([[-4.4, 6], [4.4, 6], [5, 12.4], [0, 14], [-5, 12.4]], who.skin[2]);
    backOfHead(new Pen(p.g, p.x + lean * u, p.y - 11 * u, u * 0.82), who);
  });
}

const armUp = (s: number, lean: number, out: number): P[] => [[s * (11 + out), 8], [s * (14.6 + out) + lean * 0.6, -6], [s * (13.4 + out) + lean * 3.6, -28]];
/** The sleeve on such an arm: down to the wrist, or a short one. */
export const sleeveUp = (s: number, lean: number, long: boolean, out: number): [P[], number[]] => {
  const [a, b] = armUp(s, lean, out) as [P, P, P];
  return long ? [[a, b, [s * (13.6 + out) + lean * 2.9, -22]], [8.4, 7.2, 6]] : [[a, [s * 13.4 + lean * 0.3, 1], [s * 14.4 + lean * 0.6, -4]], [8, 7.8, 7.4]];
};

export function armsUp(p: Pen, skin: Tone, sleeve: Tone | null, lean: number, long = false, out = 0): void {
  for (const s of [-1, 1]) {
    const pts = armUp(s, lean, out);
    p.limb(pts, [6.8, 5.8, 4.2], skin, 'hand', s < 0 ? 1 : -1);
    if (sleeve) p.limb(...sleeveUp(s, lean, long, out), sleeve);
  }
}
