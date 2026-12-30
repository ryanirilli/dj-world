import { drawCrowd } from '../../art/crowd';
import { lasersBehind, lasersInFront, SHOT, type Shot } from '../../art/lasers';
import { heat } from '../../art/palette';
import { drawHero, drawHeroArms, playing } from '../../art/people';
import { Confetti, drawBooth } from '../../art/props';
import { flames, table, wheel } from '../../art/stage';
import type { Mood } from '../../audio/energy';
import { VOICES } from '../../audio/Singer';
import type { Track } from '../../audio/Track';
import { NEON_SPIN_CYCLE } from '../../audio/tracks';
import type { Game } from '../../core/Game';
import { approach, frac, offTheFloor } from '../../core/math';
import type { Pointer } from '../../core/Scene';
import { inside, type Rect } from '../../core/View';
import { C, clipped, dither, type G, rect } from '../../ui/pixels';
import { TextEntry } from '../../ui/TextEntry';
import type { Level } from '../Level';
import { drawFestival, wheelAt } from './festival';
import { beatAt, type Control, controlAt, type Layout, layout, MOODS, rectOf } from './layout';
import { drawConsole, drawMood, drawNotice, drawPlay, drawStop, drawTap, drawTimeline, drawVoice, drawWords, MOOD_COLORS } from './panel';
import { type Now, Playback } from './Playback';
import { fitBuild, isOpen, judge, markerAt, RULES, type Timing } from './rules';
import { Studio } from './Studio';
import { drawSwing } from './swing';
import { drawWall, type Programme } from './wall';

/** What the player made last, for the next time. */
const studio = new Studio();
let lastBuild = RULES.buildStart;

export async function loadDrop(game: Game): Promise<Level> {
  return new DropLevel(game, await game.audio.track(NEON_SPIN_CYCLE));
}

/**
 * Level 4. The player stretches a crescendo on a timeline, types a vocal, and hits play. While the
 * crescendo climbs, a marker swings back and forth over a line. As it peaks, the vocal shows up in the
 * middle of that line: a tap when the marker is on it sets the vocal off, and then the beat drops. Any
 * other tap, or none, and it all falls flat. The Studio makes the vocal and Playback plays it all; this
 * holds what the player does and what the stage makes of it.
 */
class DropLevel implements Level {
  won = false;
  over = false;
  private build = lastBuild;
  private sound: Playback;
  private entry = new TextEntry();
  /** When a line was last typed. */
  private typedAt = -1;
  /** Play was pressed before the vocal was ready. */
  private eager = false;
  private gone = false;
  private energy = 0.1;
  private time = 0;
  private notice = { words: '', left: 0 };
  /** The finger on the timeline, and how far it is from the crescendo's edge in beats. */
  private drag: { id: number; offset: number } | null = null;
  private pressed: { id: number; control: Control } | null = null;
  /** Where the marker was when the player tapped, and what that was worth. */
  private landed: { marker: number; timing: Timing } | null = null;
  private shots: Shot[] = [];
  private lastBeat = -1;
  private confetti = new Confetti();
  private backdrop = {};
  /** Where everything was drawn last. */
  private places: Layout | null = null;
  private keys = !matchMedia('(any-pointer: coarse)').matches;

  constructor(
    private game: Game,
    private track: Track,
  ) {
    this.sound = new Playback(game.audio, track);
    // The last visit may have ended with a line still on its way.
    if (!studio.vocal || studio.recording) void this.record(false);
    studio.warmUp();
  }

  get result(): string {
    return this.landed?.timing === 'perfect' ? 'PERFECT TIMING!' : 'RIGHT ON TIME';
  }

  get progress(): number {
    if (this.won) return 1;
    const { part } = this.sound.now;
    return { party: 0, flop: 0, build: 0.7 * this.climbed, vocal: 0.8, drop: 1 }[part];
  }

  /** The crescendo and the words can be changed. */
  private get editing(): boolean {
    return this.sound.now.part === 'party' && !this.won;
  }

  /** There is something to stop. */
  private get performing(): boolean {
    const { part } = this.sound.now;
    return part !== 'party' && part !== 'flop';
  }

  /** From 0 to 1, how far up the crescendo is. */
  private get climbed(): number {
    const { part, at } = this.sound.now;
    return part === 'build' ? Math.min(1, at / this.build) : 0;
  }

