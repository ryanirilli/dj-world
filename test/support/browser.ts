import { vi } from 'vitest';

/**
 * Just enough of a browser to run the real game in Node: a canvas that takes every drawing call and shows
 * nothing, sound that makes none, and a clock that only moves when a test says so.
 */

type Listener = (event: unknown) => void;

/** Answers to any method call, and remembers any value written to it. */
function anything<T extends object>(known: T): T {
  return new Proxy(known, {
    get: (target, key) => (key in target ? target[key as keyof T] : () => undefined),
    has: () => true,
  });
}

class FakeTarget {
  private readonly listeners = new Map<string, Listener[]>();
  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  removeEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((l) => l !== listener));
  }
  dispatchEvent(event: { type: string }): void {
    for (const listener of this.listeners.get(event.type) ?? []) listener(event);
  }
}

const COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Takes the drawing calls the game makes, and complains where the real canvas would only draw wrongly without
 * a word: at numbers that aren't, and at colours that aren't.
 */
class FakeContext {
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  font = '';
  textBaseline = '';
  private color: unknown = '#000000';
  private readonly good = new Set<unknown>();

  get fillStyle(): unknown {
    return this.color;
  }
  set fillStyle(color: unknown) {
    this.color = color;
    if (this.good.has(color)) return;
    if (!color || (typeof color === 'string' && !COLOR.test(color))) throw new Error(`Not a colour: ${String(color)}`);
    this.good.add(color);
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    // One number that isn't spoils the sum, and this runs millions of times.
    if (!Number.isFinite(x + y + w + h)) throw new Error(`fillRect(${x}, ${y}, ${w}, ${h})`);
  }
  rect(x: number, y: number, w: number, h: number): void {
    this.fillRect(x, y, w, h);
  }
  translate(x: number, y: number): void {
    this.fillRect(x, y, 0, 0);
  }
  drawImage(image: unknown, x: number, y: number): void {
    if (!(image instanceof FakeCanvas)) throw new Error('drawImage without a picture');
    this.fillRect(x, y, image.width, image.height);
  }
  getImageData(_x: number, _y: number, w: number, h: number): { data: Uint8ClampedArray } {
    return { data: new Uint8ClampedArray(w * h * 4) };
  }
  measureText(s: string): { width: number } {
    return { width: s.length * 8 };
  }
  createPattern(): object {
    return {};
  }
  save(): void {}
  restore(): void {}
  beginPath(): void {}
  clip(): void {}
  scale(): void {}
  setTransform(): void {}
  clearRect(): void {}
  putImageData(): void {}
  fillText(): void {}
}

export class FakeCanvas extends FakeTarget {
  width = 300;
  height = 150;
  style = {};
  private context: object | null = null;
  getContext(): object {
    return (this.context ??= new FakeContext());
  }
  toBlob(done: (blob: Blob | null) => void): void {
    done(null);
  }
  getBoundingClientRect(): { left: number; top: number } {
    return { left: 0, top: 0 };
  }
}

class FakeAudioBuffer {
  readonly length: number;
  readonly sampleRate: number;
  readonly numberOfChannels: number;
  private readonly channels: Float32Array[];
  constructor(o: { length: number; sampleRate: number; numberOfChannels?: number }) {
    this.length = o.length;
    this.sampleRate = o.sampleRate;
    this.numberOfChannels = o.numberOfChannels ?? 1;
    this.channels = Array.from({ length: this.numberOfChannels }, () => new Float32Array(o.length));
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel]!;
  }
  copyToChannel(from: Float32Array, channel: number): void {
    this.channels[channel]!.set(from.subarray(0, this.length));
  }
}

const audioNode = (): object => {
  const param = () => anything({ value: 0 });
  return anything({
    connect: (to: object) => to,
    gain: param(),
    frequency: param(),
    playbackRate: param(),
    detune: param(),
    Q: param(),
    pan: param(),
    delayTime: param(),
    threshold: param(),
    ratio: param(),
    attack: param(),
    release: param(),
    knee: param(),
  });
};

class FakeSource {}

/** Low, so that decoding a whole song takes no time. */
const RATE = 3000;

/** A worker that does nothing until a test speaks for it. */
export class FakeWorker {
  static made: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  readonly asked: { type: string; id?: number }[] = [];
  terminated = false;
  constructor() {
    FakeWorker.made.push(this);
  }
  postMessage(message: { type: string }): void {
    this.asked.push(message);
  }
  terminate(): void {
    this.terminated = true;
  }
}

export interface Browser {
  canvas: FakeCanvas;
  /** Lets seconds pass, one frame at a time. */
  run(seconds: number, dt?: number): void;
  resize(width: number, height: number): void;
}

/** Puts the fake browser in place of the globals. Undo it with `vi.unstubAllGlobals()`. */
export function openBrowser(width = 1280, height = 720): Browser {
  let clock = 1;
  let frames: ((now: number) => void)[] = [];
  const window = Object.assign(new FakeTarget(), { innerWidth: width, innerHeight: height, scrollTo: () => undefined });
  const body = { append: () => undefined };
  const element = () =>
    Object.assign(new FakeTarget(), {
      style: {},
      value: '',
      setAttribute: () => undefined,
      focus: () => undefined,
      select: () => undefined,
      blur: () => undefined,
      remove: () => undefined,
    });
  const document = Object.assign(new FakeTarget(), {
    baseURI: 'http://game/',
    body,
    hidden: false,
    documentElement: {},
    activeElement: null,
    createElement: (tag: string) => (tag === 'canvas' ? new FakeCanvas() : element()),
  });
  class FakeAudioContext {
    readonly sampleRate = RATE;
    readonly state = 'running';
    readonly destination = audioNode();
    readonly outputLatency = 0;
    readonly baseLatency = 0;
    get currentTime(): number {
      return clock;
    }
    resume = async () => undefined;
    suspend = async () => undefined;
    decodeAudioData = async () => {
      const song = new FakeAudioBuffer({ length: RATE * 200, sampleRate: RATE, numberOfChannels: 2 });
      // The click that tools/prepare-track.py puts at the front.
      for (const channel of [0, 1]) song.getChannelData(channel)[0] = 1;
      return song;
    };
    createGain = audioNode;
    createDelay = audioNode;
    createOscillator = audioNode;
    createBufferSource = audioNode;
    createBiquadFilter = audioNode;
    createDynamicsCompressor = audioNode;
  }
  class FakeInput extends FakeTarget {}
  const globals = {
    window,
    document,
    HTMLInputElement: FakeInput,
    AudioContext: FakeAudioContext,
    AudioBuffer: FakeAudioBuffer,
    AudioBufferSourceNode: FakeSource,
    Worker: FakeWorker,
    navigator: { userAgent: 'test', maxTouchPoints: 0 },
    matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ getPropertyValue: () => '0px' }),
    fetch: async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }),
    requestAnimationFrame: (frame: (now: number) => void) => frames.push(frame),
    performance: { now: () => clock * 1000 },
  };
  for (const [name, value] of Object.entries(globals)) vi.stubGlobal(name, value);
  return {
    canvas: new FakeCanvas(),
    run(seconds, dt = 1 / 30) {
      for (let t = 0; t < seconds; t += dt) {
        clock += dt;
        const now = frames;
        frames = [];
        for (const frame of now) frame(clock * 1000);
      }
    },
    resize(width, height) {
      Object.assign(window, { innerWidth: width, innerHeight: height });
      window.dispatchEvent({ type: 'resize' });
    },
  };
}
