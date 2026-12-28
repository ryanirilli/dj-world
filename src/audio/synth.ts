/** Three small voices for the game's sound effects. Times are in seconds. */

let noiseCache: AudioBuffer | null = null;
function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseCache?.sampleRate === ctx.sampleRate) return noiseCache;
  const b = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate });
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseCache = b);
}

function envelope(ctx: BaseAudioContext, t: number, peak: number, attack: number, decay: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

/** Filtered noise, which with a slow attack sounds like a crowd. */
export function hiss(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  o: { level: number; attack: number; decay: number; freq: number },
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = o.freq;
  src.connect(f).connect(envelope(ctx, t, o.level, o.attack, o.decay)).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + o.attack + o.decay + 0.05);
}

export function blip(ctx: BaseAudioContext, out: AudioNode, t: number, midi: number, level: number, decay: number): void {
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  osc.connect(envelope(ctx, t, level, 0.003, decay)).connect(out);
  osc.start(t);
  osc.stop(t + decay + 0.05);
}

/** A note that drops in from above, like every laser in every arcade. */
export function zap(ctx: BaseAudioContext, out: AudioNode, t: number, midi: number, level: number): void {
  const osc = ctx.createOscillator();
  const f = 440 * 2 ** ((midi - 69) / 12);
  osc.type = 'square';
  osc.frequency.setValueAtTime(f * 4, t);
  osc.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  osc.connect(envelope(ctx, t, level, 0.003, 0.2)).connect(out);
  osc.start(t);
  osc.stop(t + 0.26);
}
