import type { Rect, View } from '../core/View';

/**
 * An invisible link over part of the picture. A real one opens reliably on phones, and works with a
 * keyboard, a long press and a screen reader.
 */
export class LinkArea {
  private a = document.createElement('a');

  constructor(href: string, label: string) {
    this.a.className = 'link-area';
    this.a.href = href;
    this.a.target = '_blank';
    this.a.rel = 'noopener';
    this.a.setAttribute('aria-label', label);
    // Otherwise Enter would also press whatever the game has selected.
    this.a.addEventListener('keydown', (e) => e.stopPropagation());
    this.a.addEventListener('click', () => this.a.blur());
    document.body.append(this.a);
  }

  /** Puts it over `r`, in game pixels. */
  place(view: View, r: Rect): void {
    const { style } = this.a;
    style.left = `${r.x * view.k}px`;
    style.top = `${r.y * view.k}px`;
    style.width = `${r.w * view.k}px`;
    style.height = `${r.h * view.k}px`;
  }

  remove(): void {
    this.a.remove();
  }
}
