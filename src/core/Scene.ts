import type { Game } from './Game';

export interface Pointer {
  id: number;
  x: number;
  y: number;
}

/** One screen of the game. Only the current scene gets updates, drawing and input. */
export interface Scene {
  enter?(game: Game): void;
  exit?(): void;
  update(dt: number): void;
  draw(): void;
  pointerDown?(p: Pointer): void;
  pointerMove?(p: Pointer): void;
  pointerUp?(p: Pointer): void;
  keyDown?(key: string, repeat: boolean): void;
  keyUp?(key: string): void;
  /** The tab was hidden or the window lost to another app. */
  suspend?(): void;
}
