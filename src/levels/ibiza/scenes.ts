import { closeBooth } from '../../art/booth';
import { drawCrowd } from '../../art/crowd';
import { drawFriend, drawHero, drawHeroArms, FRIENDS, INK, playing } from '../../art/people';
import { drawDJ, drawDJBack } from '../../art/closeup';
import { drawBack, drawPair, drawTears } from '../../art/portraits';
import { blend, fill } from '../../art/raster';
import { anyScreen, gridScreen, GLOWS, nameOver, rayScreen, tiles } from '../../art/screens';
import { array, deckFront, spot, table, tower, truss, wedge } from '../../art/stage';
import { drawBooth } from '../../art/props';
import { drawPalm, drawSea, drawSky, rock, rockTone } from '../../art/sky';
import { dj } from '../../core/dj';
import { clamp } from '../../core/View';
import { box, C, disc, dither, oval, rect, text, textWidth, type G } from '../../ui/pixels';
import { flames } from '../drop/stage';
import { beam, lamps, LASERS, SHOT, type Shot, type Stage } from '../visuals/lasers';
import { faded, MARGIN } from './figures';

/** What a scene can draw with. */
export interface Show {
  g: G;
  w: number;
  h: number;
  /** Beats into the song. */
  beat: number;
  /** Seconds since the level began. */
  time: number;
  /** How far the song is into its party, from 0 in a breakdown to 1 in a drop. */
  power: number;
  /** Bursts from the fire cannons, left and right: 0 is off, 1 is full. */
  fire: [number, number];
  calm: boolean;
  /** From 0 at sunset to 1 when it is fully dark. */
  night: number;
  /**
   * Draws from here on belong to a layer this near: 0 is the horizon and 1 is right in front of us. The
   * camera drifts sideways, and near layers slide past further than far ones.
   */
  depth(near: number): void;
}

export interface Scene {
  id: string;
  /** What stands still: the horizon, and what is some way in front of it. Drawn once per screen size. */
  far(g: G, w: number, h: number, night: number): void;
  middle?: { near: number; draw(g: G, w: number, h: number): void };
  draw(s: Show): void;
}

const NEON = [C.pink, C.b, C.gold, C.green, C.a, C.sky];
const frac = (v: number): number => ((v % 1) + 1) % 1;
/** 1 on the beat, falling to 0 before the next. */
const pulse = (beat: number): number => (1 - frac(beat)) ** 2;
/** A number from 0 to 1 that is always the same for the same `n`. */
const noise = (n: number): number => frac(Math.sin(n * 127.1 + 11.7) * 43758.5453);

const mix = (a: string, b: string, t: number): string => {
  const part = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
};
/** Goes through three colours as night falls. */
const turn = ([sunset, dusk, dark]: readonly string[], night: number): string =>
  night < 0.5 ? mix(sunset!, dusk!, night * 2) : mix(dusk!, dark!, night * 2 - 1);

/** What everything far away fades into. */
const haze = (night: number): string => turn(['#7a3560', '#3a2058', '#15163c'], night);
/** The light on everything, for the whole picture to be multiplied by. */
export const lightAt = (night: number): string => turn(['#ffe0c0', '#fff4f6', '#e6e6ff'], night);

/** The sky and sea with the horizon at `hy`. The sun goes down in it, then the moon comes up. */
function dusk(g: G, w: number, h: number, hy: number, night: number, o: { sun: number; size?: number; moon?: number; moonY?: number; seed?: number; clouds?: number }): void {
  const wide = w + MARGIN * 2;
  const at = (v: number) => (v * w + MARGIN) / wide;
  const size = o.size ?? Math.min(w, h) * 0.16;
  drawSky(g, -MARGIN, 0, wide, hy, { night, sun: at(o.sun), size, sunk: night / 0.45, moon: o.moon === undefined ? undefined : at(o.moon), moonY: o.moonY, seed: o.seed ?? 2, clouds: o.clouds });
  drawSea(g, -MARGIN, hy, wide, h - hy, { night, glow: at(night < 0.55 ? o.sun : (o.moon ?? o.sun)), size: night < 0.55 ? size : 14 });
}

/** A yacht at anchor with its lights on. */
function yacht(g: G, x: number, y: number, s: number, night: number): void {
  const [hull, dark] = [turn(['#fff0dc', '#c8a8c8', '#8d90c8'], night), turn(['#8a4a72', '#4a3068', '#1c2150'], night)];
  fill(g, [[x - 13 * s, y - 4 * s], [x + 15 * s, y - 5 * s], [x + 11 * s, y], [x - 11 * s, y]], hull);
  rect(g, x - 11 * s, y - 1, 22 * s, 1, dark);
  rect(g, x - 9 * s, y - 7 * s, 17 * s, 3 * s, hull);
  rect(g, x - 7 * s, y - 10 * s, 11 * s, 3 * s, hull);
  for (let k = 0; k < 5; k++) rect(g, x + (k * 3 - 7) * s, y - 6 * s, 2 * s, Math.max(1, s), night > 0.3 ? '#ffd98a' : dark);
  rect(g, x - 2 * s, y - 15 * s, 1, 5 * s, dark);
}

/** Rows of dancers from edge to edge, and past them. */
function crowd(g: G, w: number, o: Omit<Parameters<typeof drawCrowd>[1], 'width'>): void {
  g.save();
  g.translate(-MARGIN, 0);
  drawCrowd(g, { ...o, width: w + MARGIN * 2 });
  g.restore();
}

