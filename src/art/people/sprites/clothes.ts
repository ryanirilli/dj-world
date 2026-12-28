import type { Choice } from '../../../core/dj';
import { box, C, type G, rect } from '../../../ui/pixels';
import { INK, type Tone, tone } from '../../palette';
import { blend } from '../../raster';
import { CLOTH } from '../cloth';

/** What the small people wear on their torso. */
export type Fit = 'tee' | 'hoodie' | 'jacket' | 'stripes' | 'tank' | 'overalls' | 'uniform';

/** What a body needs to be drawn. */
export interface Body {
  skin: Tone;
  fit: Fit;
  top: Tone;
  /** What shows under an open jacket, or the second colour of stripes. */
  inner: string;
  legs: Tone;
  shoes: string;
  build?: 'slim' | 'curvy' | 'big';
  /** What a jacket is made of. */
  print?: Choice<'cloth'>;
}
/** A torso `w` wide around `cx`, with its top left at (x, y). */
interface Torso {
  cx: number;
  x: number;
  y: number;
  w: number;
  h: number;
  back: boolean;
}

/** The shirt under a pair of overalls. */
const SHIRT = tone('#fdf0dc', '#cdbfc0');
/** Whatever covers the upper arms. */
export const sleeveOf = (l: Body): Tone => (l.fit === 'overalls' ? SHIRT : l.top);
export const sleeved = (l: Body): boolean => l.fit === 'hoodie' || l.fit === 'jacket' || l.fit === 'uniform';

/** What a jacket is made of, on either side of the shirt. */
function weave(g: G, print: Choice<'cloth'>, t: Tone, { x, y, w, h }: Torso): void {
  // Flames burn where a booth doesn't hide them.
  const seen = Math.min(h, 17);
  for (let j = 1; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (Math.abs(i - w / 2) < 4) continue;
      const color = CLOTH[print].small({ i, j, w, h: seen }, t);
      if (color) rect(g, x + i, y + j, 1, 1, color);
    }
}

/** The top fills the jacket, with a shadow under the bust. */
function curvy(g: G, inner: string, { cx, y }: Torso): void {
  box(g, cx - 6, y + 4, 13, 7, inner, INK);
  rect(g, cx - 5, y + 9, 11, 1, blend(inner, INK, 0.45));
  rect(g, cx, y + 7, 1, 3, blend(inner, INK, 0.45));
  rect(g, cx - 4, y + 5, 3, 1, blend(inner, '#ffffff', 0.4));
  rect(g, cx - 2, y + 2, 5, 3, inner);
  rect(g, cx - 2, y + 10, 5, 1, inner);
}

/** The shirt stretches over the belly. */
function belly(g: G, inner: string, { cx, y, h }: Torso): void {
  box(g, cx - 5, y + 5, 11, h - 5, inner, INK);
  rect(g, cx + 3, y + 6, 2, h - 7, blend(inner, INK, 0.2));
  rect(g, cx, y + Math.min(h - 3, 11), 1, 1, blend(inner, INK, 0.4));
}

/** What makes each garment more than a plain top. */
const FITS: Record<Fit, (g: G, l: Body, t: Torso) => void> = {
  tee(g, l, { cx, y, back }) {
    if (!back) rect(g, cx - 2, y, 5, 1, l.skin[2]);
    // A print on the chest: a record.
    box(g, cx - 3, y + 4, 6, 6, l.inner);
    rect(g, cx - 1, y + 6, 2, 2, l.top[1]);
  },
  hoodie(g, l, { cx, y, h, back }) {
    box(g, cx - 6, y - 2, 12, 4, l.top[2], INK);
    if (back) rect(g, cx - 4, y + 1, 8, 4, l.top[2]);
    else {
      rect(g, cx - 3, y - 1, 6, 2, l.skin[2]);
      rect(g, cx - 2, y + 2, 1, 4, '#ffffff');
      rect(g, cx + 1, y + 2, 1, 3, '#ffffff');
      rect(g, cx - 4, y + h - 5, 8, 1, INK);
    }
  },
  jacket(g, l, t) {
    const { cx, x, y, h, back } = t;
    const [, base, dark] = l.top;
    if (back) {
      rect(g, cx - 4, y - 1, 8, 2, dark);
      rect(g, cx - 3, y + 5, 6, 4, l.inner);
      rect(g, cx - 2, y + 6, 4, 2, dark);
    } else {
      rect(g, cx - 2, y, 5, h, l.inner);
      rect(g, cx - 3, y, 1, h, INK);
      rect(g, cx + 3, y, 1, h, INK);
      rect(g, cx - 1, y, 3, 1, l.skin[2]);
      rect(g, cx - 5, y + 1, 2, 4, dark);
      rect(g, cx + 4, y + 1, 1, 4, base);
      rect(g, x + 1, y + h - 5, 2, 1, INK);
    }
    if (l.print) weave(g, l.print, l.top, t);
    if (back) return;
    if (l.build === 'curvy') curvy(g, l.inner, t);
    if (l.build === 'big') belly(g, l.inner, t);
  },
  stripes(g, l, { x, y, w, h }) {
    for (let r = 3; r < h; r += 4) {
      rect(g, x, y + r, w, 2, l.inner);
      rect(g, x + w - 3, y + r, 3, 2, l.top[2]);
    }
  },
  tank(g, l, { cx, x, y, w, h, back }) {
    rect(g, x, y, 3, 3, l.skin[1]);
    rect(g, x + w - 3, y, 3, 3, l.skin[2]);
    rect(g, cx - 2, y, 4, 2, l.skin[back ? 1 : 2]);
    rect(g, x, y + h - 4, w, 1, l.top[2]);
  },
  overalls(g, l, { cx, x, y, w, h, back }) {
    rect(g, x + 2, y + 5, w - 4, h - 5, l.legs[1]);
    rect(g, x + w - 5, y + 5, 3, h - 5, l.legs[2]);
    for (const sx of [x + 2, x + w - 4]) rect(g, sx, y, 2, 6, l.legs[1]);
    if (!back) rect(g, cx - 2, y + 8, 4, 3, l.legs[2]);
    rect(g, x + 2, y + 5, 2, 1, C.gold);
    rect(g, x + w - 4, y + 5, 2, 1, C.gold);
  },
  uniform(g, l, { cx, x, y, w, h, back }) {
    rect(g, cx, y, 1, h, l.top[2]);
    rect(g, x, y + h - 3, w, 2, INK);
    if (!back) {
      rect(g, cx + 3, y + 3, 2, 3, C.gold);
      rect(g, cx - 1, y + h - 3, 3, 2, C.gold);
      rect(g, cx - 1, y, 2, 6, INK);
      rect(g, x + 1, y + 1, 2, 4, INK);
      rect(g, x + 1, y - 1, 1, 2, INK);
    }
  },
};

/** The clothes on a torso, `w` wide around `cx`, from the shoulders at `y` down. */
export function wear(g: G, l: Body, cx: number, y: number, w: number, h: number, back = false): void {
  const [, base, dark] = sleeveOf(l);
  const x = cx - Math.floor(w / 2);
  box(g, x - 1, y - 1, w + 2, h + 2, base, INK);
  rect(g, x + w - 3, y + 1, 3, h - 1, dark);
  FITS[l.fit](g, l, { cx, x, y, w, h, back });
}