  update(dt: number): void {
    const { view } = this.game;
    this.time += dt;
    this.sound.update(dt);
    this.notice.left -= dt;
    for (const s of this.shots) s.age += dt;
    this.shots = this.shots.filter((s) => s.age < SHOT);
    this.confetti.update(dt, view.h);
    const { part, at } = this.sound.now;
    if (part === 'drop') this.party(at);
    if (part === 'build' && at > this.build + RULES.hold) this.flop(markerAt(at, this.build));
    if (part === 'flop' && at > RULES.flop) this.sound.rest();
    const energy = { party: 0.15, build: 0.2 + 0.65 * this.climbed, vocal: 0.3, drop: 1, flop: 0 }[part];
    this.energy = approach(this.energy, energy, part === 'drop' || part === 'flop' ? 12 : 3, dt);
  }

  /** The beat is back, for `at` beats now: lasers on every one of them, and confetti on the first. */
  private party(at: number): void {
    const { view, audio, reducedMotion } = this.game;
    const n = Math.floor(at);
    if (n !== this.lastBeat) {
      if (n === 0) this.confetti.burst(view.w, view.h, (reducedMotion.matches ? 40 : 80 + this.build * 5) * (this.landed?.timing === 'perfect' ? 2 : 1));
      this.lastBeat = n;
      this.shots = [{ laser: n % 4, step: n, age: 0 }, { laser: (n + 2) % 4, step: n, age: 0 }];
    }
    if (!this.won && at >= RULES.dropToWin) {
      this.won = true;
      audio.fx.cheer();
    }
  }

  // ---- What the player can do ----

  private play(): void {
    this.eager = studio.recording;
    if (this.eager) return;
    // The voices didn't load last time, so this is another try.
    if (!studio.vocal) return void this.record(true);
    this.lastBeat = -1;
    this.landed = null;
    this.sound.climb(this.build);
  }

  /** The one that counts: now, or not. */
  private tap(): void {
    const { sound, build } = this;
    if (!sound.waiting || !studio.vocal) return;
    const beat = sound.now.at - RULES.delay;
    // Nothing to aim at yet.
    if (!isOpen(beat, build)) return this.game.audio.fx.miss();
    const marker = markerAt(beat, build);
    const timing = judge(marker);
    if (timing === 'miss') return this.flop(marker);
    this.landed = { marker, timing };
    sound.release(studio.vocal);
  }

  private flop(marker: number): void {
    this.landed = { marker, timing: 'miss' };
    this.sound.flop();
    this.game.audio.fx.womp();
  }

  /** Plays, unless something is playing. A tap that came just too late doesn't start it all over. */
  private again(): void {
    const { part, at } = this.sound.now;
    if (!this.won && (part === 'party' || (part === 'flop' && at > 1))) this.play();
  }

  private stop(): void {
    this.sound.stop();
    this.over = this.won;
  }

  private hear(): void {
    if (studio.vocal) this.sound.preview(studio.vocal);
  }

  /** Has the words said in the chosen voice, and then plays them unless `aloud` is false. */
  private async record(aloud: boolean): Promise<void> {
    this.notice.left = 0;
    const outcome = await studio.record(this.game.audio.ctx);
    if (!outcome || this.gone) return;
    const { eager } = this;
    this.eager = false;
    if (outcome.problem) this.notice = { words: outcome.problem, left: 3.5 };
    if (!studio.vocal) return;
    if (eager) this.play();
    else if (aloud) this.hear();
  }

  private pickVoice(voice: number): void {
    if (!this.editing) return;
    if (voice === studio.voice && studio.vocal) return this.hear();
    studio.voice = voice;
    void this.record(true);
  }

  private pickMood(mood: Mood): void {
    if (!this.editing) return;
    studio.mood = mood;
    if (studio.recording) return;
    if (studio.vocal) this.hear();
    else void this.record(true);
  }

  private write(): void {
    if (this.gone) return;
    this.entry.open({
      value: studio.draft ?? studio.words,
      label: 'Words for the vocal',
      max: RULES.words,
      done: (words) => {
        this.typedAt = this.time;
        if (!words || (words === studio.words && studio.vocal)) return;
        studio.words = words;
        void this.record(true);
      },
    });
  }

  private stretch(beats: number): void {
    const build = fitBuild(beats);
    if (build === this.build) return;
    this.game.audio.fx.tick(build > this.build);
    this.build = lastBuild = build;
  }

  private press(control: Control): void {
    if (typeof control === 'number') this.pickVoice(control);
    else if (control === 'play') this.again();
    // Stop works to the very end, also once the drop has been won.
    else if (control === 'stop') this.stop();
    else if (control !== 'words') this.pickMood(control);
    // Touching the words is also how to finish typing them. Otherwise, the click that follows would take
    // the keyboard away again, so wait for it.
    else if (this.editing && this.time - this.typedAt >= 0.5) window.addEventListener('click', () => this.write(), { once: true });
  }

