import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import model from '../assets/voices/kitten-nano.onnx?url';
import styles from '../assets/voices/styles.bin?url';
import type { Syllable } from './rhythm';
import type { Answer, Ask } from './speech.worker';

/** A line as it was said, and where its syllables are. */
export interface Said {
  samples: Float32Array;
  syllables: Syllable[];
}

/** In the order of styles.bin. */
export const VOICES = ['Max', 'Martha', 'Otis', 'Edith', 'Danny', 'Serena', 'Vincent', 'Eleanor'];
export const VOICE_RATE = 24000;

/** Somebody waiting for an answer from the worker. */
interface Waiting<T> {
  resolve(value: T): void;
  reject(reason: Error): void;
}

/**
 * Speaks any line in a choice of voices. About 35 MB loads the first time; the browser keeps it. Once it
 * has failed it stays that way, and every line asked of it is refused: make a new one to try again.
 */
export class Singer {
  /** How much has loaded, from 0 to 1. */
  loaded = 0;
  readonly ready: Promise<void>;
  private readonly worker: Worker;
  private readonly lines = new Map<number, Waiting<Said | null>>();
  private starting!: Waiting<void>;
  private failure: Error | null = null;
  private last = 0;

  constructor() {
    this.ready = new Promise((resolve, reject) => (this.starting = { resolve, reject }));
    // Whoever asks for a line hears about a failure. Nobody may be asking yet.
    this.ready.catch(() => {});
    this.worker = new Worker(new URL('./speech.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onerror = (e) => this.fail(e.message || 'The voices could not start');
    this.worker.onmessage = ({ data }: MessageEvent<Answer>) => this.hear(data);
    const at = (url: string) => new URL(url, document.baseURI).href;
    this.ask({ type: 'load', model: at(model), styles: at(styles), wasm: at(wasm) });
  }

  /** The line as samples at VOICE_RATE, or null if there is nothing in it to say. */
  async say(text: string, voice: number, speed = 1): Promise<Said | null> {
    await this.ready;
    if (this.failure) throw this.failure;
    const id = ++this.last;
    return new Promise((resolve, reject) => {
      this.lines.set(id, { resolve, reject });
      this.ask({ type: 'say', id, text, voice, speed });
    });
  }

  private ask(message: Ask): void {
    this.worker.postMessage(message);
  }

  private hear(answer: Answer): void {
    switch (answer.type) {
      case 'progress':
        this.loaded = answer.done;
        break;
      case 'ready':
        this.loaded = 1;
        this.starting.resolve();
        break;
      case 'failed':
        this.fail(answer.message);
        break;
      case 'said': {
        const { id, samples, syllables } = answer;
        this.lines.get(id)?.resolve(samples && { samples, syllables });
        this.lines.delete(id);
      }
    }
  }

  /** The worker can give up while it loads or, short of memory, at any moment after. Nobody is left waiting. */
  private fail(message: string): void {
    this.failure = new Error(message);
    this.worker.terminate();
    this.starting.reject(this.failure);
    for (const line of this.lines.values()) line.reject(this.failure);
    this.lines.clear();
  }
}
