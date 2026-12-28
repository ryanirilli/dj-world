import { LASERS } from '../../../art/lasers';
import { drawHero, drawHeroArms, playing } from '../../../art/people';
import { drawBooth } from '../../../art/props';
import { GLOWS } from '../../../art/screens';
import { rock, rockTone, turn } from '../../../art/sky';
import { deckFront, flames, type Stage, table, wedge } from '../../../art/stage';
import { clamp, frac, offTheFloor } from '../../../core/math';
import { textWidth } from '../../../ui/pixels';
import { crowd } from '../effects';
import { dusk, yacht } from '../evening';
import { MARGIN } from '../layers';
import { lampRow, marquee, rig, shotsAt, skyBeams, wall } from '../stage';
import type { Scene } from './Scene';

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

export const wide: Scene = {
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
      const tall = st.booth - st.truss;
      const palm = (side: number) => ({ x: side < 0 ? Math.max(5, r.x - 58) : Math.min(w - 8, r.x + r.w + 58), y: st.booth + 4, tall: tall * 0.95 });
      rig(g, r, st.truss, st.booth, clamp(Math.floor((tall - 40) / 10), 2, 9), palm);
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
    lampRow(g, r, st.truss, beat);

    const heroY = st.booth - 34 - (offTheFloor(beat) ? 1 : 0);
    const pose = power > 0.8 && Math.floor(beat / 8) % 2 ? 'win' : playing(beat);
    drawHero(g, cx, heroY, pose, 'happy');
    drawBooth(g, cx, st.booth, { a: beat, b: beat, level: 0.4 + power * 0.6 });
    drawHeroArms(g, cx, heroY, pose);
    table(g, cx, st.booth, beat, GLOWS.candy.slice(1, 5));
    if (power > 0.8) flames(g, st, n % 2 ? 1 - frac(beat) : 0, Math.min(64, (st.booth - st.truss) * 0.55));
    s.depth(1);
    const rim = LASERS[shots[shots.length - 1]!.laser]!.color;
    crowd(g, w, {
      floor: h,
      height: h - st.booth - 2,
      beat,
      energy: 0.45 + power * 0.55,
      calm,
      light: {
        shade: turn(['#5a2060', '#281450', '#0c0c38'], s.night),
        dark: [0.12, 0.5],
        rim: power > 0.55 ? rim : turn(['#ffc87a', '#ff8a8a', '#8a7ad8'], s.night),
      },
    });
  },
};
