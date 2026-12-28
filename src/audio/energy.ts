import type { Groove, Piece } from './rhythm';

/**
 * Turns a line that was simply said into one that is performed. People who get excited talk higher,
 * swing their pitch further, push their voice harder and hurry, so this does the same to a
 * recording: it cuts the voice into single vibrations and lays them out again.
 */

export interface Energy extends Groove {
  /** How far the pitch moves, in semitones, for a deep voice and for a high one. */
  lift: [number, number];
  /** How much wider the ups and downs get. */
  swing: number;
  /** Extra semitones by the end of the line. */
  climb: number;
  /** Above 1 the mouth sounds smaller and tighter, as when shouting. */
  mouth: number;
  /** Decibels added above 1.8 kHz, and how hard it is pushed into the ceiling. */
  bright: number;
  drive: number;
  /** Loudness of the crowd that joins in. */
  crowd: number;
}

export const ENERGIES = {
  chill: { lift: [-1.5, -2], swing: 0.8, climb: 0, pace: 1, hold: 0.8, mouth: 0.98, bright: -3, drive: 0, crowd: 0 },
  pumped: { lift: [4, 2.5], swing: 1.35, climb: 1, pace: 1.4, hold: 0.85, mouth: 1.03, bright: 7, drive: 1.6, crowd: 0 },
  hyped: { lift: [8, 4], swing: 1.5, climb: 2.5, pace: 1.5, hold: 0.95, mouth: 1.07, bright: 12, drive: 3.2, crowd: 0.36 },
} satisfies Record<string, Energy>;
export type Mood = keyof typeof ENERGIES;
const HIGHEST = 520;
const HOP = 0.005;

/** People in the crowd: how much later, higher and bigger-mouthed than the lead, and where they stand. */
const CROWD = [
  { late: 0.014, lift: -5, mouth: 0.86, side: -0.8 },
  { late: 0.024, lift: 3, mouth: 1.16, side: 0.8 },
  { late: 0.032, lift: -1.5, mouth: 0.94, side: 0.45 },
  { late: 0.019, lift: 1.2, mouth: 1.09, side: -0.4 },
];

/** The line on the left and right, performed. `pieces` say what plays when; without them it keeps its own time. */
export function deliver(samples: Float32Array, rate: number, energy: Energy, pieces?: Piece[]): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  pieces ??= [{ to: [0, samples.length / rate], from: [0, samples.length / rate] }];
  let voice = heard.get(samples);
  if (!voice) heard.set(samples, (voice = listen(samples, rate)));
  const lead = push(retell(samples, rate, voice, energy, pieces), rate, energy);
  if (!energy.crowd) return [lead, lead.slice()];
  const people = CROWD.map((p) => ({
    ...p,
    sound: push(
      retell(samples, rate, voice, { ...energy, lift: [energy.lift[0] + p.lift, energy.lift[1] + p.lift], mouth: energy.mouth * p.mouth }, pieces),
      rate,
      energy,
    ),
  }));
  const length = Math.max(lead.length, ...people.map((p) => p.sound.length + Math.round(p.late * rate)));
  const sides = [-1, 1].map((side) => {
    const out = new Float32Array(length);
    out.set(lead);
    for (const p of people) {
      const from = Math.round(p.late * rate);
      const level = energy.crowd * Math.sqrt((1 + side * p.side) / 2);
      for (let i = 0; i < p.sound.length; i++) out[from + i]! += p.sound[i]! * level;
    }
    return out;
  });
  return [sides[0]!, sides[1]!];
}

interface Voice {
  /** The usual pitch, in Hz. */
  middle: number;
  /** Where each vibration peaks, and how long it is, in samples. */
  marks: { at: number; period: number; voiced: boolean }[];
}

/** Listening is the slow part, so each line is listened to once, however often its mood changes. */
const heard = new WeakMap<Float32Array, Voice>();

