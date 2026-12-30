import { box, C, type G, text } from './pixels';

export const CLOCK = { w: 42, h: 23 };
/** Seconds left at which the clock turns red. */
const HURRY = 10;

/** Whole seconds counting down in a box, with the middle of its top at (cx, y). They flash near the end, while it is `running`. */
export function drawClock(g: G, cx: number, y: number, seconds: number, running: boolean): void {
  const left = Math.ceil(seconds);
  const hurry = left <= HURRY && running;
  const flash = hurry && Math.floor(seconds * 4) % 2 === 0;
  box(g, cx - CLOCK.w / 2, y, CLOCK.w, CLOCK.h, C.black, hurry ? C.red : C.white);
  text(g, String(left), cx + 1, y + 12, flash ? C.white : hurry ? C.red : C.gold, { size: 16 });
}
