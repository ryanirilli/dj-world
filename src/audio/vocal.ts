/** Cleans up a vocal, so it starts the moment it is asked to and is loud enough to cut through. */

const SLICE = 0.01;
/** Quieter than this at its loudest, and nobody said anything. */
const SILENCE = 0.008;
const PAD_BEFORE = 0.03;
const PAD_AFTER = 0.12;
const FADE = 0.008;

/**
 * Cuts the silence off both ends, limits the length and evens out the level. `cut` is how many seconds
 * came off the front. Null if it is all silence.
 */
export function tidy(samples: Float32Array, rate: number, maxSeconds: number): { samples: Float32Array<ArrayBuffer>; cut: number } | null {
  const size = Math.max(1, Math.round(SLICE * rate));
  const loud: number[] = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += samples[j]! ** 2;
    loud.push(Math.sqrt(sum / size));
  }
  const top = loud.reduce((m, v) => Math.max(m, v), 0);
  if (top < SILENCE) return null;
  const heard = (v: number) => v > Math.max(SILENCE * 0.6, top * 0.08);
  let last = loud.length - 1;
  while (!heard(loud[last]!)) last--;
  const from = Math.max(0, Math.round(loud.findIndex(heard) * size - PAD_BEFORE * rate));
  const end = Math.round((last + 1) * size + PAD_AFTER * rate);
  const out = samples.slice(from, Math.min(samples.length, end, from + Math.floor(maxSeconds * rate)));

  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0.0001);
  const fade = Math.min(Math.round(FADE * rate), out.length >> 1);
  for (let i = 0; i < out.length; i++) out[i]! *= (0.9 / peak) * Math.min(1, i / fade, (out.length - 1 - i) / fade);
  return { samples: out, cut: from / rate };
}

/** Loudness in `n` equal slices, from 0 to 1, for drawing. */
export function peaks(samples: Float32Array, n: number): number[] {
  const all = Array.from({ length: n }, (_, i) => {
    let max = 0;
    for (let j = Math.floor((i * samples.length) / n); j < Math.floor(((i + 1) * samples.length) / n); j++) max = Math.max(max, Math.abs(samples[j]!));
    return max;
  });
  const top = Math.max(0.0001, ...all);
  return all.map((v) => v / top);
}
