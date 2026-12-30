import { nameInLights } from '../../art/lettering';
import { Confetti, record } from '../../art/props';
import { dj } from '../../core/dj';
import { clamp } from '../../core/math';
import type { Rect, View } from '../../core/View';
import { box, C, clipped, dither, type G, rect, text, textWidth, wrap } from '../../ui/pixels';
import type { Result } from '../results';
import { coverOf, sleeve } from '../sleeves';
import { RULES } from './rules';

const { recap: AT } = RULES;
/** Beats a card takes to slide in, and out again. */
const SLIDE = 1;
/** Beats a number takes to count up. */
const COUNT = 3;

/** The career, level by level, on top of the show: a card for each on the way up, and cheers on the drop. */
export class Recap {
  private confetti = new Confetti();
  private last = 0;
  private burst = false;

  constructor(private results: Result[]) {}

  draw(view: View, beat: number, calm: boolean): void {
    if (beat >= AT.from && beat < AT.ready) {
      const i = Math.floor((beat - AT.from) / AT.each);
      const result = this.results[i];
      if (result) drawResult(view, i, result, (beat - AT.from) % AT.each, calm);
    } else if (beat >= AT.ready && beat < AT.count) drawSign(view, ['BEDROOM TO IBIZA'], CARD, beat);
    else if (beat >= AT.count && beat < AT.drop) drawSign(view, [String(Math.ceil(AT.drop - beat))], CARD, beat);
    else if (beat >= AT.drop && beat < AT.cheers) {
      if (!this.burst) this.confetti.burst(view.w, view.h, calm ? 40 : 170);
      this.burst = true;
      drawSign(view, ['CONGRATS', dj.name, 'HEADLINER'].filter(Boolean), CARD + 14, beat);
    }
    // Falls to the time of the music.
    this.confetti.update(clamp((beat - this.last) * 0.45, 0, 0.1), view.h);
    this.last = beat;
    this.confetti.draw(view.g);
  }
}

/** How tall a card is. */
const CARD = 66;

/** An empty card along the bottom of the screen, clear of the faces in the show. `down` is how far it has slid away. */
function drawCard({ g, h, safe }: View, ch: number, down = 0): Rect {
  const cw = Math.min(safe.w - 4, 230);
  const x = Math.round(safe.x + (safe.w - cw) / 2);
  const y = Math.round(safe.y + safe.h - ch - 8 + down * (h - safe.y - safe.h + ch + 12));
  rect(g, x + 2, y + 3, cw, ch, dither(g, C.black));
  box(g, x, y, cw, ch, C.black, C.black);
  box(g, x + 1, y + 1, cw - 2, ch - 2, '#2a2658', C.white);
  return { x, y, w: cw, h: ch };
}

/** Words in lights on a strip of sunset, each as big as its row allows. */
function drawSign(view: View, rows: string[], ch: number, beat: number): void {
  const { g } = view;
  const r = drawCard(view, ch);
  const band = (r.h - 6) / SUNSET.length;
  SUNSET.forEach((c, i) => rect(g, r.x + 3, Math.round(r.y + 3 + i * band), r.w - 6, Math.ceil(band), c));
  const tall = (r.h - 8) / rows.length;
  rows.forEach((words, i) => nameInLights(g, words, r.x + r.w / 2, r.y + 4 + tall * (i + 0.5), r.w - 10, tall, beat, 0));
}
const SUNSET = ['#4a2a80', '#7c3f96', '#a8407c', '#c04a86'];

/** A record sleeve and how the level went. It is there from 0 to `each` beats. */
function drawResult(view: View, i: number, { name, value, unit, feat }: Result, at: number, calm: boolean): void {
  const { g } = view;
  const there = calm ? 1 : clamp(Math.min(at, AT.each - at) / SLIDE, 0, 1);
  const { x, y, w, h } = drawCard(view, CARD, (1 - there) ** 2);
  const size = h - 10;
  // The record comes out of the sleeve once the card is there.
  const out = Math.round(clamp(at - SLIDE, 0, 1) * 8);
  clipped(g, { x: x + 3, y: y + 3, w: w - 6, h: h - 6 },
    () => record(g, x + 5 + size / 2 + out, y + 5 + size / 2, size * 0.46, coverOf(i), calm ? 0 : at * 0.25));
  g.drawImage(sleeve(i, size, size), x + 5, y + 5);
  rect(g, x + 5, y + 5, 1, size, '#fff4dc');
  drawWords(g, { x: x + size + 14, y: y + 4, w: w - size - 17, h: h - 8 }, name, at, value, unit, feat);
}

function drawWords(g: G, r: Rect, name: string, at: number, value: string | undefined, unit: string, feat: string): void {
  const small = { font: 'small', align: 'left' } as const;
  const big = { align: 'left', shadow: '#8c2a64' } as const;
  // A number counts up. Words are there at once.
  const shown = !value ? '???' : unit ? (Number(value) * clamp((at - SLIDE) / COUNT, 0, 1)).toFixed(1) : value;
  const large = wrap(value ?? shown, r.w, { size: 16 });
  const size = large.length <= 2 && large.every((l) => textWidth(l, { size: 16 }) <= r.w) ? 16 : 8;
  const lines = [
    ...wrap(name, r.w, small).map((s) => ({ s, tall: 10, color: C.white, o: small })),
    ...wrap(shown, r.w, { size }).map((s) => ({ s, tall: size + 2, color: value ? C.gold : C.grey, o: { ...big, size } })),
    ...wrap(value ? [unit, feat].filter(Boolean).join(' ') : 'STILL TO BEAT', r.w, small).map((s) => ({ s, tall: 9, color: C.pink, o: small })),
  ];
  // What it was for goes first where there is no room for it.
  while (lines.at(-1)!.color === C.pink && lines.reduce((sum, l) => sum + l.tall, 0) > r.h) lines.pop();
  let y = r.y + (r.h - lines.reduce((sum, l) => sum + l.tall, 0)) / 2;
  for (const { s, tall, color, o } of lines) {
    text(g, s, r.x, Math.round(y + tall / 2), color, o);
    y += tall;
  }
}
