export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const inside = (r: Rect, x: number, y: number, pad = 0): boolean =>
  x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Frame-rate independent easing towards a target. */
export const approach = (v: number, target: number, rate: number, dt: number): number =>
  lerp(v, target, 1 - Math.exp(-rate * dt));

/** The picture is about as tall as an old console's, whatever the screen. */
const LINES = 240;
const COLUMNS = 230;

/**
 * The drawing surface: a small canvas that the browser blows up with hard edges. Every coordinate in
 * the game is one of its fat pixels, and `k` is how many CSS pixels wide each of those is. `safe` is
 * the area clear of notches and home bars.
 */
export class View {
  readonly g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  k = 1;
  safe: Rect = { x: 0, y: 0, w: 0, h: 0 };
  /** Increases on every resize, so cached artwork knows when it is stale. */
  version = 0;
  private key = '';

  constructor(readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    this.resize();
  }

  get portrait(): boolean {
    return this.h > this.w;
  }

  /** Converts CSS pixels to game pixels, for things that must stay big enough for a thumb. */
  css(n: number): number {
    return Math.ceil(n / this.k);
  }

  resize(): void {
    const { innerWidth: w, innerHeight: h } = window;
    // A phone's keyboard shrinks the window. The game stays as it is behind it.
    if (!w || !h || document.activeElement instanceof HTMLInputElement) return;
    const style = getComputedStyle(document.documentElement);
    const inset = (n: string) => parseFloat(style.getPropertyValue(n)) || 0;
    const [t, r, b, l] = ['--sat', '--sar', '--sab', '--sal'].map(inset) as [number, number, number, number];
    const key = [w, h, t, r, b, l].join();
    if (key === this.key) return;
    this.key = key;
    const k = Math.max(2, Math.floor(Math.min(h / LINES, w / COLUMNS)));
    this.k = k;
    this.w = Math.ceil(w / k);
    this.h = Math.ceil(h / k);
    const x = Math.ceil(l / k);
    const y = Math.ceil(t / k);
    this.safe = { x, y, w: Math.floor((w - r) / k) - x, h: Math.floor((h - b) / k) - y };
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.canvas.style.width = `${this.w * k}px`;
    this.canvas.style.height = `${this.h * k}px`;
    this.version++;
  }

  /** Runs `draw` once per resize and shows the saved picture afterwards. */
  cached(slot: { version?: number; img?: HTMLCanvasElement }, draw: (g: CanvasRenderingContext2D) => void): void {
    if (slot.version !== this.version || !slot.img) {
      const img = document.createElement('canvas');
      img.width = this.w;
      img.height = this.h;
      draw(img.getContext('2d')!);
      slot.img = img;
      slot.version = this.version;
    }
    this.g.drawImage(slot.img, 0, 0);
  }
}