/** Lights of the stage behind us, out of focus: discs with a brighter rim, that swell with the beat. */
function lights(s: Show, bottom: number, size: number): void {
  const { g, w, beat, night } = s;
  const back = turn(['#c8607a', '#6a3a80', '#262c66'], night);
  const n = 10;
  for (let i = 0; i < n; i++) {
    // Spread out, so that they hardly touch.
    const x = ((i + 0.2 + noise(i) * 0.6) / n) * (w + 40) - 20;
    const y = ((i % 3) + 0.1 + noise(i + 40) * 0.6) * bottom * 0.3;
    const on = pulse(beat + i * 0.25);
    const r = size * (0.4 + noise(i + 7) * 0.8) * (0.85 + on * 0.3);
    const c = NEON[i % NEON.length]!;
    const hot = on > 0.4 && s.power > 0.5 ? 0.28 : 0;
    disc(g, x, y, r + 1, blend(back, c, 0.62 + hot));
    disc(g, x, y, r - 1, blend(back, c, 0.38 + hot));
  }
}

/** Beams that sweep over the crowd from above the camera: a bright core in a cone of haze. They fan out and never cross. */
function sweeps(s: Show, y: number, reach: number): void {
  const { g, w, beat, power } = s;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    const a = ((i + 0.5) / n - 0.5) * 1.3 + Math.sin(beat * 0.4) * 0.12;
    const color = NEON[(i + Math.floor(beat / 4)) % NEON.length]!;
    g.fillStyle = dither(g, color, power > 0.7 ? 2 : 4);
    for (let d = 0; d < reach; d++) {
      const half = 1 + d * 0.045;
      g.fillRect(Math.round(x + Math.tan(a) * d - half), Math.round(y + d), Math.round(half * 2), 1);
    }
    g.fillStyle = color;
    for (let d = 0; d < reach; d += power > 0.7 ? 1 : 2) g.fillRect(Math.round(x + Math.tan(a) * d), Math.round(y + d), 1, 1);
  }
}

/** Confetti that never stops. Every flake wraps back to the top. */
function snowfall(s: Show, count: number, big: number): void {
  const { g, w, h, time } = s;
  for (let i = 0; i < count; i++) {
    const near = noise(i + 300);
    const size = near > 0.75 ? big + 1 : near > 0.3 ? big : Math.max(1, big - 1);
    const y = ((noise(i) * (h + 20) + time * (22 + near * 34)) % (h + 20)) - 10;
    const x = frac(noise(i + 150) + (Math.sin(time * (0.7 + near) + i) * 7) / w + time * 0.008) * (w + 10) - 5;
    const flat = Math.floor(time * (4 + near * 5) + i) % 3;
    rect(g, x, y, flat === 1 ? Math.max(1, size - 1) : size, flat ? size : 1, NEON[i % NEON.length]!);
  }
}

/**
 * A blast of fire from a nozzle at (x, y). It fans out as it climbs and breaks into jagged tongues.
 * `t` is how hard it burns.
 */
function blaze(s: Show, x: number, y: number, tall: number, wide: number, t: number): void {
  if (t <= 0.03) return;
  const { g, time } = s;
  const top = tall * Math.min(1, t * 1.25);
  // Only as many shapes a second as an old console would have.
  const tick = Math.floor(time * 16);
  const row = Math.max(2, Math.round(wide / 14));
  for (const [k, color] of [[1, C.red], [0.74, C.a], [0.5, C.gold], [0.24, C.white]] as const) {
    for (let i = 0; i < 5; i++) {
      // The middle tongue is the longest, and each one leaps to a new height every frame.
      const off = (i - 2) / 2;
      const height = top * (1 - Math.abs(off) * 0.38) * (0.74 + noise(i * 7 + tick) * 0.26) * (0.3 + k * 0.7);
      const barb = wide * (0.62 + noise(i + 31) * 0.3);
      const slide = tick * barb * 0.37 + i * barb * 0.4;
      for (let d = 0; d < height; d += row) {
        const v = d / height;
        const reach = d / top;
        // Teeth that point up: wide at the bottom, closing to nothing, then wide again.
        const tooth = 1 - frac((d - slide) / barb);
        const body = Math.min(1, 0.3 + reach * 3.2) * (1 - v ** 1.6);
        const r = Math.round(wide * 0.3 * k * body * (0.5 + tooth * 0.95));
        const cx = x + off * wide * 0.62 * Math.min(1, reach * 1.7) * (0.6 + k * 0.4) + (Math.floor(d / barb + tick) % 2 ? 1 : -1) * wide * 0.05 * v;
        if (r > 0) rect(g, cx - r, y - d - row, r * 2, row, color);
      }
    }
  }
  // Sparks thrown clear of it.
  for (let i = 0; i < 9; i++) {
    const life = frac(tick / 14 + noise(i));
    rect(g, x + (noise(i + 20) - 0.5) * wide * 3.4 * life, y - top * (0.45 + life * 0.7), 2, 2, i % 2 ? C.gold : C.a);
  }
}

/**
 * A bank of fog lying on `floor`, rolling sideways: thin at the top, thick at the bottom. `way` is the
 * direction and speed, `tall` how high it gets.
 */
function fog(s: Show, floor: number, tall: number, way: number, color: string): void {
  const { g, w, time } = s;
  const gap = tall * 1.1;
  const n = Math.ceil((w + MARGIN * 2 + tall * 4) / gap);
  const span = n * gap;
  const puffs = Array.from({ length: n }, (_, i) => {
    const seed = i + (way > 0 ? 0 : 50);
    return {
      x: frac((i * gap + time * way) / span) * span - MARGIN - tall * 2,
      y: floor - tall * (0.1 + 0.22 * noise(seed) + 0.07 * Math.sin(time * 0.9 + seed * 2)),
      r: tall * (0.44 + noise(seed + 9) * 0.26),
    };
  });
  // Long and low, more like a drift than a cloud.
  const drift = (x: number, y: number, r: number, stretch: number, fill: string | CanvasPattern) => {
    for (let d = -Math.round(r); d <= r; d++) {
      const half = Math.sqrt(Math.max(0, r * r - d * d)) * stretch;
      rect(g, x - half, y + d, half * 2, 1, fill);
    }
  };
  // All the thin edges first, so no puff cuts a hole in the next.
  for (const p of puffs) drift(p.x, p.y, p.r * 1.3, 1.9, dither(g, color, 4));
  for (const p of puffs) drift(p.x, p.y + p.r * 0.35, p.r, 2.1, dither(g, color));
  for (const p of puffs) drift(p.x, p.y + p.r * 0.85, p.r * 0.55, 3, color);
}

