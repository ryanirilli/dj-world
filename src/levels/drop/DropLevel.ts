import { approach, clamp, frac, mod, offTheFloor } from '../../core/math';
import { drawCrowd } from '../../art/crowd';
import { drawFriend, drawHero, drawHeroArms, playing as working } from '../../art/people';
import { Confetti, drawBooth } from '../../art/props';
import { deliver, ENERGIES, type Mood } from '../../audio/energy';
import { align, place, settle, type Syllable } from '../../audio/rhythm';
import { Singer, VOICE_RATE, VOICES } from '../../audio/Singer';
import type { Track } from '../../audio/Track';
import readySyllables from '../../assets/voices/let-the-beat-drop/syllables.json';
import { NEON_SPIN_CYCLE } from '../../audio/tracks';
import { peaks, tidy } from '../../audio/vocal';
import type { Game } from '../../core/Game';
import type { Pointer } from '../../core/Scene';
import { inside, type Rect } from '../../core/View';
import { box, C, disc, dither, paint, rect, text, textWidth, wrap, type G } from '../../ui/pixels';
import { TextEntry } from '../../ui/TextEntry';
import type { Level } from '../Level';
import { drawBack, drawFront, SHOT, type Shot, type Stage } from '../visuals/lasers';
import { muffled, perform, preview, type Playing, type Sung } from './mix';
import { fitBuild, fitVocal, partAt, RULES } from './rules';
import { drawFestival, flames, heat, lyrics, tunnel, wall, wheelAt } from './stage';
import { keycap, screw } from '../../art/gear';
import { blend, pixels } from '../../art/raster';
import { anyScreen, gridScreen, GLOWS, tiles } from '../../art/screens';
import { table, wheel } from '../../art/stage';

interface Vocal extends Sung {
  /** Beats it takes up on the timeline. */
  beats: number;
  peaks: number[];
  words: string;
  /** When each word is heard, in seconds from the start. */
  cues: number[];
}

/** A line as it was said, before it is performed. */
interface Line {
  samples: Float32Array;
  rate: number;
  syllables: Syllable[];
  words: string;
}

const MOODS = Object.keys(ENERGIES) as Mood[];
const HEAT: Record<Mood, string> = { chill: C.b, pumped: C.gold, hyped: C.red };

/** This line comes recorded in every voice, so there is a vocal before the voices load, or if they can't. */
const READY_LINE = 'Let the beat drop';
const READY = Object.values(import.meta.glob<string>('../../assets/voices/let-the-beat-drop/*.mp3', { eager: true, query: '?url', import: 'default' }));

/** Where the syllables of those recordings are, in the same order. */
const READY_SYLLABLES = readySyllables as Syllable[][];

/** What the player made last, kept so that AGAIN carries on from it. */
const kept = { build: RULES.buildStart, words: READY_LINE, voice: 0, mood: 'pumped' as Mood, line: null as Line | null, vocal: null as Vocal | null };
/** Loaded once, the first time the level opens. Dropped if that fails, so the next visit tries again. */
let singer: Singer | null = null;

export async function loadDrop(game: Game): Promise<Level> {
  return new DropLevel(game, await game.audio.track(NEON_SPIN_CYCLE));
}

/** How fast lines are said to begin with. Quick, as the beat won't wait. */
const SPEED = 1.15;
/** The beats a line has to land in, which leaves its last word room to ring. */
const LANDING = RULES.vocalMax - 0.75;

async function sing(from: Singer, words: string, voice: number): Promise<Line | null> {
  const take = async (speed: number): Promise<Line | null> => {
    const said = await from.say(words, voice, speed);
    const clean = said && tidy(said.samples, VOICE_RATE, 30);
    return clean && { samples: clean.samples, rate: VOICE_RATE, syllables: settle(shift(said.syllables, clean.cut), clean.samples, VOICE_RATE), words };
  };
  const line = await take(SPEED);
  if (!line) return null;
  // A long line is said faster, rather than squeezed afterwards.
  const beats = ((line.samples.length / line.rate) * NEON_SPIN_CYCLE.bpm) / 60;
  return beats > LANDING ? ((await take(Math.min(1.8, (SPEED * beats) / LANDING))) ?? line) : line;
}

/** The syllables of a line that has lost `cut` seconds off its front. */
const shift = (line: Syllable[], cut: number): Syllable[] =>
  line.map((s) => ({ ...s, at: Math.max(0, s.at - cut), word: s.word === null ? null : Math.max(0, s.word - cut) }));

