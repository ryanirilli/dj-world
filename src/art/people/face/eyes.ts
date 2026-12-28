import type { Choice } from '../../../core/dj';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, type P, type Path, pixels } from '../../raster';

/** One eye in a close-up. (x, y) is its middle, and `side` is 1 for the one on the right. */
interface Eye {
  x: number;
  y: number;
  side: 1 | -1;
  iris: string;
  skin: Tone;
}
interface Eyes {
  /** On the sprite, three pixels wide: the left one, then the right one if it differs. `heroHead` says what the letters mean. */
  small: readonly [left: readonly string[], right?: readonly string[]];
  close(p: Pen, eye: Eye): void;
  /** Drawn together in anger, or relaxed. */
  brow?: 'angry' | 'relaxed';
}

const OPEN = ['KKK', 'WIK', 'WIK'];
const SHUT = ['.K.', 'K.K'];
/** The skin of a lid that hangs over the eye. */
const lidOf = (skin: Tone): string => blend(skin[1], skin[2], 0.5);

/** An eye that looks at you. `lid` is the line on top of it, and `cover` whatever hangs over it. */
function ball(p: Pen, { x, y, iris }: Eye, lid: Path, { white = '#fffaf2', glint = true, cover = () => {} } = {}): void {
  const shape: P[] = [[x - 3, y + 0.4], [x - 1.5, y - 1.9], [x + 1.5, y - 1.9], [x + 3, y + 0.4], [x + 1.3, y + 2], [x - 1.3, y + 2]];
  p.patch(shape, white);
  p.within(shape, () => {
    p.dot(x + 0.2, y + 0.1, 1.95, blend(iris, INK, 0.55));
    p.dot(x + 0.2, y + 0.1, 1.55, iris);
    p.dot(x + 0.2, y + 0.1, 0.8, INK);
    cover();
  });
  if (glint) p.rect(x - 0.7, y - 1.1, 0.9, 0.9, '#ffffff');
  p.stroke(lid, 1.1, INK);
}

function open(p: Pen, eye: Eye): void {
  const { x, y } = eye;
  ball(p, eye, [[x - 3, y + 0.2], [x - 1.4, y - 1.9], [x + 1.4, y - 1.9], [x + 3, y + 0.2]]);
}

/** Shut by a smile. */
function shut(p: Pen, { x, y, skin }: Eye): void {
  p.stroke([[x - 2.8, y + 1], [x - 1.4, y - 1], [x, y - 1.5], [x + 1.4, y - 1], [x + 2.8, y + 1]], 1.15, INK);
  p.stroke([[x - 1.6, y + 1.4], [x, y + 0.8], [x + 1.6, y + 1.4]], 0.5, skin[2]);
}

export const EYES: Record<Choice<'eyes'>, Eyes> = {
  open: { small: [OPEN], close: open },
  lashes: {
    small: [OPEN, ['KKKK', 'WIK', 'WIK']],
    close(p, eye) {
      open(p, eye);
      // A line drawn out to a point, and lashes along it.
      const { x, y, side: s } = eye;
      p.stroke([[x + s * 1.4, y - 1.9], [x + s * 3, y - 0.4], [x + s * 4.6, y - 2.2]], 1, INK);
      for (const k of [-1, 0.6]) p.stroke([[x + s * k, y - 2.1], [x + s * (k + 0.5), y - 3.4]], 0.55, INK);
    },
  },
  sleepy: {
    small: [['DDD', 'KKK', 'WIK']],
    brow: 'relaxed',
    close(p, eye) {
      const { x, y, skin } = eye;
      ball(p, eye, [[x - 3, y], [x, y - 0.2], [x + 3, y]], { glint: false, cover: () => p.rect(x - 4, y - 4, 8, 3.8, lidOf(skin)) });
    },
  },
  fierce: {
    small: [
      pixels`
      K..
      KKK
      WIK
    `,
      pixels`
      ..K
      KKK
      WIK
    `,
    ],
    brow: 'angry',
    close(p, eye) {
      const { x, y, side: s, skin } = eye;
      const cover = () => p.patch([[x - s * 4, y - 4], [x + s * 4, y - 4], [x + s * 4, y - 2.2], [x - s * 4, y + 0.2]], lidOf(skin), 'sharp');
      ball(p, eye, [[x - s * 3, y + 0.1], [x, y - 1.3], [x + s * 3.4, y - 1.9]], { cover });
    },
  },
  happy: { small: [SHUT], close: shut },
  wink: { small: [OPEN, SHUT], close: (p, eye) => (eye.side > 0 ? shut : open)(p, eye) },
  stoned: {
    small: [['KKK', 'RIR', 'PPP']],
    brow: 'relaxed',
    close(p, eye) {
      const { x, y, side: s, skin } = eye;
      const cover = () => p.rect(x - 4, y - 4, 8, 3.1, lidOf(skin));
      ball(p, eye, [[x - s * 3, y - 1.4], [x, y - 1.2], [x + s * 3.4, y + 0.4]], { white: '#ff8f8f', glint: false, cover });
      p.stroke([[x - 2.4, y + 2.5], [x, y + 3.2], [x + 2.4, y + 2.5]], 1, blend(skin[2], '#8a3a7a', 0.4));
    },
  },
  stars: {
    small: [pixels`
      .Y.
      YYY
      .Y.
    `],
    close(p, { x, y }) {
      const star = Array.from({ length: 10 }, (_, i): P => {
        const r = i % 2 ? 1.776 : 3.7;
        return [x + Math.sin((i * Math.PI) / 5) * r, y + 0.2 - Math.cos((i * Math.PI) / 5) * r];
      });
      p.shape(star, '#ffd63d', 'sharp');
      p.dot(x - 0.8, y - 0.6, 0.6, '#fff8d0');
    },
  },
  hearts: {
    small: [pixels`
      H.H
      HHH
      .H.
    `],
    close(p, { x, y }) {
      p.shape([
        [x, y + 3.2],
        [x - 3.3, y - 0.4],
        [x - 2.8, y - 2.5],
        [x - 1.2, y - 2.6],
        [x, y - 1.3],
        [x + 1.2, y - 2.6],
        [x + 2.8, y - 2.5],
        [x + 3.3, y - 0.4],
      ], '#ff4a78', 'sharp');
      p.dot(x - 1.5, y - 1, 0.6, '#ffd0dc');
    },
  },
  crosses: {
    small: [pixels`
      K.K
      .K.
      K.K
    `],
    close(p, { x, y }) {
      for (const k of [-1, 1]) p.stroke([[x - 2.3, y - 2.1 * k], [x + 2.3, y + 2.1 * k]], 1.3, INK);
    },
  },
};
