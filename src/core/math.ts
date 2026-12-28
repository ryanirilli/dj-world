/** Small sums that the whole game shares. */

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Frame-rate independent easing towards a target. */
export const approach = (v: number, target: number, rate: number, dt: number): number => lerp(v, target, 1 - Math.exp(-rate * dt));

/** What is left of `v` after whole steps of `n`, never below 0. The `%` of JavaScript keeps the sign. */
export const mod = (v: number, n: number): number => ((v % n) + n) % n;
/** How far `v` is past the last whole number: for a beat, how long ago it was. */
export const frac = (v: number): number => mod(v, 1);
/** Goes round and round a list, also backwards from the start. `n` is a whole number. */
export const cycle = <T>(all: ArrayLike<T>, n: number): T => all[mod(n, all.length)]!;

/** 1 on the beat, falling to 0 before the next. */
export const pulse = (beat: number): number => (1 - frac(beat)) ** 2;
/** True while everybody is up in the air: from a beat until almost halfway to the next. */
export const offTheFloor = (beat: number): boolean => frac(beat) < 0.45;

/** Same numbers every time, spread between 0 and 1. */
export const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
