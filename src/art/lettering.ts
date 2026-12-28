import { cycle } from '../core/math';
import { type G, rect, text } from '../ui/pixels';
import { once } from './cache';

/** The DJ's name: in lights on a video wall, and in small print on a poster. */

/** Capitals five tall, a row per digit in base 32. Most are three wide: 7 is all three, 5 the outer two. */
// dprint-ignore
const TINY: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: 'hrlhh', N: '9db99', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: 'hhlrh', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71222', 8: '75757', 9: '75716',
  '.': '00002', '!': '22202', '?': '61202', "'": '22000', '&': '25253', '+': '02720', $: '36763', '-': '00700', ' ': '00000',
};
const WIDTHS: Record<string, number> = { M: 5, W: 5, N: 4 };
const wideOf = (c: string): number => WIDTHS[c] ?? 3;
/** Letters are a pixel apart however big they are, so that a name fills its space. */
const inkWidth = (c: string, sx: number): number => (c === ' ' ? 2 : wideOf(c)) * sx;
const lineWidth = (s: string, sx: number): number => [...s].reduce((a, c) => a + inkWidth(c, sx) + 1, -1);

/** One letter `sx` wide per dot and `tall` in all. (x, y) is its top left. */
function letter(g: G, c: string, x: number, y: number, color: string, sx: number, tall: number): void {
  const w = wideOf(c);
  [...(TINY[c] ?? '00000')].forEach((bits, j) => {
    const from = Math.round((j * tall) / 5);
    const to = Math.round(((j + 1) * tall) / 5);
    for (let b = 0; b < w; b++) if (parseInt(bits, 32) & (1 << (w - 1 - b))) rect(g, x + b * sx, y + from, sx, to - from, color);
  });
}

/** A line of the smallest print. (x, y) is its top left. */
export function tiny(g: G, s: string, x: number, y: number, color: string): void {
  for (const c of s) {
    letter(g, c, x, y, color, 1, 5);
    x += inkWidth(c, 1) + 1;
  }
}

/** Ways to break a name over one or two lines. */
const breaks = (name: string): string[][] => {
  const words = name.split(' ');
  return [[name], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])];
};

/** The biggest letters that fit, and how to break the name for them. */
export function fitName(name: string, w: number, h: number): { size: number; lines: string[] } | null {
  for (let size = 64; size >= 8; size -= 8) {
    for (const lines of breaks(name)) {
      const wide = Math.max(...lines.map((l) => l.length)) * size;
      if (wide + size / 2 <= w && lines.length * size * 1.25 + size / 4 <= h) return { size, lines };
    }
  }
  return null;
}

/** Colours for the letters: the face from the top down, then the sides from near to far, then the edge. */
const PAINTS = [
  { face: ['#fff8e8', '#ffe48c', '#ffb65c'], side: ['#e8475a', '#8c2a64'], edge: '#1d0f3a' },
  { face: ['#ffffff', '#c8fff0', '#5fe8d0'], side: ['#4a5ce0', '#33289c'], edge: '#120e34' },
  { face: ['#fff8e8', '#ffc4e0', '#ff7fb8'], side: ['#8a3cc8', '#4a2494'], edge: '#1a0e3a' },
] as const;

/**
 * The name in stacked letters as big as the space allows, with every other letter up on the beat. (cx, cy)
 * is its middle. Says how tall it came out, or 0 if there was no room.
 */
export function nameInLights(g: G, name: string, cx: number, cy: number, w: number, h: number, beat: number, paint = 0): number {
  const fit = name ? fitName(name, w, h) : null;
  if (!fit) return 0;
  const { size, lines } = fit;
  const step = Math.floor(beat) & 1;
  const p = cycle(PAINTS, paint);
  const d = size / 8;
  const pad = d * 3 + 2;
  const row = Math.round(size * 1.25);
  const wide = Math.max(...lines.map((l) => l.length)) * size;
  const img = once(`name/${name}/${size}/${lines.length}/${step}/${paint % PAINTS.length}`, () => {
    const c = document.createElement('canvas');
    c.width = wide + pad * 2;
    c.height = lines.length * row + pad * 2;
    const t = c.getContext('2d')!;
    const letters = lines.flatMap((l, j) =>
      [...l].map((s, i) => ({ s, x: c.width / 2 + (i - (l.length - 1) / 2) * size, y: pad + row * (j + 0.5) - ((i + step) % 2 ? d : 0) }))
    );
    const all = (dx: number, dy: number, color: string) => letters.forEach((l) => l.s !== ' ' && text(t, l.s, l.x + dx, l.y + dy, color, { size }));
    const deep = Math.max(1, Math.round(d * 0.6));
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [deep * 2 + 1, deep * 2], [deep * 2, deep * 2 + 1]] as const) all(dx, dy, p.edge);
    all(deep * 2, deep * 2, p.side[1]);
    all(deep, deep, p.side[0]);
    all(0, 0, p.face[0]);
    // The face catches less light further down.
    for (const [k, from] of [[1, 0.02], [2, 0.24]] as const) {
      t.save();
      t.beginPath();
      for (const l of letters) t.rect(Math.round(l.x - size / 2), Math.round(l.y + size * from), size, size * 0.6);
      t.clip();
      all(0, 0, p.face[k]);
      t.restore();
    }
    return c;
  });
  g.drawImage(img, Math.round(cx - img.width / 2), Math.round(cy - img.height / 2));
  return lines.length * row;
}

/**
 * The name on a poster, as big as it goes inside a box `w` by `h` with the middle of its top at (cx, y).
 * The letters may be stretched taller than they are wide. On a crooked poster `at` says where a point
 * ends up: the letters stay upright and step along, so they can still be read.
 */
export function printName(
  g: G,
  name: string,
  cx: number,
  y: number,
  w: number,
  h: number,
  color: string,
  at: (x: number, y: number) => [number, number] = (a, b) => [a, b],
): void {
  const half = Math.ceil(name.length / 2);
  let best = { score: 0, sx: 1, tall: 5, lines: [name] };
  const fit = (lines: string[], least: number) => {
    for (let sx = 4; sx >= least; sx--) {
      if (Math.max(...lines.map((l) => lineWidth(l, sx))) > w) continue;
      const tall = Math.min(sx * 9, Math.floor((h - (lines.length - 1) * 2) / lines.length));
      if (sx * tall > best.score) best = { score: sx * tall, sx, tall, lines };
      return;
    }
  };
  for (const lines of breaks(name)) fit(lines, 1);
  // A word is only cut in two when it would be too thin to read in one.
  if (best.sx === 1) fit([name.slice(0, half), name.slice(half)], best.score ? 2 : 1);
  const { sx, tall, lines } = best;
  const top = y + (h - lines.length * tall - (lines.length - 1) * 2) / 2;
  lines.forEach((l, i) => {
    let x = Math.round(cx - lineWidth(l, sx) / 2);
    for (const c of l) {
      const wide = inkWidth(c, sx);
      const [px, py] = at(x + wide / 2, top + i * (tall + 2) + tall / 2);
      letter(g, c, Math.round(px - wide / 2), Math.round(py - tall / 2), color, sx, tall);
      x += wide + 1;
    }
  });
}
