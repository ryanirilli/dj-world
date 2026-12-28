import { type G } from '../ui/pixels';

/** Curves and shapes with hard edges: everything here lands on whole pixels, whatever the size. */

export type P = readonly [x: number, y: number];

/** A smooth line through every point, as many short straight ones. */
export function curve(points: readonly P[], closed = true, steps = 7): P[] {
  const n = points.length;
  const at = (i: number): P => (closed ? points[((i % n) + n) % n]! : points[Math.max(0, Math.min(n - 1, i))]!);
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

/** A curved shape. */
export const blob = (g: G, points: readonly P[], color: string | CanvasPattern): void => fill(g, curve(points), color);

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

/** Same numbers every time, spread between 0 and 1. */
export const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Mixes two colours written as #rrggbb. */
export function blend(a: string, b: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('')}`;
}
