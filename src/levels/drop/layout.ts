import type { Stage } from '../../art/stage';
import { ENERGIES, type Mood } from '../../audio/energy';
import { VOICES } from '../../audio/Singer';
import { clamp } from '../../core/math';
import { inside, type Rect, type View } from '../../core/View';
import { RULES } from './rules';

export const MOODS = Object.keys(ENERGIES) as Mood[];

/** Something to press. A number is one of the voices. */
export type Control = 'words' | 'play' | 'stop' | Mood | number;

export interface Layout {
  stage: Stage;
  /** Where the console under the stage begins. */
  panel: number;
  /** How tall the crowd is. */
  crowd: number;
  timeline: Rect;
  buttons: Record<Exclude<Control, number>, Rect>;
  voices: Rect[];
}

/**
 * From the bottom up: the words and play, the moods, the voices, the timeline, and the stage in the space that is
 * left. During a performance the words make room for a stop button, well away from where play was.
 */
export function layout(view: View, hud: Rect, performing = false): Layout {
  const { w, safe } = view;
  const width = Math.min(safe.w - 14, 360);
  const x = Math.round(safe.x + (safe.w - width) / 2);

  const bh = Math.max(20, Math.round(clamp(safe.h * 0.11, view.css(44), view.css(58))));
  const by = Math.round(safe.y + safe.h - 6 - bh);
  const play = Math.round(width * 0.27);
  const stop = Math.max(bh, view.css(44));
  const aside = performing ? stop + 4 : 0;

  // On a phone on its side the moods sit beside the voices, as there is no height to spare.
  const beside = safe.h < view.css(480);
  const fh = Math.max(24, view.css(44));
  const mh = beside ? fh : Math.max(18, view.css(40));
  const my = by - 5 - mh;
  const mx = beside ? x + Math.round(width * 0.6) + 4 : x;
  const mw = (x + width - mx + 3) / MOODS.length;
  const mood = (i: number): Rect => ({ x: Math.round(mx + i * mw), y: my, w: Math.round((i + 1) * mw) - Math.round(i * mw) - 3, h: mh });

  const fw = (beside ? Math.round(width * 0.6) : width) / VOICES.length;
  const fy = beside ? my : my - 5 - fh;
  const voices = VOICES.map((_, i) => ({ x: Math.round(x + i * fw), y: fy, w: Math.round((i + 1) * fw) - Math.round(i * fw), h: fh }));

  const th = Math.round(clamp(safe.h * 0.14, view.css(44), view.css(78)));
  const timeline = { x, y: fy - 8 - th, w: width, h: th };
  const panel = timeline.y - 8;
  // The stage starts under the buttons at the top, or between them where height is short.
  const top = beside ? safe.y : hud.y + hud.h;
  const crowd = Math.round(clamp((panel - top) * 0.3, panel - top < 74 ? 12 : 24, 88));
  return {
    stage: { area: { x: 0, y: 0, w, h: panel }, booth: panel - crowd + 6, truss: top + 6 },
    panel,
    crowd,
    timeline,
    voices,
    buttons: {
      stop: { x, y: by, w: performing ? stop : 0, h: bh },
      words: { x: x + aside, y: by, w: width - play - 5 - aside, h: bh },
      play: { x: x + width - play, y: by, w: play, h: bh },
      chill: mood(0),
      pumped: mood(1),
      hyped: mood(2),
    },
  };
}

export const rectOf = ({ voices, buttons }: Layout, control: Control): Rect => (typeof control === 'number' ? voices[control]! : buttons[control]);

/** What is under a finger. */
export function controlAt(l: Layout, x: number, y: number): Control | undefined {
  const voice = l.voices.findIndex((r) => inside(r, x, y));
  return voice >= 0 ? voice : ([...MOODS, 'stop', 'words', 'play'] as const).find((b) => inside(l.buttons[b], x, y, 1));
}

/** Beats the timeline has room for: the longest crescendo and vocal, and a bar of the drop. */
export const ROOM = RULES.buildMax + RULES.vocalMax + 4;
/** From beats to the place on the timeline, and back. */
export const xOf = (r: Rect, beat: number): number => Math.round(r.x + (beat / ROOM) * r.w);
export const beatAt = (r: Rect, x: number): number => ((x - r.x) / r.w) * ROOM;
