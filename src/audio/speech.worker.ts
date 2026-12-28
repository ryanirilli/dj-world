/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm';
import { phonemize } from 'phonemizer';
import { syllables, type Syllable } from './rhythm';

/**
 * Turns text into a voice with the Kitten TTS 2 Nano model, on the player's own device. It runs in a
 * worker, so the game keeps drawing while it thinks.
 */

export type Ask =
  | { type: 'load'; model: string; styles: string; wasm: string }
  | { type: 'say'; id: number; text: string; voice: number; speed: number };
export type Answer =
  | { type: 'progress'; done: number }
  | { type: 'ready' }
  | { type: 'failed'; message: string }
  | { type: 'said'; id: number; samples: Float32Array<ArrayBuffer> | null; syllables: Syllable[] };

/** Each voice has one style per length of text, up to this many sounds. See tools/prepare-voices.py. */
const LENGTHS = 128;
const STYLE = 256;
const RATE = 24000;
/** The mark that ends every line, and the pause after it. */
const END = [10, 0];

/** The model's alphabet: runs of sounds, each with the number of the first one. */
const ALPHABET: [number, string][] = [
  [1, `;:,.!?ʕħ—…"()“” \u0303ʣʥʦʨᵝꭧAIˤʑʏ`],
  [31, `O`],
  [33, `Q`],
  [35, `ST`],
  [39, `W`],
  [41, `Yᵊabcdef`],
  [50, `hijklmnopqrstuvwxyzɑɐɒæ`],
  [75, `βɔɕç`],
  [80, `ɖðʤə`],
  [85, `ɚɛɜ`],
  [90, `ɟ`],
  [92, `ɡ`],
  [99, `ɥ`],
  [101, `ɨɪʝ`],
  [110, `ɯɰŋɳɲɴø`],
  [118, `ɸθœ`],
  [123, `ɹ`],
  [125, `ɾɻ`],
  [128, `ʁɽʂʃʈʧ`],
  [135, `ʊʋ`],
  [138, `ʌɣɤ`],
  [142, `χʎ`],
  [147, `ʒʔ`],
  [156, `ˈˌː`],
  [162, `ʰ`],
  [164, `ʲ`],
  [169, `↓`],
  [171, `→↗↘`],
  [177, `ᵻ`],
];
const NUMBER = new Map(ALPHABET.flatMap(([first, sounds]) => [...sounds].map((s, i) => [s, first + i] as const)));

/** eSpeak writes some sounds with two letters where the model has one. Longest first. */
const SPELLING: [RegExp, string][] = [
  [/ʔn\u0329/g, 'tᵊn'],
  [/ɜːɹ|ɜː/g, 'ɜɹ'],
  [/aɪ/g, 'I'],
  [/aʊ/g, 'W'],
  [/eɪ/g, 'A'],
  [/oʊ/g, 'O'],
  [/ɔɪ/g, 'Y'],
  [/dʒ/g, 'ʤ'],
  [/tʃ/g, 'ʧ'],
  [/əl/g, 'ᵊl'],
  [/(\S)\u0329/g, 'ᵊ$1'],
  [/ɚ/g, 'əɹ'],
  [/ɐ/g, 'ə'],
  [/r/g, 'ɹ'],
  [/ɾ/g, 'T'],
  [/ʔ/g, 't'],
  [/ɪə/g, 'iə'],
  [/[ː_]/g, ''],
];
/** Words that matter here and that eSpeak gets wrong. */
const KNOWN: Record<string, string> = { ibiza: 'ˌibˈizə' };

/**
 * The most memory the model may use, in pages of 64 KB: 512 MB. It needs about 160 MB, but its runtime
 * asks for room to grow to 4 GB, which iPhones can turn down.
 */
const MOST_MEMORY = 8192;
const { Memory } = WebAssembly;
WebAssembly.Memory = class extends Memory {
  constructor(d: WebAssembly.MemoryDescriptor) {
    super(d.maximum && d.maximum > MOST_MEMORY ? { ...d, maximum: MOST_MEMORY } : d);
  }
};