/** The ready line, as recorded in one voice. */
async function readyMade(ctx: BaseAudioContext, voice: number): Promise<Line | null> {
  const response = await fetch(READY[voice]!);
  if (!response.ok) throw new Error(`Could not load a vocal: ${response.status}`);
  const file = await ctx.decodeAudioData(await response.arrayBuffer());
  const clean = tidy(file.getChannelData(0), file.sampleRate, 5);
  return clean && { samples: clean.samples, rate: file.sampleRate, syllables: READY_SYLLABLES[voice]!, words: READY_LINE };
}

function toVocal({ samples, rate, syllables, words }: Line, mood: Mood): Vocal {
  const { bpm } = NEON_SPIN_CYCLE;
  const energy = ENERGIES[mood];
  const beats = place(syllables, bpm, energy.pace, LANDING);
  const { pieces, lead, words: cues } = align(syllables, beats, bpm, samples.length / rate, energy);
  const sides = deliver(samples, rate, energy, pieces);
  const length = sides[0].length;
  const buffer = new AudioBuffer({ length, sampleRate: rate, numberOfChannels: 2 });
  const top = Math.max(...sides.map((s) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0.0001)));
  const fade = 0.05 * rate;
  sides.forEach((s, i) => buffer.copyToChannel(s.map((v, j) => (v * 0.9 * Math.min(1, (length - j) / fade)) / top), i));
  // The last word may ring a little into the drop, where it is cut.
  const taken = ((buffer.duration - lead) * bpm) / 60 - 0.1;
  return { buffer, lead, beats: fitVocal(taken), peaks: peaks(buffer.getChannelData(0), 48), words, cues };
}

/** How much of the line's text has been heard `seconds` into it, from 0 to 1. */
function heardOf({ words, cues, buffer, lead }: Vocal, seconds: number): number {
  const parts = words.trim().split(/\s+/);
  const all = parts.reduce((sum, p) => sum + p.length + 1, 0);
  // "in the" can be said as one word, and "2" as another, so the two may not match up.
  if (parts.length !== cues.length) return (seconds - lead * 0.5) / Math.max(0.1, (cues[cues.length - 1] ?? 0) + 0.15 || buffer.duration);
  let letters = 0;
  parts.forEach((p, i) => (letters += seconds >= cues[i]! ? p.length + 1 : 0));
  return (letters - 0.5) / all;
}

type Button = 'words' | 'play';
const PENCIL = pixels`
  ......WW.
  .....WKWW
  ....WWWKW
  ...WWWWW.
  ..WWWWW..
  .WWWWW...
  WKWWW....
  WKKW.....
  WWW......
`;
/** Which of the crowd each voice belongs to. */
/** The colour behind each of them. */
const TILES = ['#f58fbd', '#7ccbc4', '#f2b53c', '#b79af0', '#f0876a', '#8fd08a', '#6aa8e0', '#f6d28a'];
const FACES = [8, 3, 6, 0, 5, 1, 4, 7];
/** Beats the timeline has room for: the longest crescendo and vocal, and a bar of the drop. */
const ROOM = RULES.buildMax + RULES.vocalMax + 4;

/**
 * Level 4. The player stretches a crescendo on a timeline, types a vocal, and hits play: the
 * crescendo climbs, everything stops for the vocal, and the beat drops.
 */
class DropLevel implements Level {
  won = false;
  over = false;
  private build = kept.build;
  private vocal = kept.vocal;
  private words = kept.words;
  /** What was typed last, if the voices let it down, to start from next time. */
  private draft: string | null = null;
  private voice = kept.voice;
  private mood = kept.mood;
  private line = kept.line;
  private mode: 'edit' | 'playing' = 'edit';
  /** Counts requests for a vocal, so only the latest is used. */
  private request = 0;
  /** True until the vocal matches the words and voice chosen. */
  private singing = false;
  /** Play was pressed before the vocal was ready. */
  private eager = false;
  private entry = new TextEntry();
  /** When a line was last typed. */
  private typedAt = -1;
  private gone = false;
  private idle: Playing | null = null;
  private take: Playing | null = null;
  private previewed = 9;
  private startedAt = 0;
  private energy = 0.1;
  private time = 0;
  private notice = { lines: [] as string[], left: 0 };
  /** The finger on the timeline, and how far it is from the crescendo's edge in beats. */
  private drag: { id: number; offset: number } | null = null;
  private pressed: { id: number; button: Button | Mood | number } | null = null;
  private shots: Shot[] = [];
  private lastBeat = -1;
  private confetti = new Confetti();
  private backdrop = {};
  private timeline: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private buttons: Record<Button, Rect> = { words: { ...this.timeline }, play: { ...this.timeline } };
  private faces: Rect[] = VOICES.map(() => ({ ...this.timeline }));
  private moods: Record<Mood, Rect> = { chill: { ...this.timeline }, pumped: { ...this.timeline }, hyped: { ...this.timeline } };
  private keys = !matchMedia('(any-pointer: coarse)').matches;

