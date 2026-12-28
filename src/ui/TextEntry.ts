/**
 * A real text field over the game, because only that brings up a phone's keyboard. It sits near the
 * top of the screen, where the keyboard can't cover it, and is gone when not in use.
 */
export class TextEntry {
  private field: HTMLInputElement | null = null;
  private commit: (() => void) | null = null;

  /** Call this from a click. `done` gets the text once, when the player finishes or taps elsewhere. */
  open(o: { value: string; label: string; max: number; capitals?: boolean; done: (text: string) => void }): void {
    this.close();
    const field = document.createElement('input');
    field.id = 'text-entry';
    field.type = 'text';
    field.value = o.value;
    field.maxLength = o.max;
    field.autocomplete = 'off';
    field.setAttribute('autocorrect', 'off');
    field.autocapitalize = o.capitals ? 'characters' : 'none';
    if (o.capitals) field.style.textTransform = 'uppercase';
    field.enterKeyHint = 'done';
    field.setAttribute('aria-label', o.label);
    this.field = field;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const text = field.value.trim();
      const live = this.field === field;
      if (live) this.close();
      if (live) o.done(text);
    };
    this.commit = finish;
    field.addEventListener('blur', finish);
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') finish();
    });
    document.body.append(field);
    field.focus();
    field.select();
  }

  /**
   * Finishes with what has been typed. Says whether there was anything to finish. Phones don't always
   * close a field when something else is touched, so call this when the game is.
   */
  finish(): boolean {
    if (!this.field) return false;
    this.commit?.();
    return true;
  }

  /** Puts the field away and forgets what was typed. */
  close(): void {
    const { field } = this;
    this.field = this.commit = null;
    if (!field) return;
    field.remove();
    // Phones scroll the page to make room for the keyboard and don't always put it back.
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('resize'));
  }
}
