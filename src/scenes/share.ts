import { nameInLights } from '../art/lettering';
import { drawDJ } from '../art/people';
import { GLOWS, rayScreen } from '../art/screens';
import { dj } from '../core/dj';
import { inShort, type Result } from '../levels/results';
import { box, C, type G, rect, text } from '../ui/pixels';

const SITE = 'djworld.xyz';
const LINK = `https://${SITE}`;

/** The picture in game pixels, and how much bigger it is sent: 1080 by 1350, the tall shape that phones like. */
const SIZE = { w: 216, h: 270, scale: 5 };

/**
 * Gets a poster of the career ready, and gives back what sends it: with the phone's own share sheet, or else by
 * copying the link. That says whether something was copied. Phones only open the sheet straight from a tap, which
 * is why the picture has to be there before.
 */
export function shareSet(results: Result[]): () => Promise<boolean> {
  let picture: File | null = null;
  // Without a picture, there is still the link to send.
  try {
    paint(results).toBlob((blob) => (picture = blob && new File([blob], 'dj-world.png', { type: 'image/png' })), 'image/png');
  } catch (error) {
    console.error(error);
  }

  const words = `I went from bedroom DJ to headlining Ibiza in DJ World. Can you top my set? ${LINK}`;
  return async () => {
    const withPicture = picture ? { text: words, files: [picture] } : null;
    try {
      if (withPicture && navigator.canShare?.(withPicture)) await navigator.share(withPicture);
      else if (navigator.share) await navigator.share({ text: words });
      else {
        await navigator.clipboard.writeText(words);
        return true;
      }
    } catch (error) {
      // Closing the sheet without sending anything also ends up here.
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error);
    }
    return false;
  };
}

/** The poster, with every pixel of the game blown up. */
function paint(results: Result[]): HTMLCanvasElement {
  const small = document.createElement('canvas');
  [small.width, small.height] = [SIZE.w, SIZE.h];
  drawPoster(small.getContext('2d')!, results);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [SIZE.w * SIZE.scale, SIZE.h * SIZE.scale];
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function drawPoster(g: G, results: Result[]): void {
  const { w, h } = SIZE;
  const cx = w / 2;
  const r = { x: 0, y: 0, w, h };
  rayScreen(g, r, 1.2, 1, h * 0.8, 0);
  const desk = h - 22 - results.length * 14;
  nameInLights(g, dj.name || 'HEADLINER', cx, 32, w - 12, 46, 0, 0);
  drawDJ(g, cx, desk - 40, 1.45, { raised: 'both', pump: 1, open: 2, reach: 38 });
  text(g, 'BEDROOM TO IBIZA', cx, 62, C.white, { shadow: C.black });
  // The results, on a board across the front.
  rect(g, 0, desk, w, h - desk, C.black);
  box(g, 4, desk - 4, w - 8, results.length * 14 + 10, '#2a2658', C.white);
  results.forEach((result, i) => {
    const y = desk + 9 + i * 14;
    const last = i === results.length - 1;
    if (i % 2 === 0) rect(g, 6, y - 7, w - 12, 14, '#332e6a');
    text(g, result.name, 12, y, C.white, { font: 'small', align: 'left' });
    text(g, inShort(result, last), w - 11, y, result.value || last ? C.gold : C.grey, { font: 'small', align: 'right' });
  });
  text(g, SITE.toUpperCase(), cx, h - 7, GLOWS.fire[2]!, {});
}