// ---- The wide shot ----

const wideStage = (w: number, h: number): Stage & { floor: number } => {
  const room = Math.round(clamp(h * 0.34, 58, 170));
  const booth = h - room + 4;
  const truss = Math.max(42, Math.round(booth - clamp(w * 0.75, 96, 190)));
  return { area: { x: 0, y: 0, w, h: h - room + 20 }, booth, truss, floor: h };
};
const screenOf = (st: Stage, w: number) => {
  const sw = Math.min(w - 44, 240);
  return { x: Math.round((w - sw) / 2), y: st.truss + 9, w: sw, h: st.booth - st.truss - 15 };
};

/** Letters in light bulbs, on a board of their own. */
function marquee(g: G, cx: number, y: number, size: number, beat: number): void {
  const word = 'IBIZA';
  const w = textWidth(word, { size }) + 14;
  const h = size + 12;
  const left = Math.round(cx - w / 2);
  for (const x of [left + 8, left + w - 10]) rect(g, x, y + h / 2, 3, 12, INK);
  box(g, left - 2, y - h / 2 - 2, w + 4, h + 4, INK);
  box(g, left - 1, y - h / 2 - 1, w + 2, h + 2, '#e8475a', INK);
  box(g, left + 3, y - h / 2 + 3, w - 6, h - 6, '#2a1450', INK);
  const n = Math.floor(beat * 2);
  let i = 0;
  const bulb = (x: number, by: number) => rect(g, x, by, 2, 2, i++ % 3 === ((n % 3) + 3) % 3 ? '#ffffff' : '#ffb03c');
  for (let x = left + 1; x < left + w - 2; x += 6) bulb(x, y - h / 2 + 1);
  for (let by = y - h / 2 + 6; by < y + h / 2 - 4; by += 6) bulb(left + w - 2, by);
  for (let x = left + w - 5; x > left; x -= 6) bulb(x, y + h / 2 - 2);
  for (let by = y + h / 2 - 6; by > y - h / 2 + 4; by -= 6) bulb(left, by);
  text(g, word, cx + size / 16, y, Math.floor(beat) % 2 ? '#fff4dc' : '#ffd63d', { size, shadow: '#e0409a' });
}

/** The pictures in a drop, a new one every two bars. A DJ with a name sees it up there again and again. */
const PICTURES = [0, 1, 4, 3, 5] as const;
const NAMED = ['name', 0, 'name', 4, 5] as const;

/**
 * What the video wall shows. Every shot of the stage asks here, so a cut never changes the picture. The
 * DJ stands in front of the lower part and leaves `room` clear at the top.
 */
function wall(g: G, r: { x: number; y: number; w: number; h: number }, beat: number, power: number, cy: number, room: number, half = 26, split?: boolean): void {
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  const turn = Math.floor(beat / 8);
  const quiet = power <= 0.55;
  const picture = (dj.name ? NAMED : PICTURES)[turn % 5]!;
  // The sun goes down on the screens too, while the song catches its breath.
  if (quiet) gridScreen(g, r, beat, GLOWS.fire, 0.6);
  else if (picture === 'name') rayScreen(g, r, beat, power, room, turn);
  else anyScreen(g, r, picture, beat, 1, cy, split);
  tiles(g, r);
  if (quiet || picture === 'name') nameOver(g, r, dj.name, beat, room, quiet ? 1 : turn, half);
  g.restore();
}

/** The lasers at this moment: one pattern a bar in the quiet parts. In a drop two at a time, twice a beat. */
function shotsAt(beat: number, power: number): Shot[] {
  const speed = power > 0.8 ? 2 : 1;
  const step = Math.floor(beat * speed);
  const age = frac(beat * speed) * SHOT * 0.98;
  const first = Math.floor(beat / 4) % 4;
  const shots = [{ laser: first, step, age }];
  if (power > 0.55) shots.push({ laser: (first + (Math.floor(beat / 2) % 3) + 1) % 4, step, age });
  return shots;
}

/**
 * The lasers of the big stage, in every shot of it. They stand on its roof and behind it, from `left` to `right`
 * at the height `top`, and shoot into the sky, so they never cross the DJ, the name or the picture.
 */
function skyBeams(g: G, shots: Shot[], left: number, right: number, top: number, w: number): void {
  // Up close there is hardly any sky to see.
  if (top < 20) return;
  const area = { x: -MARGIN, y: 0, w: w + MARGIN * 2, h: top };
  const mid = (left + right) / 2;
  const far = w + top;
  const ray = (x: number, a: number, s: Shot) => beam(g, x, top - 1, x + Math.sin(a) * far, top - 1 - Math.cos(a) * far, s.laser, s.age, area);
  for (const s of shots) {
    const lean = ((s.step * 3) % 5) - 2;
    // A fan along the roof.
    if (s.laser === 0) for (let i = -4; i <= 4; i++) ray(mid + (i * (right - left)) / 9, i * 0.2 + lean * 0.05, s);
    for (const side of [-1, 1]) {
      const x = side < 0 ? left + 4 : right - 4;
      // Out over the crowd from both towers, or in towards each other.
      if (s.laser === 1) for (let i = 0; i < 4; i++) ray(x, side * (0.35 + i * 0.32 + lean * 0.04), s);
      else if (s.laser === 2) for (let i = 0; i < 3; i++) ray(x, -side * (0.2 + i * 0.26 + lean * 0.04), s);
    }
    // Straight up, all along the roof.
    if (s.laser === 3) for (let i = 0; i < 9; i++) if ((i + s.step) % 2 === 0) ray(left + 6 + ((right - left - 12) * i) / 8, 0, s);
  }
}

