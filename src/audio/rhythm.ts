/**
 * Puts a spoken line on the beat. The voice model says when each sound begins, so every syllable can
 * be given a place on a grid of sixteenth notes and the voice stretched or squeezed to land there.
 */

export interface Syllable {
  /** Where its vowel begins, in seconds. That is the moment a listener hears the syllable land. */
  at: number;
  /** For the first syllable of a word, where the word begins. Pauses only go between words. */
  word: number | null;
  /** How strongly it is stressed, from 0 to 1. */
  stress: number;
  /** True after a comma, where a listener expects a rest. */
  rest: boolean;
}

export interface Groove {
  /** How much faster than it was said. */
  pace: number;
  /** The longest the last syllable may ring, in beats. */
  hold: number;
}

const VOWELS = new Set('AIOQWYᵊaeiouyæɑɐɒɔəɚɛɜɨɪʊʌᵻøœɵɤɯ');

/** The model's sounds are heard this many seconds before its own lengths say. Measured over all eight voices. */
const EARLY = 0.08;

/** Finds the syllables in the sounds of a line, given how long each lasts, starting from `time`. */
export function syllables(sounds: string, lengths: number[], time = EARLY): Syllable[] {
  const found: Syllable[] = [];
  time -= EARLY;
  // A strong vowel is already heard where its stress mark is.
  let mark: number | null = null;
  let word: number | null = time;
  let stress = 0;
  let rest = false;
  [...sounds].forEach((sound, i) => {
    const next = time + (lengths[i] ?? 0);
    if (sound === 'ˈ' || sound === 'ˌ') {
      stress = sound === 'ˈ' ? 1 : 0.6;
      mark = time;
    } else if (VOWELS.has(sound)) {
      found.push({ at: mark ?? time, word, stress, rest });
      word = null;
      mark = null;
      stress = 0;
      rest = false;
    } else if (/[\s;:,.!?…—]/.test(sound)) {
      word = next;
      rest ||= sound !== ' ' && found.length > 0;
    }
    time = next;
  });
  return found;
}

/** Where the loudness of the vowels is measured, in hertz, and how often, in seconds. */
const BAND = [250, 1500] as const;
const LOOK = 0.002;
/** How far a syllable may move to meet the sound, in seconds. */
const REACH = 0.06;

/** Moves every syllable to where its vowel can really be heard to begin. */
export function settle(line: Syllable[], samples: Float32Array, rate: number): Syllable[] {
  // Two passes of a simple filter at each end leave little but the vowels.
  const [low, high] = BAND.map((f) => 1 - Math.exp((-2 * Math.PI * f) / rate)) as [number, number];
  const size = Math.round(LOOK * rate);
  const loud = new Float32Array(Math.ceil(samples.length / size));
  let [a, b, c, d] = [0, 0, 0, 0];
  samples.forEach((v, i) => {
    a += (v - a) * high;
    b += (a - b) * high;
    c += (b - c) * low;
    const once = b - c;
    d += (once - d) * low;
    loud[Math.floor(i / size)]! += (once - d) ** 2 / size;
  });
  const near = (i: number, reach: number) => {
    let sum = 0;
    for (let j = i - reach; j <= i + reach; j++) sum += loud[j] ?? 0;
    return sum / (reach * 2 + 1);
  };
  const top = Math.sqrt(loud.reduce((m, _, i) => Math.max(m, near(i, 5)), 1e-9));
  const level = Float32Array.from(loud, (_, i) => Math.log(Math.sqrt(near(i, 5)) / top + 0.03));
  const at = (i: number) => level[Math.max(0, Math.min(level.length - 1, i))]!;
  let before = -Infinity;
  return line.map((s) => {
    let best = -Infinity;
    let found = s.at;
    for (let move = -REACH; move <= REACH; move += LOOK) {
      const i = Math.round((s.at + move) / LOOK);
      const rise = at(i + 6) - at(i - 6) - 0.8 * (move / REACH) ** 2;
      if (rise > best && s.at + move > before + 0.05) [best, found] = [rise, s.at + move];
    }
    const word = s.word === null ? null : Math.max(0, Math.min(found, Math.max(s.word, before + 0.03)));
    before = found;
    return { ...s, at: Math.max(0, found), word };
  });
}

/** Sixteenth notes in a beat. */
const STEPS = 4;

