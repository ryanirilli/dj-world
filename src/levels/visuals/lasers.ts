import type { Rect } from '../../core/View';
import { C, type G } from '../../ui/pixels';

/** Colour of each laser: its glow, and a lighter core. */
export const LASERS: { color: string; core: string; dark: string }[] = [
  { color: C.green, core: '#d6ffb8', dark: '#1f5a44' },
  { color: C.pink, core: '#ffe0ee', dark: '#6e2f5c' },
  { color: C.b, core: '#d8fff6', dark: C.bDark },
  { color: C.gold, core: C.white, dark: '#7a5a3a' },
];

/** How long one shot is on screen, in seconds. */
export const SHOT = 0.34;

export interface Shot {
  laser: number;
  /** Counts every shot in the song, so the beams move on from one to the next. */
  step: number;
  age: number;
}

/** The stage: beams come from the truss above, the floor below and the booth in the middle. */
export interface Stage {
  area: Rect;
  /** Where the DJ stands. */
  booth: number;
  /** Height of the lamps on the truss. */
  truss: number;
}

/** A hard-edged line: a bright core with a glow either side, thinning to dots as it dies. */
export function beam(g: G, x0: number, y0: number, x1: number, y1: number, laser: number, age: number, area: Rect): void {
  const { color, core } = LASERS[laser]!;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
  const steep = Math.abs(dy) > Math.abs(dx);
  const fade = age / SHOT;
  const gap = fade < 0.5 ? 1 : fade < 0.75 ? 2 : 4;
  const wide = fade < 0.45 ? 3 : 1;
  for (let i = 0; i <= n; i += gap) {
    const x = Math.round(x0 + (dx * i) / n);
    const y = Math.round(y0 + (dy * i) / n);
    if (x < area.x || x >= area.x + area.w || y < area.y || y >= area.y + area.h) continue;
    g.fillStyle = color;
    if (wide > 1) g.fillRect(steep ? x - 1 : x, steep ? y : y - 1, steep ? 3 : 1, steep ? 1 : 3);
    if (wide > 1) g.fillStyle = core;
    g.fillRect(x, y, 1, 1);
  }
}

/** Behind the DJ: the fan and the tunnel. */
export function drawBack(g: G, s: Stage, shot: Shot): void {
  const { area } = s;
  const cx = Math.round(area.x + area.w / 2);
  const reach = area.w + area.h;
  if (shot.laser === 0) {
    // A fan from the booth, that leans a little further each time.
    const lean = (((shot.step * 3) % 5) - 2) * 0.07;
    for (let i = -4; i <= 4; i++) {
      const a = -Math.PI / 2 + i * 0.3 + lean;
      beam(g, cx, s.booth - 26, cx + Math.cos(a) * reach, s.booth - 26 + Math.sin(a) * reach, 0, shot.age, area);
    }
  } else if (shot.laser === 2) {
    // Squares that rush outwards from round the eye, turned by an eighth every other time.
    const cy = Math.round(area.y + (s.booth - area.y) * 0.45);
    const turn = shot.step % 2 ? Math.PI / 4 : 0;
    for (let ring = 0; ring < 3; ring++) {
      const r = 62 + ring * 20 + (shot.age / SHOT) * 30;
      const at = (k: number) => {
        const a = turn + (k * Math.PI) / 2 + Math.PI / 4;
        return [cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r] as const;
      };
      for (let k = 0; k < 4; k++) beam(g, ...at(k), ...at(k + 1), 2, shot.age, area);
    }
  }
}

/** In front of the DJ: the crossing beams and the curtain. */
export function drawFront(g: G, s: Stage, shot: Shot): void {
  const { area, truss } = s;
  if (shot.laser === 1) {
    // Two lamps in the corners that sweep across each other.
    const swing = (shot.step % 4) * 0.09;
    for (const side of [-1, 1]) {
      const x = side < 0 ? area.x + 7 : area.x + area.w - 8;
      for (let i = 0; i < 4; i++) {
        const tx = side < 0 ? area.x + area.w * (0.35 + i * 0.24 + swing) : area.x + area.w * (0.65 - i * 0.24 - swing);
        beam(g, x, truss + 4, tx, area.y + area.h, 1, shot.age, area);
      }
    }
  } else if (shot.laser === 3) {
    // A curtain from every other lamp, alternating.
    for (const [i, x] of lamps(area).entries()) if ((i + shot.step) % 2 === 0) beam(g, x, truss + 4, x, area.y + area.h, 3, shot.age, area);
  }
}

/** Where the lamps hang along the truss. */
export function lamps(area: Rect): number[] {
  const n = Math.max(6, Math.round(area.w / 26));
  return Array.from({ length: n }, (_, i) => Math.round(area.x + ((i + 0.5) * area.w) / n));
}