  // ---- Input ----

  pointerDown(p: Pointer): void {
    this.entry.finish();
    if (!this.places) return;
    const { timeline } = this.places;
    const control = controlAt(this.places, p.x, p.y);
    // A tap anywhere will do, the moment it lands.
    if (this.sound.waiting && control !== 'stop') return this.tap();
    if (control !== undefined) {
      this.pressed = { id: p.id, control };
      return;
    }
    if (!this.editing || !inside(timeline, p.x, p.y, 6)) return;
    const at = beatAt(timeline, p.x);
    // Near the edge of the crescendo a finger keeps its distance from it. Anywhere else the edge jumps to
    // the finger, but not from the vocal, which is there to be heard.
    const near = at > this.build - 8 && at < this.build + 2;
    if (!near && studio.vocal && at >= this.build && at < this.build + studio.vocal.beats) return this.hear();
    this.drag = { id: p.id, offset: near ? this.build - at : 0 };
    this.pointerMove(p);
  }

  pointerMove(p: Pointer): void {
    if (this.places && this.drag?.id === p.id) this.stretch(beatAt(this.places.timeline, p.x) + this.drag.offset);
  }

  /** Buttons work on release, the moment phones allow sound. */
  pointerUp(p: Pointer): void {
    if (this.drag?.id === p.id) this.drag = null;
    const { pressed, places } = this;
    if (!places || pressed?.id !== p.id) return;
    this.pressed = null;
    if (inside(rectOf(places, pressed.control), p.x, p.y, 6)) this.press(pressed.control);
  }

  keyDown(key: string, repeat: boolean): void {
    const step = key === 'ArrowRight' ? RULES.buildStep : key === 'ArrowLeft' ? -RULES.buildStep : 0;
    if (step && this.editing) this.stretch(this.build + step);
    else if (repeat) return;
    else if (key === ' ' || key === 'Enter') {
      if (this.sound.waiting) this.tap();
      else if (this.won) this.stop();
      else this.again();
    } else if (key >= '1' && key <= String(VOICES.length)) this.press(Number(key) - 1);
    else if (key === 'e' || key === 'E') this.press(MOODS[(MOODS.indexOf(studio.mood) + 1) % MOODS.length]!);
    // Not until this key press is over, or the letter would land in the field.
    else if ((key === 't' || key === 'T') && this.editing) setTimeout(() => this.write());
  }

  release(): void {
    this.drag = this.pressed = null;
    this.entry.finish();
  }

  dispose(): void {
    this.gone = true;
    this.entry.close();
    this.sound.stop();
  }

  // ---- Picture ----

  draw(hud: Rect): void {
    const { view } = this.game;
    const { g, w, h } = view;
    const places = (this.places = layout(view, hud, this.performing));
    const { stage, panel } = places;
    view.cached(this.backdrop, (bg) => drawFestival(bg, w, h, stage));
    this.drawStage(g, places);
    drawConsole(g, w, h, panel);
    this.drawPanel(g, places);
    this.confetti.draw(g);
    if (this.notice.left > 0) drawNotice(g, this.notice.words, Math.round(w / 2), panel, Math.min(view.safe.w - 10, 190));
  }

