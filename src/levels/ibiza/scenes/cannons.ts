import { closeBooth } from '../../../art/booth';
import { INK } from '../../../art/palette';
import { drawBack, drawDJ } from '../../../art/people';
import { blend, fill } from '../../../art/raster';
import { rock, rockTone, turn } from '../../../art/sky';
import { deckFront } from '../../../art/stage';
import { clamp, noise, pulse } from '../../../core/math';
import { box, C, disc, rect } from '../../../ui/pixels';
import { blaze, fog } from '../effects';
import { dusk, haze } from '../evening';
import { faded, MARGIN } from '../layers';
import { lampRow, marquee, rig, shotsAt, skyBeams, wall } from '../stage';
import type { Scene, Show } from './Scene';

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

export const cannons: Scene = {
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
      const palm = (side: number) => ({ x: w / 2 + side * (r.w / 2 + 62), y: floor, tall: r.h * 0.95 });
      rig(g, r, r.y - 9, floor - 2, clamp(Math.floor((r.h - 34) / 10), 2, 11), palm);
      // Lamps along the back of the stage.
      for (let k = -9; k <= 9; k++)
        if (Math.abs(k) > 2) {
          box(g, w / 2 + k * 17 * u - 3 * u, floor - 5 * u, 6 * u, 6 * u, '#544f8a', INK);
          disc(g, w / 2 + k * 17 * u, floor - 2 * u, 1.8 * u, k % 2 ? '#ffd98a' : '#ff9fca');
        }
    },
  },
  draw(s) {
    const { g, w, h, beat, power, fire, calm } = s;
    const { u, fan, table: desk, floor, edge } = deckStage(w, h);
    const x = Math.round(w / 2);
    const heat = Math.max(...fire);
    const y = desk - Math.round(41 * u) + (calm ? 0 : Math.round(pulse(beat) * 2.4 * u));
    s.depth(0.35);
    const r = wallBehind(w, h);
    // What matters in the picture sits between the top of the wall and the DJ's head.
    wall(g, r, beat, power, clamp((desk - 70 * u - r.y) / 2 / r.h, 0.3, 0.42), desk - 78 * u - r.y, 40 * u, r.w > r.h * 1.5);
    const top = r.y - 9;
    skyBeams(g, shotsAt(beat, power), r.x - 14, r.x + r.w + 14, top - 8, w);
    if (top > 40) marquee(g, x, Math.max(top > 50 ? 21 : 17, top - (top > 50 ? 26 : 22)), top > 50 ? 24 : 16, beat);
    lampRow(g, r, top, beat);

    s.depth(0.5);
    // One hand in the air with the beat and one on the decks, swapping every two bars.
    const right = Math.floor(beat / 8) % 2 > 0;
    const both = power > 0.9 && heat > 0.6;
    drawDJ(g, x, y, u, {
      raised: both ? 'both' : right ? 'right' : 'left',
      pump: Math.round(pulse(beat) * 2),
      open: Math.round(pulse(beat) + heat),
      reach: 38,
    });

    // Fog rolls behind the booth, and the fire lights it up.
    const mist = heat > 0.35 ? turn(['#ffb27a', '#e88a78', '#c8788a'], s.night) : turn(['#d99ab0', '#8a78b8', '#6a6cae'], s.night);
    const thick = 1 + power * 0.35;
    fog(s, floor + 5 * u, 25 * u * thick, 7 * u, blend(mist, '#4a3a78', 0.35));

    closeBooth(g, x, desk, floor, u, beat, both ? 0 : right ? -1 : 1);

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
      for (let k = 0; k < 3; k++)
        fill(g, [
          [fx + (k * 4 - 5) * u, foot - 2 * u],
          [fx + (k * 4 - 3) * u, foot - 5 * u],
          [fx + (k * 4 - 1.6) * u, foot - 5 * u],
          [fx + (k * 4 - 3.6) * u, foot - 2 * u],
        ], C.gold);
      box(g, fx - 9 * u, foot - 2 * u, 18 * u, 4 * u, '#37315f', INK);
    }
    // More of it in front, spilling over the edge of the stage.
    s.depth(1);
    fog(s, edge + 5 * u, 19 * u * thick, -11 * u, mist);
    s.depth(1.3);
    faded(g, w, h, haze(s.night), 0.5, (g) => heads({ ...s, g }, fan, edge + 2 * u));
  },
};
