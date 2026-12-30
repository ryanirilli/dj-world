import { type DJ, readDJ, setDJ } from './dj';

const KEY = 'dj-world:v1';

interface SaveData {
  /** Level id to best time in seconds. A level in here has been beaten. */
  best: Record<string, number>;
  /** Level id to high score, for the levels that give points. */
  scores: Record<string, number>;
  /** The player's own DJ, once they have made one. */
  dj?: DJ;
}

/** Career progress, kept in this browser. Works without storage too, just without remembering. */
export class Save {
  private readonly data: SaveData;

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null = browserStorage()) {
    this.data = this.read();
    if (this.data.dj) setDJ(this.data.dj);
  }

  best(levelId: string): number | undefined {
    return this.data.best[levelId];
  }

  beaten(levelId: string): boolean {
    return this.best(levelId) !== undefined;
  }

  /** Records a win and says whether it is a new best. */
  win(levelId: string, seconds: number): boolean {
    const old = this.best(levelId);
    if (old !== undefined && old <= seconds) return false;
    this.data.best[levelId] = seconds;
    this.write();
    return true;
  }

  highScore(levelId: string): number | undefined {
    return this.data.scores[levelId];
  }

  /** Records a score and says whether it is a new best. */
  score(levelId: string, points: number): boolean {
    const old = this.highScore(levelId);
    if (old !== undefined && old >= points) return false;
    this.data.scores[levelId] = points;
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

  /** Whatever is stored may be old, damaged or edited by hand, so only what makes sense is taken over. */
  private read(): SaveData {
    try {
      const raw: unknown = JSON.parse(this.storage?.getItem(KEY) ?? 'null');
      if (!isObject(raw)) return { best: {}, scores: {} };
      return { best: numbers(raw.best), scores: numbers(raw.scores), ...(raw.dj ? { dj: readDJ(raw.dj) } : {}) };
    } catch {
      return { best: {}, scores: {} };
    }
  }

  private write(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Not remembered, but it still counts for this visit.
    }
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Whatever in a list of numbers really is one. */
const numbers = (v: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries(isObject(v) ? v : {}).filter((e): e is [string, number] => Number.isFinite(e[1])));

/** Just looking at localStorage throws in a browser that blocks it. */
function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