const wide: Scene = {
  id: 'wide',
  far(g, w, h, night) {
    const st = wideStage(w, h);
    const hy = st.booth - 12;
    dusk(g, w, h, hy, night, { sun: 0.9, moon: 0.93, moonY: Math.max(34, st.truss * 0.6) });
    rock(g, w * 0.02 - 6, hy, Math.max(50, w * 0.2), rockTone(night));
    yacht(g, w * 0.86, hy + 6, 1, night);
  },
  middle: {
    near: 0.35,
    draw(g, w, h) {
      const st = wideStage(w, h);
      const r = screenOf(st, w);
      for (const side of [-1, 1]) {
        const x = side < 0 ? r.x - 14 : r.x + r.w + 5;
        tower(g, x, st.truss - 4, st.booth - st.truss + 4);
        // On a phone the stage fills the view.
        if (r.x < 45) continue;
        const px = side < 0 ? Math.max(5, r.x - 58) : Math.min(w - 8, r.x + r.w + 58);
        drawPalm(g, px, st.booth + 4, Math.round((st.booth - st.truss) * 0.95), { flip: side < 0, seed: 2 + side });
        array(g, side < 0 ? x - 25 : x + 13, st.truss + 16, Math.max(2, Math.min(9, Math.floor((st.booth - st.truss - 40) / 10))), side);
        rect(g, side < 0 ? x - 26 : x, st.truss + 1, 35, 3, INK);
      }
      truss(g, r.x - 14, st.truss, r.w + 28);
      box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
      box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
      deckFront(g, -MARGIN, st.booth, w + MARGIN * 2, h - st.booth);
      for (const side of [-1, 1]) wedge(g, w / 2 + side * 84, st.booth + 2);
    },
  },
  draw(s) {
    const { g, w, h, beat, power, calm } = s;
    const st = wideStage(w, h);
    const r = screenOf(st, w);
    const cx = Math.round(w / 2);
    s.depth(0.35);
    const size = textWidth('IBIZA', { size: 24 }) < r.w * 0.7 && st.truss > 50 ? 24 : 16;
    const n = Math.floor(beat);
    const shots = shotsAt(beat, power);
    skyBeams(g, shots, r.x - 14, r.x + r.w + 14, st.truss - 8, w);
    marquee(g, cx, Math.max(size / 2 + 9, st.truss - 14 - size / 2), size, beat);
    wall(g, r, beat, power, 0.4, st.booth - 46 - r.y);
    for (const [i, x] of lamps({ ...st.area, x: r.x - 8, w: r.w + 16 }).entries()) spot(g, x, st.truss + 3, Math.sin(n * 0.7 + i) * 0.4, (i + n) % 2 ? null : NEON[(i + n) % 6]!, 0);

    const heroY = st.booth - 34 - (frac(beat) < 0.45 ? 1 : 0);
    const pose = power > 0.8 && Math.floor(beat / 8) % 2 ? 'win' : playing(beat);
    drawHero(g, cx, heroY, pose, 'happy');
    drawBooth(g, cx, st.booth, { a: beat, b: beat, level: 0.4 + power * 0.6 });
    drawHeroArms(g, cx, heroY, pose);
    table(g, cx, st.booth, beat, GLOWS.candy.slice(1, 5));
    if (power > 0.8) flames(g, st, n % 2 ? 1 - frac(beat) : 0, Math.min(64, (st.booth - st.truss) * 0.55));
    s.depth(1);
    const rim = LASERS[shots[shots.length - 1]!.laser]!.color;
    crowd(g, w, { floor: h, height: h - st.booth - 2, beat, energy: 0.45 + power * 0.55, calm, light: { shade: turn(['#5a2060', '#281450', '#0c0c38'], s.night), dark: [0.12, 0.5], rim: power > 0.55 ? rim : turn(['#ffc87a', '#ff8a8a', '#8a7ad8'], s.night) } });
  },
};

// ---- On a friend's shoulders ----

const shoulders: Scene = {
  id: 'shoulders',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.62, night, { sun: 0.2, moon: 0.24, moonY: h * 0.11, seed: 5 });
    rock(g, w * 0.62, h * 0.62, w * 0.34, rockTone(night));
    yacht(g, w * 0.5, h * 0.62 + 3, 0.7, night);
  },
  middle: {
    near: 0.3,
    draw(g, w, h) {
      drawPalm(g, 8, h * 0.72, Math.round(h * 0.42));
      // On a phone her raised arms take this side.
      if (w > h) drawPalm(g, w - 10, h * 0.72, Math.round(h * 0.5), { flip: true, seed: 4 });
    },
  },
  draw(s) {
    const { g, w, h, beat, calm, power } = s;
    s.depth(0.2);
    sweeps(s, 0, h * 0.63);
    // Everyone else is little more than a shadow, so the two of them stand out.
    const step = Math.max(17, h * 0.07);
    s.depth(0.5);
    faded(g, w, h, haze(s.night), 0.68, (g) => {
      for (let row = 0; row * step < h * 0.36; row++) {
        const gap = 25;
        const n = Math.ceil((w + MARGIN * 2) / gap) + 1;
        for (let i = 0; i < n; i++) {
          const id = i * 5 + row * 3;
          const up = frac(beat + noise(id) * 0.15) < 0.45;
          drawFriend(g, w / 2 + (i - (n - 1) / 2) * gap + (row % 2 ? 12 : 0), h * 0.66 + row * step - (up && !calm ? 3 : 0), id, power > 0.5 || id % 3 === 0 ? (up ? 2 : 1) : 0, 'happy');
        }
      }
    });
    s.depth(0.9);
    const u = Math.min(h / 152, w / 86);
    const sway = Math.sin((beat * Math.PI) / 2);
    const hop = calm ? 0 : Math.round(pulse(beat) * 3 * u);
    drawPair(g, w / 2 + sway * 1.5 * u, h - 53 * u - hop, u, Math.round(sway * 4), Math.round(pulse(beat) * 2));
  },
};

