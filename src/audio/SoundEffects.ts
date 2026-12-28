import { blip, hiss, zap } from './synth';

/** Every sound that isn't music. All of them are made here on the spot, none is a recording. */
export class SoundEffects {
  private readonly out: GainNode;

  constructor(
    private readonly ctx: AudioContext,
    master: GainNode,
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(master);
  }

  /** A button or a dial, higher when it goes up. */
  tick(up: boolean): void {
    blip(this.ctx, this.out, this.ctx.currentTime, up ? 88 : 76, 0.15, 0.06);
  }

  /** Someone took a flyer. The notes climb as the stack runs down. */
  handout(progress: number): void {
    const scale = [69, 72, 74, 76, 79, 81, 84];
    const note = scale[Math.min(scale.length - 1, Math.floor(progress * scale.length))]!;
    const t = this.ctx.currentTime;
    blip(this.ctx, this.out, t, note, 0.35, 0.09);
    blip(this.ctx, this.out, t + 0.07, note + 7, 0.35, 0.16);
  }

  /** A police whistle: one high note with a rattle in it. */
  whistle(): void {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) blip(this.ctx, this.out, t + i * 0.03, i % 2 ? 98 : 96, 0.3, 0.05);
    hiss(this.ctx, this.out, t, { level: 0.2, attack: 0.02, decay: 0.45, freq: 2600 });
  }

  /** A dull thud, for a tap that was off. */
  miss(): void {
    blip(this.ctx, this.out, this.ctx.currentTime, 43, 0.35, 0.1);
  }

  /** A laser shot. Each laser has its own note in A minor, so any sequence is also a tune. */
  zap(laser: number, at: number, level: number): void {
    zap(this.ctx, this.out, at, [69, 72, 76, 81][laser % 4]!, level * 0.2);
  }

  /** Steps down, for losing. */
  womp(): void {
    const t = this.ctx.currentTime + 0.5;
    [64, 62, 60, 57].forEach((n, i) => blip(this.ctx, this.out, t + i * 0.2, n, 0.5, i === 3 ? 0.7 : 0.18));
  }

  /** A big crowd, with no tune in it so that it fits over any song. */
  roar(level: number): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.out, t, { level: level * 0.5, attack: 0.3, decay: 3.2, freq: 1200 });
    hiss(this.ctx, this.out, t + 0.1, { level: level * 0.25, attack: 0.5, decay: 2.4, freq: 2500 });
  }

  /** A fire cannon going off. */
  whoosh(): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.out, t, { level: 0.5, attack: 0.02, decay: 0.5, freq: 420 });
    hiss(this.ctx, this.out, t, { level: 0.14, attack: 0.05, decay: 0.7, freq: 1700 });
  }

  /** The crowd at a win, with a chord on top. */
  cheer(): void {
    const t = this.ctx.currentTime;
    hiss(this.ctx, this.out, t, { level: 0.5, attack: 0.25, decay: 2.8, freq: 1300 });
    hiss(this.ctx, this.out, t + 0.1, { level: 0.25, attack: 0.4, decay: 2.2, freq: 2600 });
    [69, 72, 76, 81].forEach((n, i) => blip(this.ctx, this.out, t + i * 0.09, n, 0.3, 0.5));
  }
}