  constructor(
    private game: Game,
    private track: Track,
  ) {
    this.startIdle();
    if (!this.vocal) void this.makeVocal(false);
    // Start on the voices now, so they are there by the time something is typed.
    singer ??= new Singer();
  }

  get result(): string {
    return `${this.build} BEAT BUILD-UP`;
  }

  get progress(): number {
    if (this.won) return 1;
    if (this.mode !== 'playing') return this.vocal ? 0.1 : 0;
    const { part, at } = this.now();
    return part === 'build' ? 0.1 + (0.6 * at) / this.build : part === 'vocal' ? 0.75 : 1;
  }

  /** Beats since the play button, as heard from the speakers. */
  private get beat(): number {
    const from = this.mode === 'playing' ? this.startedAt : 0;
    return ((this.game.audio.heardTime() - from) * this.track.bpm) / 60;
  }

  private now(): ReturnType<typeof partAt> {
    return partAt(this.beat, this.build, this.vocal?.beats ?? 0);
  }

  update(dt: number): void {
    const { view, audio, reducedMotion } = this.game;
    this.time += dt;
    this.previewed += dt;
    this.notice.left -= dt;
    for (const s of this.shots) s.age += dt;
    this.shots = this.shots.filter((s) => s.age < SHOT);
    this.confetti.update(dt, view.h);

    let target = 0.15;
    if (this.mode === 'playing') {
      const { part, at } = this.now();
      target = part === 'build' ? 0.2 + (0.65 * at) / this.build : part === 'vocal' ? 0.3 : 1;
      if (part === 'drop') {
        const n = Math.floor(at);
        if (n !== this.lastBeat) {
          if (n === 0) this.confetti.burst(view.w, view.h, reducedMotion.matches ? 40 : 80 + this.build * 5);
          this.lastBeat = n;
          this.shots = [{ laser: n % 4, step: n, age: 0 }, { laser: (n + 2) % 4, step: n, age: 0 }];
        }
        if (!this.won && at >= RULES.dropToWin) {
          this.won = true;
          audio.cheer();
        }
      }
    }
    this.energy = approach(this.energy, target, target > 0.9 ? 12 : 3, dt);
  }

  // ---- Sound ----

  private startIdle(): void {
    const { ctx, master } = this.game.audio;
    this.idle ??= muffled(ctx, master, this.track, ctx.currentTime + 0.05);
  }

  private quiet(): void {
    this.idle?.stop();
    this.take?.stop();
    this.idle = this.take = null;
    this.previewed = 9;
  }

  private play(): void {
    this.eager = this.singing;
    if (this.singing) return;
    // The voices didn't load last time, so this is another try.
    if (!this.vocal) return void this.makeVocal(true);
    const { ctx, master } = this.game.audio;
    this.quiet();
    this.mode = 'playing';
    this.lastBeat = -1;
    this.startedAt = ctx.currentTime + 0.12;
    this.take = perform(ctx, master, this.track, this.vocal, this.build, this.vocal.beats, this.startedAt);
  }

  /** Stop means silence: the party behind the wall stays off until a voice is heard again. */
  private stopPlaying(): void {
    this.quiet();
    this.mode = 'edit';
    this.over = this.won;
  }

  private hear(): void {
    if (!this.vocal) return;
    const { ctx, master } = this.game.audio;
    this.quiet();
    // The party starts over with it, so the voice is heard against the beat it was timed to.
    const at = ctx.currentTime + 0.04 + this.vocal.lead;
    this.idle = muffled(ctx, master, this.track, at, 0.02);
    this.take = preview(ctx, master, this.vocal, this.track.bpm, at);
    this.previewed = -0.04;
  }

