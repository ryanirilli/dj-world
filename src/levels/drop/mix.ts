import { blip, hiss } from '../../audio/synth';
import type { Track } from '../../audio/Track';
import { roll } from './rules';

/** Where in the song the beat comes back: its fullest stretch, with a kick on all four beats. */
const DROP_FROM = 96;

/** Sounds that stop together. */
export interface Playing {
  stop(): void;
}

class Bus implements Playing {
  readonly out: GainNode;
  private sources: AudioScheduledSourceNode[] = [];

  constructor(
    private ctx: AudioContext,
    to: AudioNode,
    level: number,
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = level;
    this.out.connect(to);
  }

  play(source: AudioScheduledSourceNode, at: number, until?: number, offset = 0): void {
    if (source instanceof AudioBufferSourceNode) source.start(at, offset);
    else source.start(at);
    if (until !== undefined) source.stop(until);
    this.sources.push(source);
  }

  stop(): void {
    const { gain } = this.out;
    const t = this.ctx.currentTime;
    gain.setValueAtTime(gain.value, t);
    gain.linearRampToValueAtTime(0, t + 0.03);
    for (const s of this.sources) s.stop(t + 0.04);
    setTimeout(() => this.out.disconnect(), 80);
  }
}

function song(ctx: AudioContext, track: Track, from: number, to: number): AudioBufferSourceNode {
  const s = ctx.createBufferSource();
  s.buffer = track.buffer;
  s.loop = true;
  s.loopStart = (from * 60) / track.bpm;
  s.loopEnd = (to * 60) / track.bpm;
  return s;
}

/** The party heard through a wall, while the player is still putting the drop together. Starts on a downbeat. */
export function muffled(ctx: AudioContext, to: AudioNode, track: Track, at: number, fade = 0.4): Playing {
  const bus = new Bus(ctx, to, 0);
  bus.out.gain.setValueAtTime(0, at);
  bus.out.gain.linearRampToValueAtTime(0.6, at + fade);
  const wall = ctx.createBiquadFilter();
  wall.frequency.value = 260;
  const s = song(ctx, track, DROP_FROM, track.beats);
  s.connect(wall).connect(bus.out);
  bus.play(s, at, undefined, s.loopStart);
  return bus;
}

/** A vocal, and how many seconds of it come before its first syllable lands on the beat. */
export interface Sung {
  buffer: AudioBuffer;
  lead: number;
}

/** The vocal with an echo on it. Its first syllable lands at `at`, and the echo is cut at `until`. */
function sing(ctx: AudioContext, bus: Bus, { buffer, lead }: Sung, bpm: number, at: number, until: number): void {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  const room = ctx.createGain();
  room.gain.setValueAtTime(1, until - 0.01);
  room.gain.linearRampToValueAtTime(0, until);
  room.connect(bus.out);
  const echo = ctx.createDelay(1);
  echo.delayTime.value = (60 / bpm) * 0.75;
  const again = ctx.createGain();
  again.gain.value = 0.28;
  s.connect(room);
  s.connect(echo).connect(again).connect(echo);
  again.connect(room);
  bus.play(s, at - lead);
}

/** Just the vocal, on the beat at `at`. */
export function preview(ctx: AudioContext, to: AudioNode, vocal: Sung, bpm: number, at: number): Playing {
  const bus = new Bus(ctx, to, 1);
  sing(ctx, bus, vocal, bpm, at, at + vocal.buffer.duration + 1.5);
  return bus;
}

/** A crescendo that hangs at its peak until something is done about it. */
export interface Crescendo extends Playing {
  /** Slams it shut. */
  cut(at: number): void;
  /** Lets it wind down like a record that lost its motor. */
  collapse(): void;
}

/** Seconds the winding down takes. */
const WIND_DOWN = 0.9;

