import type { G } from '../../ui/pixels';

/** How far past the edges of the screen a layer has to reach, so that it can slide. */
export const MARGIN = 34;

let sheet: HTMLCanvasElement | null = null;

/** Draws something further back: every colour in it moves towards `color`, so it can't fight what is in front. */
export function faded(g: G, w: number, h: number, color: string, amount: number, draw: (g: G) => void): void {
  sheet ??= document.createElement('canvas');
  const wide = w + MARGIN * 2;
  if (sheet.width !== wide || sheet.height !== h) {
    sheet.width = wide;
    sheet.height = h;
  }
  const s = sheet.getContext('2d')!;
  s.globalCompositeOperation = 'source-over';
  s.globalAlpha = 1;
  s.clearRect(0, 0, wide, h);
  s.save();
  s.translate(MARGIN, 0);
  draw(s);
  s.restore();
  s.globalCompositeOperation = 'source-atop';
  s.globalAlpha = amount;
  s.fillStyle = color;
  s.fillRect(0, 0, wide, h);
  g.drawImage(sheet, -MARGIN, 0);
}