  /** Has the words said in the chosen voice, and then plays them unless `aloud` is false. */
  private async makeVocal(aloud: boolean): Promise<void> {
    const request = ++this.request;
    this.singing = true;
    this.notice.left = 0;
    const { ctx } = this.game.audio;
    let line: Line | null = null;
    let problem = '';
    if (this.words !== READY_LINE) {
      // A phone short of memory or signal often manages the second time.
      for (let attempt = 0; attempt < 2; attempt++) {
        const from = (singer ??= new Singer());
        problem = '';
        try {
          line = await sing(from, this.words, this.voice);
          if (!line) problem = 'TRY OTHER WORDS';
          attempt = 2;
        } catch (error) {
          console.error(error);
          if (singer === from) singer = null;
          problem = 'VOICES DID NOT LOAD';
        }
        if (request !== this.request || this.gone) return;
      }
      this.draft = problem ? this.words : null;
      if (problem) this.words = kept.words = READY_LINE;
    }
    line ??= await readyMade(ctx, this.voice).catch((error: unknown) => {
      console.error(error);
      problem = 'VOICES DID NOT LOAD';
      return null;
    });
    if (request !== this.request || this.gone) return;
    this.singing = false;
    this.line = kept.line = line;
    this.vocal = kept.vocal = line && toVocal(line, this.mood);
    const { eager } = this;
    this.eager = false;
    if (problem) this.notice = { lines: [problem], left: 3.5 };
    if (!line) return;
    if (eager) this.play();
    else if (aloud) this.hear();
  }

  private pickVoice(voice: number): void {
    if (this.mode === 'playing' || this.won) return;
    if (voice === this.voice && this.vocal) return this.hear();
    this.voice = kept.voice = voice;
    void this.makeVocal(true);
  }

  private pickMood(mood: Mood): void {
    if (this.mode === 'playing' || this.won) return;
    const same = mood === this.mood;
    this.mood = kept.mood = mood;
    // A line on its way will come in the new mood.
    if (this.singing) return;
    if (!this.line) return void this.makeVocal(true);
    if (!same) this.vocal = kept.vocal = toVocal(this.line, mood);
    this.hear();
  }

  private write(): void {
    this.entry.open({
      value: this.draft ?? this.words,
      label: 'Words for the vocal',
      max: RULES.words,
      done: (words) => {
        this.typedAt = this.time;
        if (!words || (words === this.words && this.vocal)) return;
        this.words = kept.words = words;
        void this.makeVocal(true);
      },
    });
  }

  // ---- Input ----

  private press(b: Button): void {
    // Stop works to the very end, also once the drop has been won.
    if (b === 'play' && this.mode === 'playing') return this.stopPlaying();
    if (this.won) return;
    if (b === 'play') return this.play();
    // Touching the words is also how to finish typing them.
    if (this.time - this.typedAt < 0.5) return;
    // The click that follows would take the keyboard away again, so wait for it.
    if (this.mode === 'edit') window.addEventListener('click', () => !this.gone && this.write(), { once: true });
  }

  private stretch(beats: number): void {
    const build = fitBuild(beats);
    if (build === this.build) return;
    this.game.audio.tick(build > this.build);
    this.build = kept.build = build;
  }

  private beatAtX(x: number): number {
    return ((x - this.timeline.x) / this.timeline.w) * ROOM;
  }

  private rectOf(button: Button | Mood | number): Rect {
    if (typeof button === 'number') return this.faces[button]!;
    return button === 'words' || button === 'play' ? this.buttons[button] : this.moods[button];
  }

  pointerDown(p: Pointer): void {
    this.entry.finish();
    const face = this.faces.findIndex((r) => inside(r, p.x, p.y));
    const button = face >= 0 ? face : ([...MOODS, 'words', 'play'] as const).find((b) => inside(this.rectOf(b), p.x, p.y, 1));
    if (button !== undefined) {
      this.pressed = { id: p.id, button };
      return;
    }
    if (this.mode !== 'edit' || !inside(this.timeline, p.x, p.y, 6)) return;
    const at = this.beatAtX(p.x);
    const end = this.build + (this.vocal?.beats ?? RULES.vocalStep);
    // Anywhere left of the vocal moves the edge to the finger. Near the edge, it keeps its distance.
    if (at > this.build - 8 && at < this.build + 2) this.drag = { id: p.id, offset: this.build - at };
    else if (at < this.build) this.drag = { id: p.id, offset: 0 };
    else if (at < end && this.vocal) return this.hear();
    else this.drag = { id: p.id, offset: 0 };
    this.pointerMove(p);
  }

  pointerMove(p: Pointer): void {
    if (this.drag?.id === p.id) this.stretch(this.beatAtX(p.x) + this.drag.offset);
  }

  /** Buttons work on release, the moment phones allow sound. */
  pointerUp(p: Pointer): void {
    if (this.drag?.id === p.id) this.drag = null;
    const { pressed } = this;
    if (pressed?.id !== p.id) return;
    this.pressed = null;
    const { button } = pressed;
    if (!inside(this.rectOf(button), p.x, p.y, 6)) return;
    if (typeof button === 'number') this.pickVoice(button);
    else if (button === 'words' || button === 'play') this.press(button);
    else this.pickMood(button);
  }

