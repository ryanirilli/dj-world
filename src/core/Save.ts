import { readDJ, setDJ, type DJ } from './dj';

const KEY = 'dj-world:v1';

interface SaveData {
  /** Level id to best time in seconds. A level in here has been beaten. */
  best: Record<string, number>;
  /** The player's own DJ, once they have made one. */
  dj?: DJ;
}

/** Career progress, kept in this browser. Works without storage too, just without remembering. */
export class Save {
  private data: SaveData = { best: {} };

  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SaveData> | null;
      if (raw && typeof raw.best === 'object' && raw.best) this.data.best = raw.best;
      if (raw?.dj) this.data.dj = readDJ(raw.dj);
    } catch {
      // Storage is blocked or damaged: start fresh.
    }
    if (this.data.dj) setDJ(this.data.dj);
  }

  best(levelId: string): number | undefined {
    return this.data.best[levelId];
  }

  beaten(levelId: string): boolean {
    return levelId in this.data.best;
  }

  /** Records a win and says whether it is a new best. */
  win(levelId: string, seconds: number): boolean {
    const old = this.data.best[levelId];
    if (old !== undefined && old <= seconds) return false;
    this.data.best[levelId] = seconds;
    this.write();
    return true;
  }

  /** Whether the player has made a DJ of their own. */
  get hasDJ(): boolean {
    return !!this.data.dj;
  }

  keepDJ(dj: DJ): void {
    this.data.dj = dj;
    this.write();
  }

  private write(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Not remembered, but it still counts for this visit.
    }
  }
}