// ---- Tears of joy ----

const tears: Scene = {
  id: 'tears',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.8, night, { sun: 0.8, size: Math.min(w, h) * 0.2, seed: 8 });
  },
  draw(s) {
    const { g, w, h, beat, time, calm } = s;
    const u = Math.min(h / 128, w / 88);
    s.depth(0.4);
    lights(s, h * 0.9, 13 * u ** 0.5);
    s.depth(0.6);
    // The people around, too far out of focus to be more than shapes.
    faded(g, w, h, haze(s.night), 0.74, (g) => {
      const k = u * 0.95;
      for (const [i, dx] of [-78, -47, 46, 77, -110, 110].entries()) drawBack(g, w / 2 + dx * k, h - 34 * k - pulse(beat + i * 0.1) * 3 * k, k * 1.1, Math.sin((beat * Math.PI) / 4 + i) * 0.6, i + 2, i % 2 === 0);
    });
    s.depth(0.95);
    // It wells up over a bar: a huge smile, then a gasp, and round again. All in the face, no sound.
    const t = frac(beat / 8) * 8;
    const gasp = t > 4 && t < 7;
    // A little sob on every beat.
    const x = Math.round(w / 2 + Math.sin((beat * Math.PI) / 4) * 2 * u);
    const y = Math.round(Math.max(h * 0.46, h - 76 * u) - (calm ? 0 : pulse(beat) * 2 * u));
    drawTears(g, x, y, u, gasp, Math.round(pulse(beat) * 2), calm ? 0 : Math.round(pulse(beat) * 3));

    // A straight column of tears from each eye down to the jaw, with light sliding down inside it.
    const wide = Math.max(3, Math.round(3.8 * u));
    const top = y + Math.round((gasp ? 2.3 : 0.9) * u);
    for (const mid of [-12.2, 14.8]) {
      const left = Math.round(x + mid * u - wide / 2);
      for (let c = 0; c < wide; c++) {
        const off = Math.abs((left + c + 0.5 - x) / u - 0.6);
        // The jaw closes in towards the chin, so each side of the column ends where the face does.
        const long = y + Math.round((off < 13 ? 19.6 : 19.6 - (off - 13) * 1.9) * u) - top;
        rect(g, left + c, top, 1, long, c === 0 ? '#e4f8ff' : c === wide - 1 ? '#62b4ea' : '#9fe0fb');
      }
      if (wide > 3) for (const k of [0, 0.5]) {
        const v = frac(time * 0.55 + k + (mid > 0 ? 0.25 : 0));
        rect(g, left + 1, top + v * 11 * u, Math.max(1, Math.round(u)), Math.round(2.6 * u), '#ffffff');
      }
    }
  },
};

// ---- Hands in the air, from the back ----

const hands: Scene = {
  id: 'hands',
  far(g, w, h, night) {
    dusk(g, w, h, h * 0.56, night, { sun: 0.12, moon: w > h ? 0.8 : 0.93, moonY: w > h ? h * 0.11 : Math.max(34, h * 0.13) });
  },
  middle: {
    near: 0.3,
    draw(g, w, h) {
      drawPalm(g, w * 0.07, h * 0.62, Math.round(h * 0.36));
      drawPalm(g, w * 0.93, h * 0.62, Math.round(h * 0.4), { flip: true, seed: 4 });
      // The stage in the distance.
      const sw = Math.min(w * 0.62, 190);
      const x = Math.round((w - sw) / 2);
      const top = Math.round(h * 0.2);
      for (const side of [-1, 1]) {
        tower(g, side < 0 ? x - 14 : x + sw + 5, top - 2, h * 0.4);
        array(g, side < 0 ? x - 38 : x + sw + 17, top + 16, Math.max(2, Math.floor((h * 0.3) / 12)), side);
        rect(g, side < 0 ? x - 38 : x + sw + 5, top + 2, 34, 3, INK);
      }
      truss(g, x - 14, top, sw + 28);
      box(g, x - 4, top + 5, sw + 8, h * 0.3 + 6, '#544f8a', INK);
      deckFront(g, -MARGIN, h * 0.58, w + MARGIN * 2, h);
    },
  },
  draw(s) {
    const { g, w, h, beat, power } = s;
    s.depth(0.3);
    const cx = Math.round(w / 2);
    const sw = Math.min(w * 0.62, 190);
    const r = { x: Math.round(cx - sw / 2), y: Math.round(h * 0.2 + 5), w: Math.round(sw), h: Math.round(h * 0.3) };
    wall(g, r, beat, power, 0.42, h * 0.53 - 46 - r.y);
    const size = h * 0.2 > 50 ? 24 : 16;
    skyBeams(g, shotsAt(beat, power), r.x - 14, r.x + r.w + 14, Math.round(h * 0.2) - 8, w);
    marquee(g, cx, Math.max(size / 2 + 9, h * 0.2 - 14 - size / 2), size, beat);
    // The DJ leads the sway, stepping from side to side and bouncing on the beat.
    const sway = Math.sin((beat * Math.PI) / 2);
    drawHero(g, cx + sway * 4, h * 0.53 - 32 - (!s.calm && frac(beat) < 0.45 ? 2 : 0), 'win', 'happy', sway);
    drawBooth(g, cx, h * 0.53 + 2, { a: beat, b: beat, level: 0.4 + power * 0.6 });
    table(g, cx, h * 0.53 + 2, beat, GLOWS.candy.slice(1, 5));
    // Everyone sways together, two beats each way.
    s.depth(0.5);
    crowd(g, w, { floor: h * 0.8, height: h * 0.2, beat, energy: 0.95, calm: true, light: { shade: haze(s.night), dark: [0.4, 0.62], rim: turn(['#ffb87a', '#ff7aa0', '#a05ad0'], s.night) } });
    const u = Math.min(h / 128, w / 70, 2.2);
    const line = (g: G, row: number, size: number) => {
      const gap = 41 * u * size;
      const count = Math.ceil(w / gap / 2) * 2 + 3;
      for (let i = 0; i < count; i++) {
        const k = i - (count - 1) / 2;
        const bounce = s.calm ? 0 : pulse(beat + noise(k + row * 9) * 0.1) * 2 * u;
        drawBack(g, cx + (k + row / 2) * gap, h * (row ? 0.87 : 0.77) - bounce, u * size, sway + Math.sin(k * 2.1 + row) * 0.12, k * 3 + row * 4 + 40);
      }
    };
    s.depth(0.75);
    faded(g, w, h, haze(s.night), 0.34, (g) => line(g, 0, 0.74));
    s.depth(1.2);
    line(g, 1, 1.05);
  },
};