  keyDown(key: string, repeat: boolean): void {
    if (this.mode === 'edit' && key === 'ArrowRight') this.stretch(this.build + RULES.buildStep);
    else if (this.mode === 'edit' && key === 'ArrowLeft') this.stretch(this.build - RULES.buildStep);
    else if (repeat) return;
    else if (key >= '1' && key <= String(VOICES.length)) this.pickVoice(Number(key) - 1);
    else if (key === 'e' || key === 'E') this.pickMood(MOODS[(MOODS.indexOf(this.mood) + 1) % MOODS.length]!);
    // Not until this key press is over, or the letter would land in the field.
    else if ((key === 't' || key === 'T') && this.mode === 'edit' && !this.won) setTimeout(() => !this.gone && this.write());
    else if (key === ' ' || key === 'Enter') this.press('play');
  }

  release(): void {
    this.drag = this.pressed = null;
    this.entry.finish();
  }

  dispose(): void {
    this.gone = true;
    this.entry.close();
    this.quiet();
  }

  // ---- Picture ----

  private layout(hud: Rect): { stage: Stage; panel: number; crowd: number } {
    const { view } = this.game;
    const { w, safe } = view;
    const top = hud.y + hud.h;
    const width = Math.min(safe.w - 14, 360);
    const x = Math.round(safe.x + (safe.w - width) / 2);
    // From the bottom up: the words and play, the moods, the voices, the timeline.
    const bh = Math.max(20, Math.round(clamp(safe.h * 0.11, view.css(44), view.css(58))));
    const by = Math.round(safe.y + safe.h - 6 - bh);
    const play = Math.round(width * 0.27);
    this.buttons.words = { x, y: by, w: width - play - 5, h: bh };
    this.buttons.play = { x: x + width - play, y: by, w: play, h: bh };
    const fh = Math.max(24, view.css(44));
    // On a phone on its side the moods sit beside the voices, as there is no height to spare.
    const beside = safe.h < view.css(480);
    const mh = beside ? fh : Math.max(18, view.css(40));
    const my = by - 5 - mh;
    const mx = beside ? x + Math.round(width * 0.6) + 4 : x;
    const mw = (x + width - mx + 3) / MOODS.length;
    MOODS.forEach((m, i) => (this.moods[m] = { x: Math.round(mx + i * mw), y: my, w: Math.round((i + 1) * mw) - Math.round(i * mw) - 3, h: mh }));
    const fw = (beside ? Math.round(width * 0.6) : width) / VOICES.length;
    const fy = beside ? my : my - 5 - fh;
    this.faces = VOICES.map((_, i) => ({ x: Math.round(x + i * fw), y: fy, w: Math.round((i + 1) * fw) - Math.round(i * fw), h: fh }));
    const th = Math.round(clamp(safe.h * 0.14, view.css(44), view.css(78)));
    this.timeline = { x, y: fy - 8 - th, w: width, h: th };
    const panel = this.timeline.y - 8;
    const crowd = Math.round(clamp((panel - top) * 0.3, panel - top < 74 ? 12 : 24, 88));
    return { stage: { area: { x: 0, y: top, w, h: panel - top }, booth: panel - crowd + 6, truss: top + 6 }, panel, crowd };
  }

