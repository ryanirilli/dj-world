import { offTheFloor } from '../core/math';
import { clipped, type G } from '../ui/pixels';
import { type Arms, drawFriend } from './people';

const GAP = 24;
/** Who stands where: nobody next to, or behind, someone who looks the same. */
export const inCrowd = (i: number, row: number): number => i * 5 + row * 7 + 2;

/** Night falls on the rows: how dark each gets, and the colour of the light on their hair and shoulders. */
export interface CrowdLight {
  shade: string;
  /** From the back row to the front, from 0 to 1. */
  dark: [far: number, near: number];
  rim: string;
}
let paper: HTMLCanvasElement | null = null;
let edge: HTMLCanvasElement | null = null;
const page = (old: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement => {
  const c = old ?? document.createElement('canvas');
  if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
  return c;
};

/**
 * Rows of dancers seen from behind, standing on `floor`. They jump with the beat, higher as `energy`
 * goes from 0 to 1, and more and more of them put their hands up.
 */
export function drawCrowd(g: G, o: { width: number; floor: number; height: number; beat: number; energy: number; calm: boolean; light?: CrowdLight }): void {
  const { width, floor, height, beat, energy, calm, light } = o;
  const rows = Math.max(1, Math.round(height / 28));
  const row = (g: G, row: number, y: number) => {
    const n = Math.ceil(width / GAP) + 1;
    for (let i = 0; i < n; i++) {
      const id = inCrowd(i, row);
      const up = offTheFloor(beat + ((i * 0.37) % 1) * 0.12);
      const wild = energy > 0.45 + (id % 5) * 0.1;
      const arms: Arms = !wild ? 0 : energy > 0.8 ? (up ? 2 : 1) : up ? 1 : 0;
      const hop = up ? (calm ? 1 : 1 + Math.round(energy * 3)) : 0;
      drawFriend(g, width / 2 + (i - (n - 1) / 2) * GAP + (row % 2 ? GAP / 2 : 0), y - hop + (id % 3), id, arms, 'back');
    }
  };
  clipped(g, { x: 0, y: 0, w: width, h: floor }, () => {
    for (let r = 0; r < rows; r++) {
      const y = floor - 24 - (rows - 1 - r) * 24;
      if (!light) {
        row(g, r, y);
        continue;
      }
      // Each row is drawn apart, so the shade falls on the people and not on what is behind them.
      const tall = 96;
      const top = y - 48;
      paper = page(paper, Math.ceil(width), tall);
      edge = page(edge, paper.width, tall);
      const p = paper.getContext('2d')!;
      p.clearRect(0, 0, paper.width, tall);
      row(p, r, 48);
      p.globalCompositeOperation = 'source-atop';
      p.globalAlpha = light.dark[0] + (light.dark[1] - light.dark[0]) * (rows > 1 ? r / (rows - 1) : 0.5);
      p.fillStyle = light.shade;
      p.fillRect(0, 0, paper.width, tall);
      p.globalAlpha = 1;
      p.globalCompositeOperation = 'source-over';
      const e = edge.getContext('2d')!;
      e.globalCompositeOperation = 'copy';
      e.drawImage(paper, 0, 0);
      e.globalCompositeOperation = 'source-in';
      e.fillStyle = light.rim;
      e.fillRect(0, 0, paper.width, tall);
      g.drawImage(edge, 0, top - 1);
      g.drawImage(paper, 0, top);
    }
  });
}