function listen(x: Float32Array, rate: number): Voice {
  const rough = track(x, rate, 65, 480);
  const sorted = rough.filter((f) => f > 0).sort((a, b) => a - b);
  const middle = sorted[sorted.length >> 1] ?? 150;
  // A second look near the usual pitch, because the first can be an octave out here and there.
  const pitch = track(x, rate, Math.max(60, middle / 1.8), Math.min(520, middle * 1.9));
  // One stray frame isn't a vowel, or a gap in one.
  for (let i = 1; i < pitch.length - 1; i++) {
    if (!pitch[i - 1] && !pitch[i + 1]) pitch[i] = 0;
    else if (!pitch[i] && pitch[i - 1] && pitch[i + 1]) pitch[i] = (pitch[i - 1]! + pitch[i + 1]!) / 2;
  }
  const hop = HOP * rate;
  const pitchAt = (i: number) => pitch[Math.min(pitch.length - 1, Math.round(i / hop))] ?? 0;

  const marks: Voice['marks'] = [];
  const peakNear = (at: number, reach: number) => {
    let best = Math.round(at);
    for (let i = Math.max(0, Math.round(at - reach)); i <= Math.min(x.length - 1, at + reach); i++) if (x[i]! > (x[best] ?? -1)) best = i;
    return best;
  };
  let at = 0;
  let sounding = false;
  while (at < x.length) {
    const f = pitchAt(at);
    const period = f ? rate / f : 0.006 * rate;
    if (f) at = Math.max(peakNear(at, period * (sounding ? 0.2 : 0.5)), (marks[marks.length - 1]?.at ?? -1) + 1);
    sounding = f > 0;
    marks.push({ at, period, voiced: sounding });
    at += period;
  }

  return { middle, marks };
}

/** Finds the pitch by sliding the sound along itself until it matches. */
function track(x: Float32Array, rate: number, low: number, high: number): number[] {
  const step = Math.max(1, Math.round(rate / 8000));
  const r = rate / step;
  const size = Math.round(0.026 * r);
  const min = Math.floor(r / high);
  const max = Math.ceil(r / low);
  // Fewer samples are enough to hear a pitch. The silence on both ends saves checking for them.
  const pad = size + max + 2;
  const y = new Float32Array(Math.floor(x.length / step) + pad * 2);
  for (let i = 0; i < y.length - pad * 2; i++) {
    let sum = 0;
    for (let j = 0; j < step; j++) sum += x[i * step + j]!;
    y[pad + i] = sum / step;
  }
  const top = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const out: number[] = [];
  for (let t = 0; t * HOP * rate < x.length; t++) {
    const from = Math.min(y.length - pad, pad + Math.round(t * HOP * r - (size + max) / 2));
    let own = 0;
    for (let i = 0; i < size; i++) own += y[from + i]! ** 2;
    if (Math.sqrt(own / size) < top * 0.035) {
      out.push(0);
      continue;
    }
    const match: number[] = [];
    let best = 0;
    let other = 0;
    for (let i = 0; i < size; i++) other += y[from + min - 1 + i]! ** 2;
    for (let lag = min - 1; lag <= max + 1; lag++) {
      let both = 0;
      for (let i = 0; i < size; i++) both += y[from + i]! * y[from + i + lag]!;
      match.push(both / Math.sqrt(own * other + 1e-12));
      if (lag >= min && lag <= max) best = Math.max(best, match[match.length - 1]!);
      // The stretch it is compared with moves along by one.
      other = Math.max(0, other + (y[from + lag + size] ?? 0) ** 2 - y[from + lag]! ** 2);
    }
    // The first good match, since twice the length matches just as well.
    let k = 1;
    while (k < match.length - 2 && !(match[k]! > best * 0.9 && match[k]! >= match[k - 1]! && match[k]! >= match[k + 1]!)) k++;
    const bend = match[k - 1]! - 2 * match[k]! + match[k + 1]!;
    const lag = min - 1 + k + (bend < 0 ? (0.5 * (match[k - 1]! - match[k + 1]!)) / bend : 0);
    out.push(best > 0.6 ? r / lag : 0);
  }
  return out;
}