  draw(hud: Rect): void {
    const { view, reducedMotion } = this.game;
    const { g, w, h } = view;
    const calm = reducedMotion.matches;
    const { stage, panel, crowd } = this.layout(hud);
    const playing = this.mode === 'playing';
    const { part, at } = playing ? this.now() : { part: null, at: 0 };
    const phase = frac(this.beat);
    const cx = Math.round(w / 2);

    view.cached(this.backdrop, (bg) => drawFestival(bg, w, h, stage));
    const far = wheelAt(stage);
    if (far) wheel(g, far.x, far.y, far.r, calm ? 0 : this.beat, false);
    // The first bar of the drop shakes the stage.
    const shake = part === 'drop' && at < 4 && !calm ? Math.round((1 - phase) * 3) * (Math.floor(at * 8) % 2 ? 1 : -1) : 0;
    g.save();
    g.beginPath();
    g.rect(0, stage.area.y, w, h - stage.area.y);
    g.clip();
    g.translate(0, shake);
    this.drawWall(g, stage, part, at);
    for (const s of this.shots) drawBack(g, stage, s);

    const up = part !== 'vocal' && phase < 0.45;
    const happy = this.vocal || playing;
    const heroY = stage.booth - 34 - (up ? 1 : 0);
    const pose = part === 'drop' ? 'win' : part === 'vocal' ? 'play' : working(this.beat);
    drawHero(g, cx, heroY, pose, happy ? 'happy' : 'calm');
    // The players stop for the vocal, and the meters show the crescendo.
    const beat = part === 'vocal' ? 0 : this.beat;
    drawBooth(g, cx, stage.booth, { a: beat, b: beat, level: part === 'build' ? 0.3 + (0.7 * at) / this.build : part === 'drop' ? 1 : part === 'vocal' ? 0.2 : 0.4 });
    drawHeroArms(g, cx, heroY, pose);
    const glow = part === 'build' ? heat(at / this.build) : part === 'vocal' ? C.pink : part === 'drop' ? C.gold : '#8468c0';
    table(g, cx, stage.booth, beat, [glow, '#fff0f6', glow, '#4a2a80']);
    if (part === 'drop') flames(g, stage, 1 - phase, Math.min(60, (stage.booth - stage.area.y) * 0.45));
    for (const s of this.shots) drawFront(g, stage, s);
    // Everyone holds still for the vocal.
    drawCrowd(g, { width: w, floor: panel, height: crowd, beat: part === 'vocal' ? 0.6 : this.beat, energy: this.energy, calm, light: { shade: '#1a1048', dark: [0.2, 0.5], rim: glow } });
    if (part === 'drop' && at < 0.18 && !calm) rect(g, 0, stage.area.y, w, panel, dither(g, C.white));
    g.restore();

    drawConsole(g, w, h, panel);
    this.drawTimeline(g);
    this.faces.forEach((_, i) => this.drawFace(g, i));
    for (const m of MOODS) this.drawMood(g, m);
    this.drawWords(g);
    this.drawPlay(g);
    this.confetti.draw(g);
    if (this.notice.left > 0) this.drawNotice(g, cx, panel);
  }

  private drawWall(g: G, stage: Stage, part: 'build' | 'vocal' | 'drop' | null, at: number): void {
    const r = wall(stage);
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    if (part === 'build') {
      // Boxes close in on the DJ, faster and hotter the nearer it gets.
      const t = at / this.build;
      const rush = at * 0.5 + t * t * this.build * 0.75;
      tunnel(g, r, -rush, (i) => (mod(i, 2) ? heat(t) : C.night));
    } else if (part === 'vocal') {
      const v = this.vocal!;
      spotlight(g, r.x + r.w / 2, stage);
      lyrics(g, r, v.words, heardOf(v, (at * 60) / this.track.bpm + v.lead), HEAT[this.mood]);
    } else if (part === 'drop') {
      // A new picture every bar, each one bigger than the last.
      anyScreen(g, r, Math.floor(at / 4), at, 1, 0.42);
    } else if (this.previewed < (this.vocal?.buffer.duration ?? 0) + 0.4) {
      lyrics(g, r, this.vocal!.words, heardOf(this.vocal!, this.previewed), HEAT[this.mood]);
    } else {
      gridScreen(g, r, this.beat * 0.5, GLOWS.candy, 0.4);
    }
    tiles(g, r);
    g.restore();
  }