// ---- The DJ, up close, with a fire cannon on either side of the stage ----

/** The size of the stage and of the people nearest to us, the top of the table, the floor and the stage's edge. */
const deckStage = (w: number, h: number) => {
  // The crowd stands between us and the DJ, so its heads have to be the bigger ones.
  const u = Math.min(h / 196, w / 186);
  const fan = u * 2.1;
  const edge = Math.round(h - Math.max(25 * fan, h * 0.25));
  const table = edge - Math.round(35 * u);
  return { u, fan, table, floor: table + Math.round(17 * u), edge };
};

/** The people in front of the stage, seen from behind, some of them with their arms up. */
function heads(s: Show, u: number, top: number): void {
  const { g, w, h, beat, power, calm } = s;
  const gap = 27 * u;
  const k = u * 0.92;
  const rows = Math.max(1, Math.ceil((h - top) / (19 * u)));
  for (let row = 0; row < rows; row++) {
    const n = Math.ceil((w + MARGIN * 2) / gap) + 1;
    for (let i = 0; i < n; i++) {
      const id = i * 3 + row * 11;
      const x = w / 2 + (i - (n - 1) / 2 + (row % 2 ? 0 : 0.5)) * gap + (noise(id) - 0.5) * 4 * u;
      const hop = calm ? 0 : pulse(beat + noise(id + 3) * 0.15) * (1 + power * 2) * u;
      const y = top + row * 19 * u + noise(id + 5) * 3 * u - hop;
      // Arms go up at the sides, where they don't hide the show.
      const up = !row && Math.abs(x - w / 2) > w * 0.17 && noise(id + 8) < 0.35 + power * 0.5;
      drawBack(g, x, y + 21 * k, k, up ? Math.sin(beat * Math.PI * 0.5 + id) * 0.7 : 0, id, up);
    }
  }
}

/** The video wall behind the DJ in this shot. We are closer than in the wide shot, so it fills more of the view. */
const wallBehind = (w: number, h: number) => {
  const { u, floor } = deckStage(w, h);
  const wide = Math.round(Math.min(w - 34, 262 * u));
  const foot = Math.round(floor - 8 * u);
  const tall = Math.round(Math.min(foot - 22, wide * 1.12));
  return { x: Math.round((w - wide) / 2), y: foot - tall, w: wide, h: tall };
};

