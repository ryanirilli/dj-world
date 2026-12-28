import { clamp, cycle } from '../core/math';
import { type G } from '../ui/pixels';

/** Curves and shapes with hard edges: everything here lands on whole pixels, whatever the size. */

export type P = readonly [x: number, y: number];
export type Path = readonly P[];

/** A smooth line through every point, as many short straight ones. */
export function curve(points: readonly P[], closed = true, steps = 7): P[] {
  const n = points.length;
  const at = (i: number): P => (closed ? cycle(points, i) : points[clamp(i, 0, n - 1)]!);
  const out: P[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(points[n - 1]!);
  return out;
}

/** Fills a shape with straight sides, row by row. */
export function fill(g: G, points: readonly P[], color: string | CanvasPattern): void {
  g.fillStyle = color;
  let top = Infinity;
  let bottom = -Infinity;
  for (const [, y] of points) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  for (let y = Math.floor(top); y <= bottom; y++) {
    const mid = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i]!;
      const [bx, by] = points[(i + 1) % points.length]!;
      if (ay <= mid !== by <= mid) xs.push(ax + ((mid - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x = Math.round(xs[i]!);
      const w = Math.round(xs[i + 1]!) - x;
      if (w > 0) g.fillRect(x, y, w, 1);
    }
  }
}

/** A line `wide` pixels thick. */
export function stroke(g: G, points: readonly P[], wide: number, color: string | CanvasPattern): void {
  g.fillStyle = color;
  const w = Math.max(1, Math.round(wide));
  const half = Math.floor(w / 2);
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!;
    const [bx, by] = points[i]!;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let k = 0; k <= n; k++) g.fillRect(Math.round(ax + ((bx - ax) * k) / n) - half, Math.round(ay + ((by - ay) * k) / n) - half, w, w);
  }
}

/** A curved line. */
export const ink = (g: G, points: readonly P[], wide: number, color: string | CanvasPattern): void => stroke(g, curve(points, false), wide, color);

/** Mixes two colours written as #rrggbb. */
export function blend(a: string, b: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('')}`;
}

const read = new WeakMap<TemplateStringsArray, unknown>();
/** Reads a tagged text the first time only: each place in the code always passes the same one. */
function once<T>(text: TemplateStringsArray, parse: (s: string) => T): T {
  if (!read.has(text)) read.set(text, parse(text[0]!));
  return read.get(text) as T;
}
const parsePoints = (s: string): readonly P[] => s.trim().split(/\s+/).map((pair) => pair.split(',').map(Number) as unknown as P);

/** Points written the way SVG does, `x,y x,y x,y`, over as many lines as it takes. */
export const pts = (text: TemplateStringsArray): readonly P[] => once(text, parsePoints);
/** Several lines of points, with a `|` between them. */
export const paths = (text: TemplateStringsArray): readonly Path[] => once(text, (s) => s.split('|').map(parsePoints));
/** The same points on the other side of the middle when `side` is -1. */
export const mirror = (points: readonly P[], side: number): P[] => points.map(([x, y]) => [x * side, y]);
/** A picture typed row by row, to be coloured in by `paint`. Dots are see-through. */
export const pixels = (text: TemplateStringsArray): readonly string[] => once(text, (s) => s.trim().split(/\s+/));