  private drawTimeline(g: G): void {
    const r = this.timeline;
    const x = (beat: number) => Math.round(r.x + (beat / ROOM) * r.w);
    const vocalBeats = this.vocal?.beats ?? RULES.vocalStep * 2;
    const cut = x(this.build);
    const drop = x(this.build + vocalBeats);
    const mid = Math.round(r.y + r.h / 2);
    const playing = this.mode === 'playing';
    box(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, '#6d68a4', C.black);
    box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#13102e', C.black);
    for (let b = 1; b < ROOM; b++) if (b % 4 === 0) rect(g, x(b), r.y, 1, r.h, '#3a3570');
    for (let d = 1; d < 4; d++) rect(g, r.x, r.y + (r.h * d) / 4, r.w, 1, '#231f4c');

    // The crescendo: bars that grow and heat up.
    for (let px = r.x; px < cut - 2; px += 3) {
      const t = (px - r.x) / Math.max(1, cut - r.x);
      const h = Math.max(2, Math.round((r.h - 4) * (0.08 + 0.92 * t ** 1.4)));
      rect(g, px, r.y + r.h - 2 - h, 2, h, heat(t));
      rect(g, px, r.y + r.h - 2 - h, 2, 1, C.white);
      rect(g, px + 1, r.y + r.h - 1 - h, 1, h - 1, blend(heat(t), '#2a1a50', 0.3));
    }

    // The vocal, or a gap waiting for one.
    const slot = { x: cut + 2, y: r.y + 1, w: drop - cut - 3, h: r.h - 2 };
    box(g, slot.x, slot.y, slot.w, slot.h, C.black, this.singing ? C.steel : C.pink);
    // Fills up while the voices load, then shows the sound.
    if (this.singing) {
      const h = Math.round((slot.h - 2) * (singer?.loaded ?? 0));
      rect(g, slot.x + 1, slot.y + slot.h - 1 - h, slot.w - 2, h, Math.floor(this.time * 4) % 2 ? dither(g, C.pink) : dither(g, C.pink, 4));
    } else if (this.vocal) {
      const n = Math.floor((slot.w - 3) / 2);
      for (let i = 0; i < n; i++) {
        const h = Math.max(1, Math.round((this.vocal.peaks[Math.floor((i * this.vocal.peaks.length) / n)]! * (slot.h - 8)) / 2));
        rect(g, slot.x + 2 + i * 2, mid - h, 1, h * 2, C.pink);
      }
    }

    // The drop: a kick on every beat.
    const beatW = r.w / ROOM;
    for (let b = this.build + vocalBeats; b < ROOM; b++) {
      const bx = x(b);
      const w = Math.max(1, Math.floor(beatW) - 1);
      for (let i = 0; i < w; i++) {
        const h = Math.round((r.h - 6) * (1 - i / w) ** 1.3);
        rect(g, bx + 1 + i, mid - h / 2, 1, h, i ? C.b : '#d8fff6');
        if (h > 5) rect(g, bx + 1 + i, mid + h * 0.18, 1, h * 0.32, '#1f9a9a');
      }
    }

    if (playing) {
      const px = clamp(x(this.beat), r.x, r.x + r.w - 1);
      rect(g, px - 1, r.y - 3, 3, r.h + 6, C.black);
      rect(g, px, r.y - 3, 1, r.h + 6, C.white);
    } else {
      // The handle to pull.
      const held = !!this.drag;
      const nudge = !held && this.time < 6 && !this.game.reducedMotion.matches ? Math.round(Math.sin(this.time * 5)) : 0;
      const hx = cut + nudge;
      rect(g, hx - 1, r.y - 4, 3, r.h + 8, C.black);
      rect(g, hx, r.y - 4, 1, r.h + 8, C.white);
      // It hangs to the left, so it never covers the vocal.
      box(g, hx - 15, mid - 8, 16, 16, held ? C.gold : C.white, C.black);
      for (let i = 0; i < 4; i++) {
        rect(g, hx - 13 + i, mid - i, 1, i * 2 || 1, C.black);
        rect(g, hx - 2 - i, mid - i, 1, i * 2 || 1, C.black);
      }
    }
  }

  /** A voice: head and shoulders of whoever it belongs to. */
  private drawFace(g: G, i: number): void {
    const r = this.faces[i]!;
    const on = i === this.voice;
    const speaking = on && this.previewed < (this.vocal?.buffer.duration ?? 0);
    const tile = TILES[i % TILES.length]!;
    box(g, r.x, r.y + 1, r.w - 1, r.h, C.black);
    box(g, r.x, r.y, r.w - 1, r.h, on ? tile : blend(tile, '#2a2458', 0.62), on ? C.white : C.black);
    g.save();
    g.beginPath();
    g.rect(r.x + 1, r.y + 1, r.w - 3, r.h - 2);
    g.clip();
    const hop = on && offTheFloor(this.beat) ? 1 : 0;
    drawFriend(g, r.x + (r.w - 1) / 2, r.y + Math.max(5, r.h * 0.26) - hop, FACES[i]!, 0, speaking ? 'happy' : 'calm');
    g.restore();
    if (this.keys) text(g, String(i + 1), r.x + 5, r.y + 6, C.white, { font: 'small' });
  }

