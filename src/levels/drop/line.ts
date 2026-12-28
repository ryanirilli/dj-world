import readySyllables from '../../assets/voices/let-the-beat-drop/syllables.json';
import { deliver, ENERGIES, type Mood } from '../../audio/energy';
import { align, place, settle, type Syllable } from '../../audio/rhythm';
import { VOICE_RATE, type Singer } from '../../audio/Singer';
import { NEON_SPIN_CYCLE } from '../../audio/tracks';
import { peaks, tidy } from '../../audio/vocal';
import type { Sung } from './mix';
import { fitVocal, RULES } from './rules';

/** From words to a vocal that lands on the beat. */

/** A line as it was said, before it is performed. */
export interface Line {
  samples: Float32Array;
  rate: number;
  syllables: Syllable[];
  words: string;
}

/** A line in the mood it was asked for, ready to play. */
export interface Vocal extends Sung {
  /** Beats it takes up on the timeline. */
  beats: number;
  peaks: number[];
  words: string;
  /** When each word is heard, in seconds from the start. */
  cues: number[];
}

/** This line comes recorded in every voice, so there is a vocal before the voices load, or if they can't. */
export const READY_LINE = 'Let the beat drop';
const READY = Object.values(import.meta.glob<string>('../../assets/voices/let-the-beat-drop/*.mp3', { eager: true, query: '?url', import: 'default' }));
/** Where the syllables of those recordings are, in the same order. */
const READY_SYLLABLES = readySyllables as Syllable[][];

/** How fast lines are said to begin with. Quick, as the beat won't wait. */
const SPEED = 1.15;
/** The beats a line has to land in, which leaves its last word room to ring. */
const LANDING = RULES.vocalMax - 0.75;

/** Has `words` said in one of the voices. Nothing comes back when there is nothing to hear in them. */
export async function sing(from: Singer, words: string, voice: number): Promise<Line | null> {
  const take = async (speed: number): Promise<Line | null> => {
    const said = await from.say(words, voice, speed);
    const clean = said && tidy(said.samples, VOICE_RATE, 30);
    return clean && { samples: clean.samples, rate: VOICE_RATE, syllables: settle(shift(said.syllables, clean.cut), clean.samples, VOICE_RATE), words };
  };
  const line = await take(SPEED);
  if (!line) return null;
  // A long line is said faster, rather than squeezed afterwards.
  const beats = ((line.samples.length / line.rate) * NEON_SPIN_CYCLE.bpm) / 60;
  return beats > LANDING ? ((await take(Math.min(1.8, (SPEED * beats) / LANDING))) ?? line) : line;
}

/** The syllables of a line that has lost `cut` seconds off its front. */
const shift = (line: Syllable[], cut: number): Syllable[] =>
  line.map((s) => ({ ...s, at: Math.max(0, s.at - cut), word: s.word === null ? null : Math.max(0, s.word - cut) }));

/** The ready line, as recorded in one voice. */
export async function readyMade(ctx: BaseAudioContext, voice: number): Promise<Line | null> {
  const response = await fetch(READY[voice]!);
  if (!response.ok) throw new Error(`Could not load a vocal: ${response.status}`);
  const file = await ctx.decodeAudioData(await response.arrayBuffer());
  const clean = tidy(file.getChannelData(0), file.sampleRate, 5);
  return clean && { samples: clean.samples, rate: file.sampleRate, syllables: READY_SYLLABLES[voice]!, words: READY_LINE };
}

/** Performs a line: every syllable on the beat, with the energy of the mood. */
export function toVocal({ samples, rate, syllables, words }: Line, mood: Mood): Vocal {
  const { bpm } = NEON_SPIN_CYCLE;
  const energy = ENERGIES[mood];
  const beats = place(syllables, bpm, energy.pace, LANDING);
  const { pieces, lead, words: cues } = align(syllables, beats, bpm, samples.length / rate, energy);
  const sides = deliver(samples, rate, energy, pieces);
  const length = sides[0].length;
  const buffer = new AudioBuffer({ length, sampleRate: rate, numberOfChannels: 2 });
  const top = Math.max(...sides.map((s) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0.0001)));
  const fade = 0.05 * rate;
  sides.forEach((s, i) => buffer.copyToChannel(s.map((v, j) => (v * 0.9 * Math.min(1, (length - j) / fade)) / top), i));
  // The last word may ring a little into the drop, where it is cut.
  const taken = ((buffer.duration - lead) * bpm) / 60 - 0.1;
  return { buffer, lead, beats: fitVocal(taken), peaks: peaks(buffer.getChannelData(0), 48), words, cues };
}

/** How much of the line's text has been heard `seconds` into it, from 0 to 1. */
export function heardOf({ words, cues, buffer, lead }: Vocal, seconds: number): number {
  const parts = words.trim().split(/\s+/);
  const all = parts.reduce((sum, p) => sum + p.length + 1, 0);
  // "in the" can be said as one word, and "2" as another, so the two may not match up.
  if (parts.length !== cues.length) return (seconds - lead * 0.5) / Math.max(0.1, (cues[cues.length - 1] ?? 0) + 0.15 || buffer.duration);
  let letters = 0;
  parts.forEach((p, i) => (letters += seconds >= cues[i]! ? p.length + 1 : 0));
  return (letters - 0.5) / all;
}
