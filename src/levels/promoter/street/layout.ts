import { clamp } from '../../../core/math';

/** Where things are on the street, from the back to the front. */
export interface StreetLayout {
  /** Top of the picture, under the play screen's bar. */
  top: number;
  /** Where the pavement begins. */
  wall: number;
  /** Height of one lane. */
  pitch: number;
  /** The kerb, below the last lane. */
  kerb: number;
  /** Where the road ends, or the buttons begin. */
  bottom: number;
}

export const laneTop = (l: StreetLayout, lane: number): number => l.wall + 4 + lane * l.pitch;
/** Where feet go in a lane. */
export const laneFloor = (l: StreetLayout, lane: number): number => laneTop(l, lane) + l.pitch - 5;

/** What everything far away fades into. */
export const HAZE = '#c9e6cc';

/** The road that crosses behind the pavement, the corner of the avenue, and the point it all runs to. */
export function plan(w: number, l: StreetLayout) {
  const tall = l.wall - l.top;
  const road = Math.round(clamp(tall * 0.13, 9, 20));
  const base = l.wall - road;
  return { tall, road, base, cx: Math.round(w / 2), half: Math.round(clamp(w * 0.23, 36, 104)), hy: base - Math.round(clamp(tall * 0.17, 12, 26)) };
}

export type Plan = ReturnType<typeof plan>;