/** `build` beats of crescendo from `at`, and then `hold` more at its peak. */
export function crescendo(ctx: AudioContext, to: AudioNode, track: Track, build: number, hold: number, at: number): Crescendo {
  const beat = 60 / track.bpm;
  const peak = at + build * beat;
  const end = peak + hold * beat;
  const bus = new Bus(ctx, to, 1);
  // Everything goes into one fader.
  const rise = ctx.createGain();
  rise.connect(bus.out);

  // The song loses its bass bit by bit, so there is something to come back.
  const intro = song(ctx, track, 0, track.beats);
  const thin = ctx.createBiquadFilter();
  thin.type = 'highpass';
  thin.frequency.setValueAtTime(60, at);
  thin.frequency.exponentialRampToValueAtTime(2200, peak);
  const near = ctx.createGain();
  near.gain.setValueAtTime(0.35, at);
  near.gain.linearRampToValueAtTime(1.3, peak);
  intro.connect(thin).connect(near).connect(rise);
  bus.play(intro, at, end);

  // A drum roll that speeds up and climbs.
  const drums = ctx.createGain();
  drums.connect(rise);
  for (const h of roll(build, hold)) {
    const t = at + h.beat * beat;
    const level = 0.12 + 0.75 * h.t ** 1.4;
    hiss(ctx, drums, t, { level, attack: 0.002, decay: 0.11, freq: 1500 + 1500 * h.t });
    blip(ctx, drums, t, 50 + 19 * h.t, level, 0.09);
  }

  // Wind, and a note sliding up two octaves.
  const wind = ctx.createGain();
  wind.gain.setValueAtTime(0.01, at);
  wind.gain.exponentialRampToValueAtTime(0.5, peak);
  const noise = ctx.createBufferSource();
  const hush = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate });
  const data = hush.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = hush;
  noise.loop = true;
  const sweep = ctx.createBiquadFilter();
  sweep.type = 'bandpass';
  sweep.frequency.setValueAtTime(400, at);
  sweep.frequency.exponentialRampToValueAtTime(7000, peak);
  noise.connect(sweep).connect(wind).connect(rise);
  bus.play(noise, at, end);
  const siren = ctx.createOscillator();
  siren.type = 'sawtooth';
  siren.frequency.setValueAtTime(220, at);
  siren.frequency.exponentialRampToValueAtTime(880, peak);
  const swell = ctx.createGain();
  swell.gain.setValueAtTime(0.006, at);
  swell.gain.exponentialRampToValueAtTime(0.16, peak);
  siren.connect(swell).connect(rise);
  bus.play(siren, at, end);

  /** Slides a dial from where it is now to `value`. */
  const slide = (dial: AudioParam, value: number, over: number) => {
    const t = ctx.currentTime;
    const from = dial.value;
    dial.cancelScheduledValues(t);
    dial.setValueAtTime(from, t);
    dial.linearRampToValueAtTime(value, t + over);
  };
  return {
    stop: () => bus.stop(),
    cut(t) {
      rise.gain.setValueAtTime(1, t);
      rise.gain.linearRampToValueAtTime(0, t + 0.012);
    },
    collapse() {
      slide(drums.gain, 0, 0.03);
      slide(wind.gain, 0, 0.3);
      slide(intro.playbackRate, 0.05, WIND_DOWN);
      slide(siren.frequency, 40, WIND_DOWN);
      slide(rise.gain, 0, WIND_DOWN);
    },
  };
}

/** The vocal with its first syllable at `at`, and then the song at its fullest from a downbeat at `drop`. */
export function release(ctx: AudioContext, to: AudioNode, track: Track, vocal: Sung, at: number, drop: number): Playing {
  const bus = new Bus(ctx, to, 1);
  sing(ctx, bus, vocal, track.bpm, at, drop);
  const full = song(ctx, track, DROP_FROM, track.beats);
  full.connect(bus.out);
  bus.play(full, drop, undefined, full.loopStart);
  // A boom and a crash under the first kick.
  const boom = ctx.createOscillator();
  boom.frequency.setValueAtTime(110, drop);
  boom.frequency.exponentialRampToValueAtTime(32, drop + 0.5);
  const thud = ctx.createGain();
  thud.gain.setValueAtTime(0.7, drop);
  thud.gain.exponentialRampToValueAtTime(0.001, drop + 1.1);
  boom.connect(thud).connect(bus.out);
  bus.play(boom, drop, drop + 1.15);
  hiss(ctx, bus.out, drop, { level: 0.4, attack: 0.002, decay: 1.8, freq: 5200 });
  return bus;
}