/** The beat each syllable lands on, counted from the first downbeat. */
export function place(line: Syllable[], bpm: number, pace: number, most: number): number[] {
  if (!line.length) return [];
  const steps = Math.max(line.length * 2, Math.floor(most * STEPS));
  const lastStressed = line.reduce((last, s, i) => (s.stress >= (line[last]?.stress ?? 0) * 0.6 ? i : last), 0);
  /** What it costs for syllable `i` to land on `step`: strong ones want the beat, weak ones the gaps. */
  const seat = (i: number, step: number): number => {
    const { stress } = line[i]!;
    const [strong, weak] = step % STEPS === 0 ? [0, 0.2] : step % 2 === 0 ? [0.35, 0] : [1.6, 0.15];
    return strong! * stress + weak! * (1 - stress) + (i === lastStressed && step % STEPS ? 2.5 : 0);
  };
  // The cheapest way to reach every step with every syllable, one syllable at a time.
  let cost = Array.from({ length: steps }, (_, step) => (step === 0 ? 0 : step === 2 && line[0]!.stress < 0.5 ? 0.1 : Infinity));
  const back: number[][] = [];
  for (let i = 1; i < line.length; i++) {
    const natural = Math.max(line[i]!.rest ? STEPS : 0.5, ((line[i]!.at - line[i - 1]!.at) / pace) * (bpm / 60) * STEPS);
    const from: number[] = [];
    cost = cost.map((_, step) => {
      let best = Infinity;
      for (let before = 0; before < step; before++) {
        const c = cost[before]! + 2.2 * Math.log2((step - before) / natural) ** 2;
        if (c < best) [best, from[step]] = [c, before];
      }
      return best + seat(i, step);
    });
    back.unshift(from);
  }
  let step = cost.indexOf(Math.min(...cost));
  // No room: squeeze them in evenly.
  if (cost[step] === Infinity) return line.map((_, i) => (i * most) / line.length);
  const beats = [step / STEPS];
  for (const from of back) beats.unshift((step = from[step]!) / STEPS);
  return beats;
}

/** One stretch of the new line and the stretch of the old one it is made from, in seconds. A pause has no old one. */
export interface Piece {
  to: [number, number];
  from: [number, number] | null;
}

export interface Timing {
  pieces: Piece[];
  /** Seconds before the first downbeat that the new line starts, for the sounds before its first vowel. */
  lead: number;
  /** When each word begins to sound, in seconds from the start of the new line. */
  words: number[];
}

/** Slower than this sounds drawn out, so what is left over becomes a pause before the next word. */
const SLOWEST = 1.12;
/** The start of a word is what makes it clear, so it is hurried less than the rest. */
const START_FASTEST = 0.72;

/** Works out which part of the old line plays when, so that every syllable lands on its beat. */
export function align(line: Syllable[], beats: number[], bpm: number, length: number, groove: Groove): Timing {
  if (!line.length) return { pieces: [{ to: [0, length], from: [0, length] }], lead: 0, words: [0] };
  const beat = 60 / bpm;
  const first = line[0]!.at;
  const lead = Math.min(first, 0.16);
  const pieces: Piece[] = [{ to: [0, lead], from: [first - lead, first] }];
  const words = [0];
  const when = (i: number) => lead + beats[i]! * beat;
  const start = when(0);
  if (start > lead) { for (const p of pieces) p.to = [p.to[0] + start - lead, p.to[1] + start - lead]; }

  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1]!.at, line[i]!.at];
    const [begin, end] = [when(i - 1), when(i)];
    const { word } = line[i]!;
    const cut = word === null ? to : Math.max(from + 0.02, Math.min(to, word));
    const rate = (end - begin) / (to - from);
    const opening = (to - cut) * Math.min(1, Math.max(START_FASTEST, rate));
    const room = Math.max(0.03, end - begin - opening);
    const body = word === null ? room : Math.min(room, (cut - from) * SLOWEST);
    pieces.push({ to: [begin, begin + body], from: [from, cut] });
    if (body < room) pieces.push({ to: [begin + body, begin + room], from: null });
    if (word !== null) {
      pieces.push({ to: [begin + room, end], from: [cut, to] });
      words.push(begin + room);
    }
  }

  // The last syllable rings, but not for long.
  const last = line[line.length - 1]!.at;
  const begin = when(line.length - 1);
  const tail = length - last;
  const ring = Math.min(tail * 1.5, Math.max(tail / groove.pace, groove.hold * beat));
  pieces.push({ to: [begin, begin + ring], from: [last, length] });
  return { pieces: pieces.filter((p) => p.to[1] > p.to[0]), lead, words };
}
