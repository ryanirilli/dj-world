import type { Game } from '../core/Game';
import type { Pointer } from '../core/Scene';
import type { Rect } from '../core/View';

/**
 * What every level provides. The play screen around it handles loading, pausing, the goal meter,
 * winning and saving, so a level only holds its own rules and picture.
 */
export interface Level {
  /** Turns true once, when the goal is reached. The level keeps running behind the win screen. */
  readonly won: boolean;
  /** Set once when the level is lost, with what to say about it. Leave it out if a level can't be. */
  readonly lost?: { title: string; detail: string } | null;
  /** What the win screen says in place of the time, for a level that isn't a race. */
  readonly result?: string;
  /** Points for a win, in a level that is played for a high score. They take the place of the time. */
  readonly score?: number;
  /** Fills the goal meter, from 0 to 1. */
  readonly progress: number;
  /** True when the player has seen enough, so the win screen needn't wait. */
  readonly over?: boolean;
  update(dt: number): void;
  /** `hud` is the bar along the top that belongs to the play screen. Draw behind it, not in it. */
  draw(hud: Rect): void;
  pointerDown?(p: Pointer): void;
  pointerMove?(p: Pointer): void;
  pointerUp?(p: Pointer): void;
  keyDown?(key: string, repeat: boolean): void;
  keyUp?(key: string): void;
  /** Let go of anything held down: the game was paused. */
  release?(): void;
  /** Stop all sound. */
  dispose(): void;
}

export interface LevelDefinition {
  id: string;
  name: string;
  /** What to do, one step per entry, shown before the music starts. The last one stands out. */
  intro?: string[];
  /** The headline on the win screen. */
  winTitle?: string;
  /** Not a race: no best time is shown. */
  untimed?: boolean;
  /** Nothing to win or lose, so there is no goal meter and the picture fills the screen. */
  free?: boolean;
  /** How many lamps the goal meter has, for a level that counts to its goal. */
  segments?: number;
  /** Seconds to enjoy a win before the win screen covers it. */
  encore?: number;
  /** Prepares the level. A definition without this shows as coming soon. */
  load?: (game: Game) => Promise<Level>;
}