const cannons: Scene = {
  id: 'fire',
  far(g, w, h, night) {
    const { u, floor, edge } = deckStage(w, h);
    // The same evening as in the wide shot, seen past the sides of the stage.
    dusk(g, w, h, floor - 6 * u, night, { sun: 0.93 });
    rock(g, w * 0.02 - 6, floor - 6 * u, Math.max(50, w * 0.2), rockTone(night));
    // The boards of the stage run towards us.
    for (let y = Math.floor(floor); y < edge; y++) rect(g, -MARGIN, y, w + MARGIN * 2, 1, blend('#463d80', '#2c2658', (y - floor) / Math.max(1, edge - floor)));
    for (let k = -14; k <= 14; k++) for (let y = Math.floor(floor); y < edge; y++) rect(g, w / 2 + k * (16 + (y - floor) * 0.5) * u, y, 1, 1, '#241e4a');
    rect(g, -MARGIN, floor, w + MARGIN * 2, 1, '#8d88b8');
    deckFront(g, -MARGIN, edge, w + MARGIN * 2, h - edge);
  },
  middle: {
    near: 0.35,
    draw(g, w, h) {
      const { u, floor } = deckStage(w, h);
      const r = wallBehind(w, h);
      const top = r.y - 9;
      for (const side of [-1, 1]) {
        const x = side < 0 ? r.x - 14 : r.x + r.w + 5;
        tower(g, x, top - 4, floor - top + 2);
        if (r.x < 45) continue;
        drawPalm(g, w / 2 + side * (r.w / 2 + 62), floor, Math.round(r.h * 0.95), { flip: side < 0, seed: 2 + side });
        array(g, side < 0 ? x - 25 : x + 13, top + 16, Math.max(2, Math.min(11, Math.floor((r.h - 34) / 10))), side);
        rect(g, side < 0 ? x - 26 : x, top + 1, 35, 3, INK);
      }
      truss(g, r.x - 14, top, r.w + 28);
      box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
      box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
      // Lamps along the back of the stage.
      for (let k = -9; k <= 9; k++) if (Math.abs(k) > 2) {
        box(g, w / 2 + k * 17 * u - 3 * u, floor - 5 * u, 6 * u, 6 * u, '#544f8a', INK);
        disc(g, w / 2 + k * 17 * u, floor - 2 * u, 1.8 * u, k % 2 ? '#ffd98a' : '#ff9fca');
      }
    },
  },
  draw(s) {
    const { g, w, h, beat, power, fire, calm } = s;
    const { u, fan, table: desk, floor, edge } = deckStage(w, h);
    const x = Math.round(w / 2);
    const n = Math.floor(beat);
    const heat = Math.max(...fire);
    const y = desk - Math.round(41 * u) + (calm ? 0 : Math.round(pulse(beat) * 2.4 * u));
    s.depth(0.35);
    const r = wallBehind(w, h);
    // What matters in the picture sits between the top of the wall and the DJ's head.
    wall(g, r, beat, power, clamp((desk - 70 * u - r.y) / 2 / r.h, 0.3, 0.42), desk - 78 * u - r.y, 40 * u, r.w > r.h * 1.5);
    const top = r.y - 9;
    skyBeams(g, shotsAt(beat, power), r.x - 14, r.x + r.w + 14, top - 8, w);
    if (top > 40) marquee(g, x, Math.max(top > 50 ? 21 : 17, top - (top > 50 ? 26 : 22)), top > 50 ? 24 : 16, beat);
    for (const [i, lx] of lamps({ x: r.x - 8, y: 0, w: r.w + 16, h }).entries()) spot(g, lx, top + 3, Math.sin(n * 0.7 + i) * 0.4, (i + n) % 2 ? null : NEON[(i + n) % 6]!, 0);

    s.depth(0.5);
    // One hand in the air with the beat and one on the decks, swapping every two bars.
    const raised = Math.floor(beat / 8) % 2 ? 1 : -1;
    const both = power > 0.9 && heat > 0.6;
    drawDJ(g, x, y, u, both ? 0 : raised, Math.round(pulse(beat) * 2), Math.round(pulse(beat) + heat), 38);

    // Fog rolls behind the booth, and the fire lights it up.
    const mist = heat > 0.35 ? turn(['#ffb27a', '#e88a78', '#c8788a'], s.night) : turn(['#d99ab0', '#8a78b8', '#6a6cae'], s.night);
    const thick = 1 + power * 0.35;
    fog(s, floor + 5 * u, 25 * u * thick, 7 * u, mix(mist, '#4a3a78', 0.35));

    closeBooth(g, x, desk, floor, u, beat, both ? 0 : -raised);

    // Little cannons on the floor at the front of the stage, well clear of the decks.
    s.depth(0.8);
    const out = Math.min(w / 2 - 11 * u, 76 * u);
    for (const i of [0, 1] as const) {
      const fx = Math.round(x + (i ? out : -out));
      const kick = fire[i] > 0.6 ? Math.round(1.5 * u) : 0;
      const foot = edge - 3 * u;
      blaze(s, fx, foot - 15 * u + kick, Math.min(foot - 20 * u, 150 * u), 30 * u, fire[i]);
      // Feet, body, and a barrel that opens at the mouth.
      box(g, fx - 4 * u, foot - 15 * u + kick, 8 * u, 9 * u, '#8f93bd', INK);
      rect(g, fx - 3 * u, foot - 14 * u + kick, 2 * u, 7 * u, '#d4d0ee');
      box(g, fx - 6 * u, foot - 17 * u + kick, 12 * u, 4 * u, fire[i] > 0.1 ? C.gold : '#b3b6d6', INK);
      box(g, fx - 7 * u, foot - 9 * u, 14 * u, 8 * u, '#e8475a', INK);
      rect(g, fx - 6 * u, foot - 8 * u, 12 * u, u, '#ff9a94');
      for (let k = 0; k < 3; k++) fill(g, [[fx + (k * 4 - 5) * u, foot - 2 * u], [fx + (k * 4 - 3) * u, foot - 5 * u], [fx + (k * 4 - 1.6) * u, foot - 5 * u], [fx + (k * 4 - 3.6) * u, foot - 2 * u]], C.gold);
      box(g, fx - 9 * u, foot - 2 * u, 18 * u, 4 * u, '#37315f', INK);
    }
    // More of it in front, spilling over the edge of the stage.
    s.depth(1);
    fog(s, edge + 5 * u, 19 * u * thick, -11 * u, mist);
    s.depth(1.3);
    faded(g, w, h, haze(s.night), 0.5, (g) => heads({ ...s, g }, fan, edge + 2 * u));
  },
};

// ---- From behind the DJ, under the confetti ----

const seaY = (h: number): number => Math.round(h * 0.4);

