import { AudioEngine } from '../audio/AudioEngine';
import { Save } from './Save';
import type { Pointer, Scene } from './Scene';
import { View } from './View';

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']);

/** Owns the canvas, the loop, the audio and the save file, and routes input to the current scene. */
export class Game {
  readonly view: View;
  readonly audio = new AudioEngine();
  readonly save = new Save();
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  scene: Scene | null = null;
  private last = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.view = new View(canvas);
    this.bindInput(canvas);
  }

  go(scene: Scene): void {
    this.scene?.exit?.();
    this.scene = scene;
    scene.enter?.(this);
  }

  start(): void {
    const frame = (now: number) => {
      const dt = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      this.scene?.update(dt);
      this.scene?.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame((now) => {
      this.last = now;
      frame(now);
    });
  }

  private bindInput(canvas: HTMLCanvasElement): void {
    const at = (e: PointerEvent): Pointer => {
      const r = canvas.getBoundingClientRect();
      const { k } = this.view;
      return { id: e.pointerId, x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // The pointer is already gone; the tap still counts.
      }
      this.scene?.pointerDown?.(at(e));
    });
    canvas.addEventListener('pointermove', (e) => this.scene?.pointerMove?.(at(e)));
    const up = (e: PointerEvent) => {
      // Touch only counts as a user gesture on release, so this is where phones allow sound.
      this.audio.unlock();
      this.scene?.pointerUp?.(at(e));
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (GAME_KEYS.has(e.key)) e.preventDefault();
      this.audio.unlock();
      this.scene?.keyDown?.(e.key, e.repeat);
    });
    window.addEventListener('keyup', (e) => this.scene?.keyUp?.(e.key));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.scene?.suspend?.();
    });
  }
}
