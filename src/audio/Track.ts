export const PEAKS_PER_BEAT = 48;

/** A song cut to a loop by tools/prepare-track.py, which prints the BPM and beats to put here. */
export interface TrackSource {
  title: string;
  url: string;
  bpm: number;
  beats: number;
}

/** A looping piece of music with its waveform. Beat 0 is the very first sample. */
export interface Track extends TrackSource {
  buffer: AudioBuffer;
  /** Loudness per slice of a beat, 0 to 1: the kick and bass, and the whole mix. */
  low: Float32Array;
  full: Float32Array;
}

/** The loop starts this long after the click at the front of the file. */
const MARKER_LEAD = 0.15;
const MARKER_SEARCH = 0.27;

export async function loadTrack(ctx: BaseAudioContext, source: TrackSource): Promise<Track> {
  const response = await fetch(source.url);
  if (!response.ok) throw new Error(`Could not load ${source.title}: ${response.status}`);
  const file = await ctx.decodeAudioData(await response.arrayBuffer());
  const rate = file.sampleRate;

  // Browsers pad the front of an MP3 by different amounts, which would knock the beats out of line.
  const head = file.getChannelData(0).subarray(0, Math.round(MARKER_SEARCH * rate));
  let marker = 0;
  head.forEach((v, i) => {
    if (Math.abs(v) > Math.abs(head[marker]!)) marker = i;
  });
  if (Math.abs(head[marker]!) < 0.5) throw new Error(`${source.title} has no start marker. Was it made with prepare-track.py?`);

  const start = marker + Math.round(MARKER_LEAD * rate);
  const length = Math.round(((source.beats * 60) / source.bpm) * rate);
  const buffer = new AudioBuffer({ numberOfChannels: file.numberOfChannels, length, sampleRate: rate });
  for (let c = 0; c < file.numberOfChannels; c++) {
    buffer.copyToChannel(file.getChannelData(c).subarray(start, start + length), c);
  }
  return { ...source, buffer, ...measure(buffer, source.beats) };
}

function measure(buffer: AudioBuffer, beats: number): { low: Float32Array; full: Float32Array } {
  const data = buffer.getChannelData(0);
  const slices = beats * PEAKS_PER_BEAT;
  const low = new Float32Array(slices);
  const full = new Float32Array(slices);
  const k = 1 - Math.exp((-2 * Math.PI * 140) / buffer.sampleRate);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    lp1 += k * (v - lp1);
    lp2 += k * (lp1 - lp2);
    const n = Math.min(slices - 1, Math.floor((i / data.length) * slices));
    if (Math.abs(v) > full[n]!) full[n] = Math.abs(v);
    if (Math.abs(lp2) > low[n]!) low[n] = Math.abs(lp2);
  }
  const normalise = (a: Float32Array) => {
    const max = a.reduce((m, v) => Math.max(m, v), 0.0001);
    for (let i = 0; i < a.length; i++) a[i]! /= max;
  };
  normalise(low);
  normalise(full);
  return { low, full };
}