const confetti: Scene = {
  id: 'confetti',
  far(g, w, h, night) {
    const hy = seaY(h);
    dusk(g, w, h, hy, night, { sun: 0.62, moon: 0.5, moonY: hy * 0.26, seed: 15 });
    yacht(g, w * 0.8, hy + 5, 0.9, night);
    yacht(g, w * 0.55, hy + 2, 0.5, night);
    rock(g, w * 0.1, hy, w * 0.36, rockTone(night));
    rect(g, -MARGIN, hy + 16, w + MARGIN * 2, h, '#241c4a');
  },
  middle: {
    near: 0.25,
    draw(g, w, h) {
      const hy = seaY(h);
      drawPalm(g, 5, hy + h * 0.16, Math.round(h * 0.44));
      drawPalm(g, w - 8, hy + h * 0.16, Math.round(h * 0.38), { flip: true, seed: 4 });
    },
  },
  draw(s) {
    const { g, w, h, beat, power, calm } = s;
    const hy = seaY(h);
    const cx = Math.round(w / 2);
    s.depth(0.2);
    sweeps(s, 0, hy + 14);
    s.depth(0.35);
    // Thousands of people: dots at the back, then heads, then faces.
    const far = 7;
    for (let row = 0; row < far; row++) {
      const y = hy + 14 + row * row * 0.55 + row * 2;
      const gap = 4 + row * 0.9;
      for (let i = 0; i * gap < w + MARGIN * 2; i++) {
        const x = i * gap - MARGIN + (row % 2) * 2;
        const id = i + row * 61;
        const up = frac(beat + noise(id) * 0.2) < 0.45;
        const tall = up && !calm ? 1 : 0;
        const size = row > 3 ? 3 : 2;
        rect(g, x, y - tall, size, size, ['#e6a272', '#a8683f', '#6a4034', '#ffcfae'][id % 4]!);
        rect(g, x, y - tall + size, size, 5, [C.red, C.blue, C.gold, C.green, C.pink, C.white][id % 6]!);
        if (noise(id + 5) < 0.3 + power * 0.5) rect(g, x + (id % 2 ? size : -1), y - tall - (up ? 3 : 1), 1, 4, '#c07d50');
      }
    }
    const top = hy + 14 + far * far * 0.55 + far * 2 + 6;
    const rows = Math.max(2, Math.ceil((h - top) / 24));
    s.depth(0.55);
    for (let row = 0; row < rows; row++) {
      const n = Math.ceil((w + MARGIN * 2) / 23) + 1;
      for (let i = 0; i < n; i++) {
        const id = i * 5 + row * 7;
        const up = frac(beat + noise(id) * 0.15) < 0.45;
        drawFriend(g, cx + (i - (n - 1) / 2) * 23 + (row % 2 ? 11 : 0), top + row * 22 - (up && !calm ? 3 : 0), id % FRIENDS.length, noise(id) < 0.35 + power * 0.6 ? (up ? 2 : 1) : 0, 'happy');
      }
    }

    // We stand behind the DJ on the stage: the decks are past them, then the crowd.
    const u = Math.min(h / 128, w / 92);
    s.depth(0.8);
    const desk = Math.round(h - 41 * u);
    const near = desk + Math.round(15 * u);
    rect(g, -MARGIN, desk + 6 * u, w + MARGIN * 2, h, '#2c2658');
    for (let k = -14; k <= 14; k++) for (let y = Math.round(desk + 6 * u); y < h; y++) rect(g, cx + k * (13 + (y - desk) * 0.22) * u, y, 1, 1, '#201b42');
    rect(g, -MARGIN, desk + 6 * u, w + MARGIN * 2, Math.max(1, u), '#8d88b8');
    for (const side of [-1, 1]) wedge(g, cx + side * 74 * u, desk + 12 * u);
    box(g, cx - 49 * u, desk - 2 * u, 98 * u, 18 * u, '#3a3568', INK);
    for (const side of [-1, 1]) {
      const color = side < 0 ? C.a : C.b;
      const px = Math.round(cx + side * 31 * u);
      box(g, px - 15 * u, desk - 8 * u, 30 * u, 22 * u, '#544f8a', INK);
      rect(g, px - 14 * u, desk - 7 * u, 28 * u, Math.max(1, 0.8 * u), '#a49dd0');
      // The screen stands at the far end, and the jog wheel is close to hand.
      box(g, px - 13 * u, desk - 15 * u, 26 * u, 11 * u, '#13102e', INK);
      rect(g, px - 12 * u, desk - 14 * u, 24 * u, Math.max(1, 0.6 * u), '#6d68a4');
      for (let i = 0; i < 12; i++) {
        const tall = Math.round((0.25 + noise(i + Math.floor(beat * 4) + (side > 0 ? 50 : 0)) * 0.75) * 7 * u);
        rect(g, px + (i * 1.9 - 11) * u, desk - 9 * u - tall / 2, Math.max(1, 1.1 * u), tall, i === 5 ? C.white : color);
      }
      oval(g, px, desk + 5 * u, 10.5 * u, 7 * u, INK);
      oval(g, px, desk + 5 * u, 9.6 * u, 6.2 * u, '#a49dd0');
      oval(g, px, desk + 5 * u, 8.2 * u, 5.2 * u, '#231f4c');
      oval(g, px, desk + 5 * u, 4 * u, 2.5 * u, color);
      const a = beat * Math.PI * 0.5;
      rect(g, px + Math.cos(a) * 6.4 * u - u, desk + 5 * u + Math.sin(a) * 4 * u - u / 2, 2 * u, 1.4 * u, C.white);
      for (const [k, c] of [[0, C.green], [1, C.gold]] as const) disc(g, px - 12.4 * u, desk + (6 + k * 4) * u, 1.4 * u, c);
      rect(g, px + 12 * u, desk, u, 11 * u, '#231f4c');
      rect(g, px + 11 * u, desk + 4 * u, 3 * u, 1.6 * u, '#fdf0dc');
    }
    box(g, cx - 15 * u, desk - 8 * u, 30 * u, 22 * u, '#6d68a4', INK);
    // Our side of the table, with its flight-case edge.
    box(g, cx - 49 * u, near, 98 * u, 15 * u, '#201b42', INK);
    rect(g, cx - 48 * u, near + 1, 96 * u, Math.max(1, 1.4 * u), '#a49dd0');
    for (const side of [-1, 1]) {
      rect(g, cx + side * 48 * u - 2 * u, near, 4 * u, 4 * u, '#a49dd0');
    }
    s.depth(1.1);
    // Nobody can miss who is in front of the decks.
    const y = Math.round(h - 43 * u - (calm ? 0 : pulse(beat) * 2 * u));
    drawDJBack(g, cx, y, u * 1.15, Math.sin((beat * Math.PI) / 2) * 0.8);

    s.depth(0);
    snowfall(s, Math.round(clamp((w * h) / 330, 120, 340)), u > 1.6 ? 3 : 2);
  },
};

export const SCENES: Scene[] = [wide, shoulders, tears, hands, cannons, confetti];
