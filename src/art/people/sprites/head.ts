import { sprite, type G } from '../../../ui/pixels';
import { INK } from '../../palette';

export type Mood = 'sad' | 'calm' | 'happy';

/** A finished head with its ink line, ready to put on a body with its top left corner at (x, y). `draw` gets that corner on its own paper. */
export function inkHead(g: G, x: number, y: number, draw: (g: G, x: number, y: number) => void): void {
  g.drawImage(sprite(34, 44, (s) => draw(s, 10, 12), INK), x - 10, y - 12);
}