/** Lays the vibrations out again at the new pitch, each piece in its own time. */
function retell(x: Float32Array, rate: number, voice: Voice, e: Energy, pieces: Piece[]): Float32Array<ArrayBuffer> {
  const { marks, middle } = voice;
  // A deep voice has further to go than a high one: from about 100 Hz to about 230.
  const high = Math.min(1, Math.max(0, Math.log2(middle / 100) / 1.2));
  const lift = e.lift[0] + (e.lift[1] - e.lift[0]) * high;
  const out = new Float32Array(Math.ceil(pieces[pieces.length - 1]!.to[1] * rate));
  let k = 0;
  let n = 0;
  let place = 0;
  while (place < out.length) {
    while (n < pieces.length - 1 && place >= pieces[n]!.to[1] * rate) n++;
    const { to, from } = pieces[n]!;
    if (!from || place < to[0] * rate) {
      // Nothing to say until the next piece.
      place = Math.max(place + 1, (from ? to[0] : to[1]) * rate);
      continue;
    }
    const source = (from[0] + ((place / rate - to[0]) / (to[1] - to[0])) * (from[1] - from[0])) * rate;
    while (k < marks.length - 1 && Math.abs(marks[k + 1]!.at - source) <= Math.abs(marks[k]!.at - source)) k++;
    const m = marks[k]!;
    let ratio = 1;
    if (m.voiced) {
      const tone = 12 * Math.log2(rate / m.period / middle);
      const wanted = middle * 2 ** ((tone * e.swing + lift + (e.climb * source) / x.length) / 12);
      ratio = Math.min(HIGHEST, wanted) / (rate / m.period);
    }
    const mouth = m.voiced ? e.mouth : 1;
    const half = Math.floor(m.period);
    const center = Math.round(place);
    for (let d = -half; d <= half; d++) {
      const i = center + d;
      if (i < 0 || i >= out.length) continue;
      const p = m.at + d * mouth;
      const low = Math.floor(p);
      const v = (x[low] ?? 0) + ((x[low + 1] ?? 0) - (x[low] ?? 0)) * (p - low);
      out[i]! += v * (0.5 + 0.5 * Math.cos((Math.PI * d) / (half + 1))) / Math.sqrt(Math.max(1, ratio));
    }
    place += m.period / ratio;
  }
  return out;
}

/** Brighter, evenly loud, and up against the ceiling. */
function push(x: Float32Array<ArrayBuffer>, rate: number, e: Energy): Float32Array<ArrayBuffer> {
  // What is above the corner, turned up or down and put back.
  const a = Math.exp((-2 * Math.PI * 1800) / rate);
  const b = Math.exp((-2 * Math.PI * 110) / rate);
  const extra = 10 ** (e.bright / 20) - 1;
  let low = 0;
  let rumble = 0;
  let peak = 0.0001;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    low = v + (low - v) * a;
    rumble = v + (rumble - v) * b;
    x[i] = v + (v - low) * extra - (e.drive ? rumble : 0);
    peak = Math.max(peak, Math.abs(x[i]!));
  }
  if (!e.drive) return x.map((v) => (v / peak) * 0.8);
  // Quiet parts come up to meet the loud ones, as they do when someone shouts the whole line.
  const fall = Math.exp(-1 / (0.06 * rate));
  const rise = Math.exp(-1 / (0.004 * rate));
  let level = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]! / peak;
    const now = Math.abs(v);
    level = now + (level - now) * (now > level ? rise : fall);
    const even = v * Math.min(4, (Math.max(level, 0.05) / 0.5) ** -0.5);
    x[i] = Math.tanh(even * e.drive) / Math.tanh(e.drive);
  }
  return x;
}
