import type { Mood } from '../../audio/energy';
import { Singer } from '../../audio/Singer';
import { heardOf, type Line, READY_LINE, readyMade, sing, toVocal, type Vocal } from './line';

/** What came of a recording. `problem` is there if the player gets another line than the one they asked for, or none. */
interface Outcome {
  problem?: string;
}
const NO_VOICES = 'VOICES DID NOT LOAD';

/**
 * Where vocals are made: the words, the voice and the mood that were picked, and the latest recording
 * of them. It outlives the level, so that AGAIN carries on from what was made last.
 */
export class Studio {
  words = READY_LINE;
  /** What was typed last, if the voices let it down, to start from next time. */
  draft: string | null = null;
  voice = 0;
  vocal: Vocal | null = null;
  /** True until the vocal matches the words and voice chosen. */
  recording = false;
  private feeling: Mood = 'pumped';
  private line: Line | null = null;
  /** Counts recordings, so only the latest is used. */
  private latest = 0;
  /** Loaded once. Dropped if that fails, so the next recording tries again. */
  private singer: Singer | null = null;

  /** The two sources of a line. The tests bring their own. */
  constructor(
    private newSinger: () => Singer = () => new Singer(),
    private fetchReady: typeof readyMade = readyMade,
  ) {}

  /** Starts on the voices, so they are there by the time something is typed. */
  warmUp(): void {
    this.singer ??= this.newSinger();
  }

  /** From 0 to 1, how much of the voices is there. */
  get loaded(): number {
    return this.singer?.loaded ?? 0;
  }

  get mood(): Mood {
    return this.feeling;
  }
  /** The same line can be performed again in another mood. One on its way will come in the new mood. */
  set mood(mood: Mood) {
    if (mood === this.feeling) return;
    this.feeling = mood;
    if (this.line && !this.recording) this.vocal = toVocal(this.line, mood);
  }

  /** How much of the words has been heard `seconds` into the vocal, from 0 to 1. */
  said(seconds: number): number {
    return this.vocal ? heardOf(this.vocal, seconds) : 0;
  }

  /** Has the words said in the chosen voice. Comes back with nothing if another recording was asked for in the meantime. */
  async record(ctx: BaseAudioContext): Promise<Outcome | null> {
    const request = ++this.latest;
    const { words, voice } = this;
    this.recording = true;
    let outcome: Outcome = {};
    let line: Line | null = null;
    if (words !== READY_LINE) {
      const said = await this.perform(words, voice, () => request === this.latest);
      if (request !== this.latest) return null;
      if (typeof said === 'string') {
        // The ready line takes the place of the one that failed.
        outcome = { problem: said };
        this.words = READY_LINE;
        this.draft = words;
      } else {
        line = said;
        this.draft = null;
      }
    }
    try {
      line ??= await this.fetchReady(ctx, voice);
    } catch (error) {
      console.error(error);
      outcome = { problem: NO_VOICES };
    }
    if (request !== this.latest) return null;
    this.recording = false;
    this.line = line;
    this.vocal = line && toVocal(line, this.feeling);
    return outcome;
  }

  /** A line, or what went wrong. */
  private async perform(words: string, voice: number, wanted: () => boolean): Promise<Line | string> {
    // A phone short of memory or signal often manages the second time.
    for (let attempt = 0; attempt < 2 && wanted(); attempt++) {
      const singer = (this.singer ??= this.newSinger());
      try {
        return (await sing(singer, words, voice)) ?? 'TRY OTHER WORDS';
      } catch (error) {
        console.error(error);
        if (this.singer === singer) this.singer = null;
      }
    }
    return NO_VOICES;
  }
}