const post = (a: Answer, move: Transferable[] = []) => (self as DedicatedWorkerGlobalScope).postMessage(a, move);
let session: ort.InferenceSession;
let styles: Float32Array;

async function load({ model, styles: stylesUrl, wasm }: Extract<Ask, { type: 'load' }>): Promise<void> {
  // One thread: more need headers that a page inside another site doesn't get.
  ort.env.wasm.numThreads = 1;
  const got = [0, 0, 0];
  const size = [0, 0, 0];
  const files = await Promise.all(
    [model, stylesUrl, wasm].map(async (url, i) => {
      const response = await fetch(url);
      if (!response.ok || !response.body) throw new Error(`Could not load a voice file: ${response.status}`);
      const parts: Uint8Array<ArrayBuffer>[] = [];
      const reader = response.body.getReader();
      // A compressed file doesn't say how big it will be, so these are close guesses for that case.
      size[i] = Number(!response.headers.get('content-encoding') && response.headers.get('content-length')) || [17.4e6, 1e6, 14.8e6][i]!;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got[i]! += value.length;
        const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
        post({ type: 'progress', done: Math.min(0.97, sum(got) / Math.max(sum(size), 33.2e6 * 0.95)) });
      }
      return new Blob(parts).arrayBuffer();
    }),
  );
  ort.env.wasm.wasmBinary = files[2]!;
  styles = new Float32Array(files[1]!);
  session = await ort.InferenceSession.create(files[0]!, { executionProviders: ['wasm'] });
  post({ type: 'ready' });
}

/** Text to the sounds the model knows, keeping the punctuation that gives a line its tune. */
async function sounds(text: string): Promise<string[]> {
  let out = '';
  for (const part of text.split(/([;:,.!?…—]+|\bibiza\b)/i)) {
    const known = KNOWN[part.toLowerCase()];
    if (known) out += ` ${known}`;
    else if (/^[;:,.!?…—]/.test(part)) out += part[part.length - 1];
    else if (part.trim()) out += ` ${SPELLING.reduce((s, [from, to]) => s.replace(from, to), (await phonemize(part, 'en-us')).join(' '))}`;
  }
  return [...out.trim()].filter((c) => NUMBER.has(c));
}

async function say({ id, text, voice, speed }: Extract<Ask, { type: 'say' }>): Promise<void> {
  const line = await sounds(/[.!?,;:…]$/.test(text) ? text : `${text}!`);
  if (line.length < 2) return post({ type: 'said', id, samples: null, syllables: [] });
  const input = [0, ...line.map((c) => NUMBER.get(c)!), ...END];
  const row = (voice * LENGTHS + Math.min(input.length, LENGTHS) - 1) * STYLE;
  const result = await session.run({
    input_ids: new ort.Tensor('int64', BigInt64Array.from(input.map(BigInt)), [1, input.length]),
    style: new ort.Tensor('float32', styles.slice(row, row + STYLE), [1, STYLE]),
    speed: new ort.Tensor('float32', new Float32Array([speed]), [1]),
  });
  const [wave, lengths] = session.outputNames.map((name) => result[name]!.data);
  const samples = Float32Array.from(wave as Float32Array);
  // The last sound is the pause at the end, which can crackle.
  const frames = Array.from(lengths as ArrayLike<number | bigint>, Number);
  const total = frames.reduce((a, b) => a + b, 0);
  const cut = Math.round((samples.length * Math.max(0, frames[frames.length - 1]! - 1)) / Math.max(1, total));
  const said = samples.slice(0, samples.length - cut);
  // The first length is the mark that opens every line, before the first sound.
  const seconds = frames.map((n) => (n / Math.max(1, total)) * (samples.length / RATE));
  const parts = syllables(line.join(''), seconds.slice(1), seconds[0]);
  post({ type: 'said', id, samples: said, syllables: parts }, [said.buffer]);
}

// One thing at a time, in order.
let queue: Promise<void> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  queue = queue.then(async () => {
    try {
      await (data.type === 'load' ? load(data) : say(data));
    } catch (error) {
      console.error(error);
      post(data.type === 'load' ? { type: 'failed', message: String(error) } : { type: 'said', id: data.id, samples: null, syllables: [] });
    }
  });
};
