import { clamp, lerp } from '../core/math';
import { disc, type G, oval, rect } from '../ui/pixels';
import { keeper } from './cache';
import { INK, type Tone } from './palette';
import { curve, fill, type P, type Path, pts, stroke } from './raster';

/**
 * For people big enough to fill the screen: drawn shapes with an inked edge and light from the left. Every
 * pose is drawn once for each size and kept.
 */

/** Whether a line curves through its points or turns sharply at each. */
type Corners = 'round' | 'sharp';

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

  /** A pen for something `x` and `y` further on, drawn `scale` times as big. */
  at(x: number, y: number, scale = 1): Pen {
    return new Pen(this.g, this.x + x * this.u, this.y + y * this.u, this.u * scale);
  }

  private map(points: Path): P[] {
    return points.map(([x, y]) => [this.x + x * this.u, this.y + y * this.u]);
  }
  private outline(points: Path, corners: Corners): P[] {
    const line = this.map(points);
    return corners === 'round' ? curve(line, true, 6) : line;
  }
  private inkEdge(line: Path): void {
    stroke(this.g, [...line, line[0]!], this.line * 2 + (this.line === 1 ? 0 : -1), INK);
  }
  /** A filled shape with an inked edge. */
  shape(points: Path, color: string, corners: Corners = 'round'): void {
    const line = this.outline(points, corners);
    this.inkEdge(line);
    fill(this.g, line, color);
  }
  /** A filled shape without ink, for light, shade and prints. */
  patch(points: Path, color: string, corners: Corners = 'round'): void {
    fill(this.g, this.outline(points, corners), color);
  }
  /** Shapes that share one edge, as if cut from one piece. */
  joined(shapes: readonly Path[], color: string): void {
    const all = shapes.map((s) => this.outline(s, 'round'));
    for (const s of all) this.inkEdge(s);
    for (const s of all) fill(this.g, s, color);
  }
  stroke(points: Path, wide: number, color: string): void {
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
  within(points: Path, draw: () => void, corners: Corners = 'round'): void {
    // The clip is cut row by row like the shape itself, so its edge stays hard.
    const { g } = this;
    const all = this.outline(points, corners);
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
  sleeve(points: Path, wide: readonly number[], t: Tone, upto = 1, print?: () => void): void {
    const line = curve(points, false, 8);
    const last = line.length - 1;
    const end = Math.max(2, Math.round(last * upto));
    const all = strip(line, wide, -0.5, 0.5, end);
    fill(this.g, this.map(all), t[1]);
    // Light and shade only grow in once it has left the shoulder.
    const down = line[last]![1] > line[last - 1]![1] ? -1 : 1;
    fill(this.g, this.map(strip(line, wide, 0.2 * down, 0.5 * down, end, true)), t[2]);
    fill(this.g, this.map(strip(line, wide, -0.42 * down, -0.28 * down, end, true)), t[0]);
    if (print) this.within(all, print, 'sharp');
  }
  /** An arm or a leg in one piece, `wide` at each point, with its dark side on the right. */
  limb(points: Path, wide: readonly number[], t: Tone, end?: 'hand' | 'fist', thumb: 1 | -1 = 1): void {
    const line = curve(points, false, 8);
    const [ex, ey] = line[line.length - 1]!;
    const [px, py] = line[line.length - 4] ?? line[0]!;
    const n = Math.hypot(ex - px, ey - py) || 1;
    const [dx, dy] = [(ex - px) / n, (ey - py) / n];
    const w = wide[wide.length - 1]!;
    // Points `a` along the arm and `b` to its right, measured from the wrist.
    const hand = (shape: Path): P[] => shape.map(([a, b]) => [ex + dx * a * w - dy * b * w, ey + dy * a * w + dx * b * w]);
    const p = this.map(strip(line, wide, -0.5, 0.5));
    this.inkEdge(p);
    if (end === 'hand') this.joined([hand(PALM), hand(mirrorDown(THUMB, thumb))], t[1]);
    else if (end) this.shape(hand(FIST), t[1]);
    fill(this.g, p, t[1]);
    // Light down one side and shade down the other, whichever way it points.
    const down = dy > 0 ? -1 : 1;
    fill(this.g, this.map(strip(line, wide, 0.2 * down, 0.5 * down)), t[2]);
    fill(this.g, this.map(strip(line, wide, -0.42 * down, -0.28 * down)), t[0]);
    if (end === 'hand') this.patch(hand(mirrorDown(PALM_SHADE, down)), t[2]);
  }
}

// Hands, from the wrist along the arm.
const PALM = pts`-0.4,-0.46 0.4,-0.72 1.4,-0.72 2.3,-0.42 2.45,0.1 2.1,0.56 1.2,0.74 0.4,0.68 -0.4,0.46`;
const PALM_SHADE = pts`0,0.24 0.8,0.4 1.9,0.3 2,0.5 1.2,0.68 0.2,0.6`;
const THUMB = pts`0.1,0.4 0.5,1.05 1.25,1.34 1.45,1 0.95,0.5`;
const FIST = pts`-0.3,-0.5 0.3,-0.75 1.1,-0.7 1.4,0 1.1,0.7 0.3,0.75 -0.3,0.5`;
const mirrorDown = (points: Path, side: number): P[] => points.map(([a, b]) => [a, b * side]);

/**
 * A band along a line that is `wide` across at each of its points. `a` and `b` are its edges, where -0.5 is
 * the left of the line and 0.5 the right. With `grow` it starts out as nothing and widens on the way.
 */
function strip(line: Path, wide: readonly number[], a: number, b: number, end = line.length - 1, grow = false): P[] {
  const last = line.length - 1;
  const rim = Math.abs(a) > Math.abs(b) ? a : b;
  const edge = (side: number): P[] =>
    line.slice(0, end + 1).map(([x, y], i): P => {
      const [ax, ay] = line[Math.max(0, i - 1)]!;
      const [bx, by] = line[Math.min(last, i + 1)]!;
      const n = Math.hypot(bx - ax, by - ay) || 1;
      const at = (i / last) * (wide.length - 1);
      const j = Math.min(wide.length - 2, Math.floor(at));
      const grown = grow ? clamp((i / last - 0.22) / 0.3, 0, 1) : 1;
      const out = lerp(rim, side, grown) * lerp(wide[j]!, wide[j + 1]!, at - j);
      return [x - ((by - ay) / n) * out, y + ((bx - ax) / n) * out];
    });
  return [...edge(a), ...edge(b).reverse()];
}

// Sizes change with the window, and the old pictures are no use after that.
const once = keeper(1000);

/** Draws a figure from its picture, making the picture the first time. `frame` is where its own middle is, and how big it is. */
export function figure(
  g: G,
  key: string,
  x: number,
  y: number,
  u: number,
  [ox, oy, w, h]: readonly [ox: number, oy: number, w: number, h: number],
  draw: (p: Pen) => void,
): void {
  const [mx, my] = [Math.round(ox * u) + 2, Math.round(oy * u) + 2];
  const picture = once(`${key} ${u.toFixed(3)}`, () => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * u) + 4;
    c.height = Math.ceil(h * u) + 4;
    draw(new Pen(c.getContext('2d')!, mx, my, u));
    return c;
  });
  g.drawImage(picture, Math.round(x) - mx, Math.round(y) - my);
}
