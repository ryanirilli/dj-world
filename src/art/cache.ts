/** Pictures that take a while to draw are drawn once and kept. */

type Keep = (key: string, make: () => HTMLCanvasElement) => HTMLCanvasElement;

/** A place for `limit` pictures. Those made for one window size pile up while it is being dragged, so a full one starts over. */
export function keeper(limit: number): Keep {
  const kept = new Map<string, HTMLCanvasElement>();
  return (key, make) => {
    let picture = kept.get(key);
    if (!picture) {
      if (kept.size > limit) kept.clear();
      kept.set(key, (picture = make()));
    }
    return picture;
  };
}

/** The picture called `key`, which has to say everything that changes how it looks. */
export const once = keeper(900);

/** The same picture turned round. */
export function flip(img: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.translate(img.width, 0);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0);
  return c;
}
