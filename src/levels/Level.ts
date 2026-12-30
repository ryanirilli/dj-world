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
  /** How good the win was, as a place in the `ratings` of the definition. It takes the place of the time. */
  readonly rating?: number;
  /** Fills the goal meter, from 0 to 1. Leave it out in a level without one. */
  readonly progress?: number;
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
  /** What the result was for, when the career is summed up at the end: the words after the number. */
  feat?: string;
  /** What a win can be called, from worst to best, in a level that rates it. */
  ratings?: readonly string[];
  /** Nothing to fill up on the way to the goal, so there is no meter and the picture fills the screen. */
  free?: boolean;
  /** How many lamps the goal meter has, for a level that counts to its goal. */
  segments?: number;
  /** Seconds to enjoy a win before the win screen covers it. */
  encore?: number;
  /** The end of the career: the win screen sums it all up. */
  finale?: boolean;
  /** Prepares the level. `career` is every level there is. A definition without this shows as coming soon. */
  load?: (game: Game, career: readonly LevelDefinition[]) => Promise<Level>;
}
