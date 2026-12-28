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

/** Speaks any line in a choice of voices. About 35 MB loads the first time; the browser keeps it. */
export class Singer {
  /** How much has loaded, from 0 to 1. */
  loaded = 0;
  readonly ready: Promise<void>;
  private worker: Worker;
  private waiting = new Map<number, (said: Said | null) => void>();
  private last = 0;

  constructor() {
    this.worker = new Worker(new URL('./speech.worker.ts', import.meta.url), { type: 'module' });
    this.ready = new Promise((resolve, reject) => {
      const fail = (message: string) => {
        this.worker.terminate();
        reject(new Error(message));
      };
      this.worker.onerror = (e) => fail(e.message || 'The voices could not start');
      this.worker.onmessage = ({ data }: MessageEvent<Answer>) => {
        if (data.type === 'progress') this.loaded = data.done;
        else if (data.type === 'failed') fail(data.message);
        else if (data.type === 'ready') {
          this.loaded = 1;
          resolve();
        } else {
          this.waiting.get(data.id)?.(data.samples && { samples: data.samples, syllables: data.syllables });
          this.waiting.delete(data.id);
        }
      };
    });
    // Whoever asks for a line hears about a failure. Nobody may be asking yet.
    this.ready.catch(() => {});
    const at = (url: string) => new URL(url, document.baseURI).href;
    this.ask({ type: 'load', model: at(model), styles: at(styles), wasm: at(wasm) });
  }

  /** The line as samples at VOICE_RATE, or null if there is nothing in it to say. */
  async say(text: string, voice: number, speed = 1): Promise<Said | null> {
    await this.ready;
    const id = ++this.last;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.ask({ type: 'say', id, text, voice, speed });
    });
  }

  private ask(message: Ask): void {
    this.worker.postMessage(message);
  }
}
