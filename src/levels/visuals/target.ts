import { disc, dither, type G, rect } from '../../ui/pixels';

const BLUE = { deep: '#1f4fd8', body: '#12309a', light: '#6cc4ff', lit: '#3f9cff', edge: '#e6f7ff', ink: '#070a24' };

/** How far past the rim the ring runs, in radiuses for every beat. */
const RUN = 2;

/**
 * A blue target. A ring runs out from its middle, meets the rim on the beat and leaves it behind.
 * `t` goes from 0, when the target shows up, to 1 on its beat. `since` is in beats after that.
 */
export function drawTarget(g: G, x: number, y: number, radius: number, t: number, since: number, on: boolean): void {
  // It pops up in a few steps.
  const r = Math.round(radius * (t < 0.04 ? 0.5 : t < 0.08 ? 0.8 : t < 0.12 ? 1.1 : 1));
  disc(g, x, y, r + 2, BLUE.ink);
  disc(g, x, y, r, on ? BLUE.light : BLUE.body);
  disc(g, x, y, r - 3, on ? BLUE.lit : BLUE.deep);
  circle(g, x, y, r, 2, BLUE.edge);
  if (since <= 0) {
    // The trail behind the ring shows which way it is going.
    const at = r * t;
    if (at > 5) circle(g, x, y, at - 3, 3, dither(g, BLUE.light));
    circle(g, x, y, Math.max(3, at), 3, BLUE.edge);
  } else {
    const out = r * (1 + since * RUN);
    circle(g, x, y, out + 1, 4, BLUE.ink);
    circle(g, x, y, out, 2, BLUE.light);
  }
  disc(g, x, y, 2, BLUE.edge);
}

/** A round line, `wide` pixels thick inside the radius `r`. */
function circle(g: G, cx: number, cy: number, r: number, wide: number, color: string | CanvasPattern): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const inner = Math.max(0, r - wide);
  const half = (radius: number, row: number) => Math.round(Math.sqrt(Math.max(0, radius ** 2 - (row + 0.5) ** 2)));
  for (let row = -Math.ceil(r); row < r; row++) {
    const a = half(r, row);
    const b = half(inner, row);
    if (a <= b) continue;
    rect(g, x - a, y + row, a - b, 1, color);
    rect(g, x + b, y + row, a - b, 1, color);
  }
}