  private drawStage(g: G, { stage, panel, crowd }: Layout): void {
    const { view, reducedMotion } = this.game;
    const { w, h } = view;
    const calm = reducedMotion.matches;
    const { now } = this.sound;
    const { part, at } = now;
    const { beat } = this.sound;
    const phase = frac(beat);
    const cx = Math.round(w / 2);
    // Everyone holds still for the vocal.
    const still = part === 'vocal' || part === 'flop';
    const far = wheelAt(stage);
    if (far) wheel(g, far.x, far.y, far.r, calm ? 0 : beat, false);
    clipped(g, { x: 0, y: stage.area.y, w, h: h - stage.area.y }, () => {
      // The first bar of the drop shakes the stage.
      if (part === 'drop' && at < 4 && !calm) g.translate(0, Math.round((1 - phase) * 3) * (Math.floor(at * 8) % 2 ? 1 : -1));
      drawWall(g, stage, this.programme(now));
      for (const s of this.shots) lasersBehind(g, stage, s);

      const heroY = stage.booth - 34 - (!still && offTheFloor(beat) ? 1 : 0);
      const pose = part === 'drop' ? 'win' : still ? 'play' : playing(beat);
      const glow = { party: '#8468c0', build: heat(this.climbed), vocal: C.pink, drop: C.gold, flop: '#3a3570' }[part];
      drawHero(g, cx, heroY, pose, part === 'flop' ? 'sad' : studio.vocal ? 'happy' : 'calm');
      // The players stop for the vocal, and the meters show the crescendo.
      const turning = still ? 0 : beat;
      drawBooth(g, cx, stage.booth, { a: turning, b: turning, level: { party: 0.4, build: 0.3 + 0.7 * this.climbed, vocal: 0.2, drop: 1, flop: 0 }[part] });
      drawHeroArms(g, cx, heroY, pose);
      table(g, cx, stage.booth, turning, [glow, '#fff0f6', glow, '#4a2a80']);
      if (part === 'drop') flames(g, stage, 1 - phase, Math.min(60, (stage.booth - stage.area.y) * 0.45));
      for (const s of this.shots) lasersInFront(g, stage, s);
      drawCrowd(g, {
        width: w,
        floor: panel,
        height: crowd,
        beat: still ? 0.6 : beat,
        energy: this.energy,
        calm,
        light: { shade: '#1a1048', dark: [0.2, 0.5], rim: glow },
      });
      if (part === 'drop' && at < 0.18 && !calm) rect(g, 0, stage.area.y, w, panel, dither(g, C.white));
    });
  }

  /** What the video wall shows. */
  private programme({ part, at }: Now): Programme {
    if (part === 'build') return { show: 'build', at, build: this.build };
    if (part === 'drop') return { show: 'drop', at };
    if (part === 'flop') return { show: 'flop' };
    const { vocal } = studio;
    const { beat, previewed } = this.sound;
    const words = (seconds: number): Programme => ({
      show: 'words',
      words: vocal!.words,
      said: studio.said(seconds),
      color: MOOD_COLORS[studio.mood],
      spotlight: part === 'vocal',
    });
    if (part === 'vocal') return words((at * 60) / this.track.bpm);
    return vocal && previewed < vocal.buffer.duration + 0.4 ? words(previewed) : { show: 'party', beat };
  }

  private drawPanel(g: G, { timeline, voices, buttons }: Layout): void {
    const { vocal, recording } = studio;
    const { beat, previewed, now: { part, at } } = this.sound;
    const { performing } = this;
    const down = (c: Control) => this.pressed?.control === c;
    // The handle moves a little at first, to be noticed.
    const nudge = !this.drag && this.time < 6 && !this.game.reducedMotion.matches ? Math.round(Math.sin(this.time * 5)) : 0;
    const gap = vocal?.beats ?? RULES.vocalStep * 2;
    if (vocal && (part === 'build' || part === 'vocal' || part === 'flop')) {
      drawSwing(g, timeline, {
        marker: this.landed?.marker ?? markerAt(at, this.build),
        landed: this.landed?.timing ?? null,
        open: part !== 'build' || isOpen(at, this.build),
        climbed: part === 'build' ? this.climbed : 1,
        vocal,
        said: part === 'vocal' ? at / gap : 0,
        since: part === 'build' ? 0 : at,
      });
    } else drawTimeline(g, timeline, {
        build: this.build,
        gap,
        vocal,
        loading: recording ? studio.loaded : null,
        beat: performing ? this.build + gap + at : null,
        held: !!this.drag,
        nudge,
        blink: Math.floor(this.time * 4) % 2 > 0,
      });
    voices.forEach((r, i) => {
      const on = i === studio.voice;
      drawVoice(g, r, i, { on, speaking: on && previewed < (vocal?.buffer.duration ?? 0), hop: on && offTheFloor(beat) ? 1 : 0, key: this.keys });
    });
    for (const m of MOODS) drawMood(g, buttons[m], m, m === studio.mood, down(m));
    if (performing) {
      // Nothing here can be changed for now, so it goes dark.
      const top = voices[0]!.y - 1;
      rect(g, timeline.x - 1, top, timeline.w + 3, buttons.play.y - top - 2, dither(g, '#2e2a5c'));
      drawStop(g, buttons.stop, down('stop'));
    }
    drawWords(g, buttons.words, studio.words, this.editing, down('words'));
    if (performing) return drawTap(g, buttons.play, part === 'build' && isOpen(at, this.build) && !this.landed, part !== 'drop' && !!this.landed);
    const usable = !this.won && !recording;
    const pulse = usable && Math.floor(this.time * 2.5) % 2 === 0;
    drawPlay(g, buttons.play, { usable, lit: pulse || this.eager, down: down('play') });
  }
}
