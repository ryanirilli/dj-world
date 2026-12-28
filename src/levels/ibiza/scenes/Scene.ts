import type { G } from '../../../ui/pixels';

/** What a scene can draw with. */
export interface Show {
  g: G;
  w: number;
  h: number;
  /** Beats into the song. */
  beat: number;
  /** Seconds since the level began. */
  time: number;
  /** How far the song is into its party, from 0 in a breakdown to 1 in a drop. */
  power: number;
  /** Bursts from the fire cannons, left and right: 0 is off, 1 is full. */
  fire: [number, number];
  calm: boolean;
  /** From 0 at sunset to 1 when it is fully dark. */
  night: number;
  /**
   * Draws from here on belong to a layer this near: 0 is the horizon and 1 is right in front of us. The
   * camera drifts sideways, and near layers slide past further than far ones.
   */
  depth(near: number): void;
}

export interface Scene {
  id: string;
  /** What stands still: the horizon, and what is some way in front of it. Drawn once per screen size. */
  far(g: G, w: number, h: number, night: number): void;
  middle?: { near: number; draw(g: G, w: number, h: number): void };
  draw(s: Show): void;
}
