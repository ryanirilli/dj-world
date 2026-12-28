/** Everything is drawn with whole pixels in these colours: no smoothing, no transparency. */
export const C = {
  black: '#0f0d24',
  night: '#1c1a40',
  wall: '#2d2b66',
  wallDot: '#39377c',
  steel: '#4c4f86',
  grey: '#9094bd',
  white: '#fff4e0',
  /** Deck A. */
  a: '#ff7a2f',
  aDark: '#8c2f3a',
  /** Deck B. */
  b: '#35e8c8',
  bDark: '#1b6f86',
  gold: '#ffd63d',
  red: '#e8364f',
  pink: '#ff77a8',
  blue: '#3f7be0',
  sky: '#74c7ff',
  green: '#4bd05c',
  wood: '#a8563a',
  woodLight: '#d98850',
  woodDark: '#5c2b3c',
};

export type G = CanvasRenderingContext2D;

export const FONTS = { big: '"Press Start 2P"', small: 'Silkscreen' };
type Font = keyof typeof FONTS;

export function rect(g: G, x: number, y: number, w: number, h: number, color: string | CanvasPattern): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Keeps whatever `draw` does inside a rectangle. */
export function clipped(g: G, r: { x: number; y: number; w: number; h: number }, draw: () => void): void {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  draw();
  g.restore();
}

/** A panel with its corner pixels knocked off, and an outline if asked for. */
export function box(g: G, x: number, y: number, w: number, h: number, fill: string, edge?: string): void {
  [x, y, w, h] = [x, y, w, h].map(Math.round) as [number, number, number, number];
  g.fillStyle = edge ?? fill;
  g.fillRect(x + 1, y, w - 2, h);
  g.fillRect(x, y + 1, w, h - 2);
  if (!edge) return;
  g.fillStyle = fill;
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
}

export function oval(g: G, cx: number, cy: number, rx: number, ry: number, color: string | CanvasPattern): void {
  cx = Math.round(cx);
  cy = Math.round(cy);
  g.fillStyle = color;
  for (let y = -Math.floor(ry); y < ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2)));
    if (half > 0) g.fillRect(cx - half, cy + y, half * 2, 1);
  }
}

export const disc = (g: G, cx: number, cy: number, r: number, color: string | CanvasPattern): void => oval(g, cx, cy, r, r, color);

const dithers = new Map<string, CanvasPattern>();
/** A checkerboard of one colour, the old way to blend two. `gap` 2 is half cover, 4 is a quarter. */
export function dither(g: G, color: string, gap: 2 | 4 = 2): CanvasPattern {
  const key = color + gap;
  let p = dithers.get(key);
  if (!p) {
    const c = document.createElement('canvas');
    c.width = c.height = gap;
    const t = c.getContext('2d')!;
    t.fillStyle = color;
    for (let y = 0; y < gap; y++) t.fillRect((y * (gap === 4 ? 2 : 1)) % gap, y, 1, 1);
    dithers.set(key, (p = g.createPattern(c, 'repeat')!));
  }
  return p;
}

const words = new Map<string, HTMLCanvasElement>();
export const forgetText = (): void => words.clear();

/** Browsers smooth text, so each word is drawn once off screen and cut back to hard pixels. */
function word(s: string, color: string, font: Font, size: number): HTMLCanvasElement {
  const key = [s, color, font, size].join('|');
  let c = words.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  const t = c.getContext('2d', { willReadFrequently: true })!;
  const css = `${size}px ${FONTS[font]}, monospace`;
  t.font = css;
  c.width = Math.max(1, Math.ceil(t.measureText(s).width));
  c.height = Math.ceil(size * 1.25);
  t.font = css;
  t.textBaseline = 'alphabetic';
  t.fillStyle = color;
  t.fillText(s, 0, size);
  const d = t.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 110 ? 255 : 0;
  t.putImageData(d, 0, 0);
  // The time of a win and the like would otherwise pile up.
  if (words.size > 300) words.clear();
  words.set(key, c);
  return c;
}

export interface TextOptions {
  align?: 'left' | 'center' | 'right';
  font?: Font;
  /** Pixel fonts only look right at multiples of 8. */
  size?: number;
  shadow?: string;
}

export const textWidth = (s: string, o: TextOptions = {}): number => word(s, C.white, o.font ?? 'big', o.size ?? 8).width;

/** Draws text with its middle at `y`. */
export function text(g: G, s: string, x: number, y: number, color: string, o: TextOptions = {}): void {
  const { align = 'center', font = 'big', size = 8, shadow } = o;
  const img = word(s, color, font, size);
  const left = Math.round(align === 'left' ? x : align === 'right' ? x - img.width : x - img.width / 2);
  // Capitals sit between the baseline at `size` and about 7/8 of the size above it.
  const top = Math.round(y - size * (font === 'big' ? 0.5 : 0.68));
  if (shadow) g.drawImage(word(s, shadow, font, size), left + size / 8, top + size / 8);
  g.drawImage(img, left, top);
}

/** A line in a dark rim with a little shadow, to stand out on any picture. */
export function heading(g: G, s: string, x: number, y: number, color = '#ffe48c'): void {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]] as const) text(g, s, x + dx, y + dy, '#2a1240');
  text(g, s, x, y, color);
}

/** Breaks text into lines that fit, for narrow screens. */
export function wrap(s: string, maxWidth: number, o: TextOptions = {}): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of s.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (line && textWidth(next, o) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Turns rows of letters into a picture. Each letter is a colour in `key`; dots are see-through. */
export function paint(g: G, rows: readonly string[], x: number, y: number, key: Record<string, string>): void {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = key[row[i]!];
      if (color) {
        g.fillStyle = color;
        g.fillRect(x + i, y + j, 1, 1);
      }
    }
  });
}

/** Builds a sprite off screen and puts a dark outline round it, so it stands off any background. */
export function sprite(w: number, h: number, draw: (g: G) => void, outline: string | null = C.black): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  draw(g);
  if (!outline) return c;
  const d = g.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3]! > 0;
  g.fillStyle = outline;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}