  /** One, two or three bars on a meter, getting hotter. */
  private drawMood(g: G, mood: Mood): void {
    const r = this.moods[mood];
    const on = mood === this.mood;
    const down = this.pressed?.button === mood ? 1 : 0;
    keycap(g, r, on ? HEAT[mood] : '#3a3570', down > 0, on ? C.white : C.black);
    const ink = on ? (mood === 'hyped' ? C.white : C.black) : '#c9c2ec';
    const o = { font: 'small' as const, align: 'left' as const };
    const label = mood.toUpperCase();
    const wide = textWidth(label, o);
    const bars = MOODS.indexOf(mood) + 1;
    // All three have a meter, or none.
    const meter = r.w > textWidth('PUMPED', o) + 20;
    const left = Math.round(r.x + (r.w - wide - (meter ? 15 : 0)) / 2);
    const mid = Math.round(r.y + down + r.h / 2) - 2;
    if (meter) {
      for (let i = 0; i < 3; i++) {
        const h = 3 + i * 3;
        rect(g, left + i * 4, mid + 4 - h, 3, h, i < bars ? (on ? ink : HEAT[mood]) : on ? dither(g, ink) : '#231f4c');
      }
    }
    text(g, label, left + (meter ? 15 : 0), mid, ink, o);
  }

  private drawWords(g: G): void {
    const r = this.buttons.words;
    const live = this.mode === 'edit' && !this.won;
    const down = this.pressed?.button === 'words' ? 1 : 0;
    box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, '#6d68a4', C.black);
    box(g, r.x, r.y + down, r.w, r.h - 1, '#13102e', live ? C.pink : C.steel);
    paint(g, PENCIL, r.x + r.w - 14, Math.round(r.y + down + r.h / 2) - 5, { W: live ? C.pink : C.steel, K: C.night });
    const max = r.w - 24;
    const size = { font: 'small' as const };
    const words = this.words.toUpperCase();
    const lines = wrap(words, max, size).slice(0, 2);
    const top = Math.round(r.y + down + r.h / 2 - ((lines.length - 1) * 10) / 2);
    lines.forEach((l, i) => text(g, fit(l, max, size), r.x + 6, top + i * 10, live ? C.white : C.grey, { ...size, align: 'left' }));
  }

  private drawPlay(g: G): void {
    const r = this.buttons.play;
    const playing = this.mode === 'playing';
    const down = this.pressed?.button === 'play' ? 2 : 0;
    const usable = playing || (!this.won && !this.singing);
    const pulse = usable && !playing && Math.floor(this.time * 2.5) % 2 === 0;
    const [x, y] = keycap(g, r, usable ? C.green : '#3a3570', down > 0, pulse || this.eager ? C.white : C.black);
    const ink = usable ? C.white : C.steel;
    // As big as suits the button, up to 16 pixels tall.
    const half = Math.min(8, Math.floor((r.h - 3) / 2) - 3);
    if (playing) box(g, x - half + 2, y - half + 2, half * 2 - 4, half * 2 - 4, ink);
    else for (let i = 0; i < half * 1.25; i++) rect(g, x - half / 2 + i, y - half + Math.round(i * 0.8), 1, (half - Math.round(i * 0.8)) * 2, ink);
  }

  private drawNotice(g: G, cx: number, panel: number): void {
    const width = Math.min(this.game.view.safe.w - 10, 190);
    const lines = this.notice.lines.flatMap((l) => wrap(l, width - 12));
    const h = lines.length * 12 + 8;
    const y = panel - h - 6;
    box(g, cx - width / 2 - 1, y - 1, width + 2, h + 2, C.black);
    box(g, cx - width / 2, y, width, h, C.night, C.white);
    lines.forEach((l, i) => text(g, l, cx, y + 10 + i * 12, C.white));
  }
}

/** Cuts off what doesn't fit, for one very long word. */
function fit(s: string, max: number, o: { font: 'small' }): string {
  while (s.length > 1 && textWidth(s, o) > max) s = s.slice(0, -1);
  return s;
}

/** The console under the stage: brushed panels, a lit edge and screws. */
function drawConsole(g: G, w: number, h: number, y: number): void {
  rect(g, 0, y, w, h - y, '#2e2a5c');
  for (let d = 5; d < h - y; d += 3) rect(g, 0, y + d, w, 1, d % 2 ? '#322e64' : '#2a2654');
  rect(g, 0, y - 1, w, 1, C.black);
  rect(g, 0, y, w, 1, '#a49dd0');
  rect(g, 0, y + 1, w, 2, '#544f8a');
  rect(g, 0, y + 3, w, 1, '#1b1840');
  for (const x of [2, w - 5]) for (const sy of [y + 6, h - 6]) screw(g, x, sy);
}

function spotlight(g: G, x: number, s: Stage): void {
  const top = s.truss + 3;
  const h = s.booth - top;
  for (let y = 0; y < h; y += 2) {
    const w = Math.round(3 + (y / h) * 26);
    rect(g, x - w, top + y, w * 2, 1, dither(g, C.white));
  }
  disc(g, x, top, 4, C.white);
}
