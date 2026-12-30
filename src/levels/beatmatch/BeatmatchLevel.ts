import { inCrowd } from '../../art/crowd';
import { bezel, desk, nameSticker, sticker } from '../../art/gear';
import { type Arms, drawFriend, drawHero, drawHeroArms, type HeroPose, type Mood } from '../../art/people';
import { Confetti, DECK, drawBooth } from '../../art/props';
import { Deck } from '../../audio/Deck';
import { wrapBeat } from '../../audio/DeckTimeline';
import type { Track } from '../../audio/Track';
import { DISCO_LOOP, NEON_SPIN_CYCLE } from '../../audio/tracks';
import { dj } from '../../core/dj';
import type { Game } from '../../core/Game';
import { approach, clamp, frac, offTheFloor } from '../../core/math';
import type { Pointer } from '../../core/Scene';
import { inside, nowhere, type Rect } from '../../core/View';
import { Crossfader, FADER_LABEL } from '../../ui/Crossfader';
import { DeckControl, type DeckId, type Mode } from '../../ui/DeckControl';
import { box, C, rect, text } from '../../ui/pixels';
import { drawWave } from '../../ui/waveform';
import type { Level } from '../Level';
import { rateLow } from '../ratings';
import { drawBeams, drawBulbs, drawFloor, drawRoom, drawSpeaker, SPEAKER_WIDTH } from './room';
import { changeBpm, RULES, slideBeats, snap, SyncJudge } from './rules';

/** How long a deck's tag stays big after its speed changes, in seconds, and how long its ring takes. */
const PULSE = 0.8;
const RING = 0.32;

export async function loadBeatmatch(game: Game): Promise<Level> {
  const [a, b] = await Promise.all([game.audio.track(NEON_SPIN_CYCLE), game.audio.track(DISCO_LOOP)]);
  return new BeatmatchLevel(game, a, b);
}

interface Layout {
  deskTop: number;
  /** Whether there is only a strip of the bedroom to see. */
  low: boolean;
  panel: Rect;
  fader: Rect;
  control: Rect;
  deskEnd: number;
}

/**
 * Level 1. The decks start at different tempos with their beats apart. The player matches the BPM,
 * slides the waveforms until the kick drums land together, and keeps the mix there for ten seconds.
 */
class BeatmatchLevel implements Level {
  private a: Deck;
  private b: Deck;
  private fader = new Crossfader(RULES.blend);
  private control = new DeckControl((deck, mode, dir) => this.press(deck, mode, dir));
  private judge = new SyncJudge();
  private confetti = new Confetti();
  private room = {};
  private lastHeard: number;
  private beatA = 0;
  private beatB = 0;
  private energy = 0.1;
  private lock = 0;
  /** Recent BPM changes, which make the number on that deck jump. */
  private push: Record<DeckId, number> = { a: 0, b: 0 };
  /** Seconds since each deck's BPM last changed, for the pulse of its tag. */
  private changed: Record<DeckId, number> = { a: 9, b: 9 };
  private waves: Record<DeckId, Rect> = { a: nowhere(), b: nowhere() };

  constructor(
    private game: Game,
    trackA: Track,
    trackB: Track,
  ) {
    const { ctx, master } = game.audio;
    const start = ctx.currentTime + 0.1;
    this.a = new Deck(ctx, master, trackA, RULES.startBpm.a, start, 0);
    this.b = new Deck(ctx, master, trackB, RULES.startBpm.b, start, RULES.startOffset);
    this.lastHeard = game.audio.heardTime();
    this.mix();
  }

  get won(): boolean {
    return this.judge.won;
  }

  get rating(): number {
    return rateLow(this.judge.time, RULES.bars);
  }

  get why(): string {
    return `BLENDED IN ${Math.round(this.judge.time)} SEC`;
  }

  get progress(): number {
    return this.judge.held / RULES.holdSeconds;
  }

  update(dt: number): void {
    // The clock on the goal runs on the music, so a slow frame can't cost the player time.
    const heard = this.game.audio.heardTime();
    const played = clamp(heard - this.lastHeard, 0, 0.25);
    this.lastHeard = heard;
    this.beatA = this.a.beatAt(heard);
    this.beatB = this.b.beatAt(heard);
    this.fader.update(dt);
    this.control.update(dt);
    this.mix();

    const wasWon = this.judge.won;
    this.judge.update(played, this.b.bpm - this.a.bpm, this.phase, this.fader.blended);
    if (this.judge.won && !wasWon) {
      this.game.audio.fx.cheer();
      this.confetti.burst(this.game.view.w, this.game.view.h, this.game.reducedMotion.matches ? 40 : 170);
    }
    this.energy = approach(this.energy, this.judge.quality, this.judge.synced ? 2.5 : 1.6, dt);
    this.lock = approach(this.lock, this.judge.synced ? 1 : 0, 8, dt);
    for (const d of ['a', 'b'] as const) {
      this.push[d] = approach(this.push[d], 0, 9, dt);
      this.changed[d] += dt;
    }
    this.confetti.update(dt, this.game.view.h);
  }

  /** How far deck B's beat is ahead of deck A's, from -0.5 to 0.5. */
  private get phase(): number {
    return wrapBeat(this.beatB - this.beatA);
  }

  pointerDown(p: Pointer): void {
    if (this.fader.pointerDown(p) || this.control.pointerDown(p)) return;
    // Touching a waveform is the natural way to say "this one".
    for (const d of ['a', 'b'] as const) if (inside(this.waves[d], p.x, p.y)) this.control.select(d);
  }

  pointerMove(p: Pointer): void {
    this.fader.pointerMove(p);
  }

  pointerUp(p: Pointer): void {
    this.fader.pointerUp(p);
    this.control.pointerUp(p);
  }

  keyDown(key: string, repeat: boolean): void {
    this.fader.key(key, true);
    if (!repeat) this.control.keyDown(key);
  }

  keyUp(key: string): void {
    this.fader.key(key, false);
    this.control.keyUp(key);
  }

  release(): void {
    this.fader.release();
    this.control.release();
  }

  dispose(): void {
    this.a.stop();
    this.b.stop();
  }

  private press(id: DeckId, mode: Mode, dir: 1 | -1): void {
    if (this.judge.won) return;
    const deck = id === 'a' ? this.a : this.b;
    const other = id === 'a' ? this.b : this.a;
    const bpm = mode === 'bpm' ? changeBpm(deck.bpm, dir) : deck.bpm;
    const move = mode === 'align' ? slideBeats(dir) : 0;
    const at = deck.now();
    const ahead = wrapBeat(deck.beatAt(at) - other.beatAt(at));
    deck.adjust(bpm, bpm === other.bpm ? snap(ahead, move) : move);
    if (mode === 'bpm') {
      this.push[id] = dir;
      this.changed[id] = 0;
    }
    this.game.audio.fx.tick(dir > 0);
  }

  private mix(): void {
    const [a, b] = this.fader.gains;
    const now = this.game.audio.ctx.currentTime;
    this.a.gain.gain.setTargetAtTime(a, now, 0.015);
    this.b.gain.gain.setTargetAtTime(b, now, 0.015);
  }

  // ---- Picture ----

  private layout(hud: Rect): Layout {
    const { view } = this.game;
    const { w, safe } = view;
    // Phones held upright stack the crossfader over the controller. Wider screens put them side by side.
    const stacked = w < 300;
    const pw = Math.min(w, 380);
    const x = Math.round((w - pw) / 2);
    const ph = Math.round(clamp(safe.h * (stacked ? 0.19 : 0.2), 44, 84));
    const faderH = Math.max(view.css(46), 18) + FADER_LABEL;
    const controlH = Math.round(clamp(safe.h * (stacked ? 0.17 : 0.22), view.css(112), 76));
    const controls = stacked ? faderH + 2 + controlH : controlH;
    const deskH = 6 + ph + 5 + controls + 6;
    // Share what is left between the booth above and the crowd below.
    const free = safe.y + safe.h - hud.y - hud.h - deskH;
    const crowd = free < 64 ? 0 : Math.round(Math.max(free - 104, free * 0.36));
    const deskTop = hud.y + hud.h + free - crowd;
    const y = deskTop + 6 + ph + 5;
    const left = x + Math.max(4, safe.x - x + 2);
    const inner = pw - (left - x) * 2;
    const controlW = stacked ? inner : Math.round(Math.min(210, inner * 0.58));
    return {
      deskTop,
      low: free - crowd <= 52,
      panel: { x, y: deskTop + 6, w: pw, h: ph },
      fader: stacked
        ? { x: left, y, w: inner, h: faderH }
        : { x: left + controlW + 4, y, w: inner - controlW - 4, h: controlH },
      control: { x: left, y: stacked ? y + faderH + 2 : y, w: controlW, h: controlH },
      deskEnd: deskTop + deskH,
    };
  }

  draw(hud: Rect): void {
    const { view } = this.game;
    const { g, w } = view;
    const l = this.layout(hud);
    const top = hud.y + hud.h;
    view.cached(this.room, (bg) => drawRoom(bg, view, top + 10, l.deskTop, l.deskEnd));
    drawBulbs(g, view, top + 2, this.beatA);
    drawBeams(g, { x: 0, y: top, w, h: l.deskTop - top }, this.beatA, clamp((this.energy - 0.55) * 2.2, 0, 1));
    drawFloor(g, view, l.deskEnd, this.beatA, this.game.reducedMotion.matches ? 0 : this.energy);

    this.drawBooth(l, top);
    this.drawPanel(l);
    this.drawControls(l);
    this.drawCrowd(l);
    this.confetti.draw(g);
  }

  /** Two-frame dancing on the beat, the way old sprites do it. */
  private dance(i: number): { hop: number; arms: Arms; mood: Mood } {
    const e = this.energy;
    const party = this.judge.synced || this.won;
    const clash = this.fader.blended && !party ? 1 - e : 0;
    // Everyone dances to deck A. When the beats clash, they lose each other's timing.
    const beat = this.beatA + ((i * 0.37) % 1) * clash * 0.6;
    const up = offTheFloor(beat);
    const height = this.game.reducedMotion.matches ? 1 : e > 0.6 ? 2 + Math.round(e * 3) : 1;
    const excited = e > 0.62 + (i % 4) * 0.05;
    return {
      hop: up ? height : 0,
      arms: !excited ? 0 : e > 0.8 ? (up ? 2 : 1) : up ? 1 : 0,
      mood: party ? 'happy' : clash > 0.55 ? 'sad' : 'calm',
    };
  }

  private drawBooth(l: Layout, top: number): void {
    const { g, w, h } = this.game.view;
    const cx = Math.round(w / 2);
    const room = l.deskTop - top;
    // Only the head and shoulders fit above the desk on a phone held sideways.
    const headY = l.deskTop - Math.min(34, room - 14);
    const deckX = w < 180 ? 32 : 37;

    // Speakers fill the edges; friends stand between them and the booth.
    const kick = this.energy > 0.3 && frac(this.beatA) < 0.3;
    const speakers = w >= 300;
    const deskLeft = l.panel.x;
    if (speakers) {
      for (const x of [Math.max(2, deskLeft + 4), Math.min(w - SPEAKER_WIDTH - 2, w - deskLeft - 4 - SPEAKER_WIDTH)]) {
        drawSpeaker(g, x, l.deskTop, Math.min(room - 12, 70), kick);
      }
    }
    const from = deckX + DECK.w / 2 + 11;
    const to = speakers ? w / 2 - Math.max(2, deskLeft + 4) - SPEAKER_WIDTH - 10 : w / 2 - 8;
    // With no room for a crowd in front, they all squeeze in here.
    const most = h - l.deskEnd < 16 ? 9 : 2;
    for (let i = Math.min(most, Math.floor((to - from) / 22) + 1) - 1; i >= 0; i--) {
      for (const side of [0, 1]) {
        const n = i * 2 + side;
        const d = this.dance(n + 1);
        drawFriend(g, cx + (side ? 1 : -1) * (from + i * 22), headY + 4 + (i % 2) * 2 - d.hop, n, d.arms, d.mood);
      }
    }

    const d = this.dance(0);
    // One hand stays on the wheel of the deck being nudged, and the other goes to the mixer.
    const pose: HeroPose = this.won ? 'win' : Math.abs(this.push.a) > 0.2 ? 'right' : Math.abs(this.push.b) > 0.2 ? 'left' : 'play';
    const heroY = headY - Math.min(2, d.hop);
    drawHero(g, cx, heroY, pose, d.mood);
    drawBooth(g, cx, l.deskTop + 1, { a: this.beatA, b: this.beatB, fader: this.fader.value, level: 0.4 + this.energy * 0.6, reach: deckX });
    drawHeroArms(g, cx, heroY, pose);

    const { panel } = l;
    const edge = panel.x > 0 ? 5 : 0;
    const x = panel.x - edge;
    const width = panel.w + edge * 2;
    desk(g, x, l.deskTop, width, l.deskEnd - l.deskTop);
    if (width < 300) return;
    const end = l.fader.x + l.fader.w;
    // In a low room the party hides the poster with the DJ's name, so there is a sticker with it too.
    const named = dj.name && l.low;
    if (named) nameSticker(g, end, l.deskEnd - 10, dj.name);
    else [2, 0, 1, 4].forEach((k, i) => sticker(g, end - 10 - i * 29, l.deskEnd - 9 - (i % 2) * 2, k));
  }

  private drawPanel(l: Layout): void {
    const { g } = this.game.view;
    const { panel: p } = l;
    const half = Math.floor(p.h / 2);
    const mid = p.y + half;
    this.waves = { a: { ...p, h: half }, b: { ...p, y: mid, h: half } };
    bezel(g, p.x, p.y, p.w, p.h);
    // The deck under control gets a tinted lane, so it is clear which waveform will move.
    const chosen = this.waves[this.control.deck];
    rect(g, chosen.x, chosen.y, chosen.w, chosen.h, this.control.deck === 'a' ? '#38203c' : '#16304c');
    // While its speed changes, the whole lane lights up along with its tag.
    for (const d of ['a', 'b'] as const) {
      const lane = this.waves[d];
      if (this.changed[d] < PULSE) rect(g, lane.x, lane.y, lane.w, lane.h, d === 'a' ? '#5c2c48' : '#1d4a68');
    }

    const playX = Math.round(p.x + p.w / 2);
    const pxPerSecond = p.w / clamp(p.w / 80, 2, 4.4);
    const [ga, gb] = this.fader.gains;
    const locked = this.lock > 0.5;
    const shared = { pxPerSecond, playX };
    // A deck that is faded out goes dark.
    drawWave(g, { x: p.x, y: p.y + 2, w: p.w, h: half - 2 }, {
      ...shared,
      track: this.a.track,
      beat: this.beatA,
      bpm: this.a.bpm,
      up: true,
      color: ga > 0.3 ? C.a : C.aDark,
      dark: ga > 0.3 ? C.aDark : '#4a2440',
      beatColor: locked ? C.gold : C.white,
    });
    drawWave(g, { x: p.x, y: mid, w: p.w, h: half - 2 }, {
      ...shared,
      track: this.b.track,
      beat: this.beatB,
      bpm: this.b.bpm,
      up: false,
      color: gb > 0.3 ? C.b : C.bDark,
      dark: gb > 0.3 ? C.bDark : '#1d3c5c',
      beatColor: locked ? C.gold : C.white,
    });

    // The present: both kicks should cross this line together.
    const flash = locked && frac(this.beatA) < 0.25;
    rect(g, p.x, mid, p.w, 1, locked ? C.gold : C.steel);
    if (flash) rect(g, playX - 3, p.y, 7, p.h, C.gold);
    rect(g, playX - 1, p.y, 3, p.h, C.black);
    rect(g, playX, p.y, 1, p.h, flash ? C.white : C.red);
    for (let i = 0; i < 3; i++) {
      rect(g, playX - 2 + i, p.y + i, 5 - i * 2, 1, C.red);
      rect(g, playX - 2 + i, p.y + p.h - 1 - i, 5 - i * 2, 1, C.red);
    }

    this.plate(p.x, p.y, half, 'a', this.a.bpm);
    this.plate(p.x, mid, half, 'b', this.b.bpm);
  }

  private drawControls(l: Layout): void {
    const { view } = this.game;
    this.fader.draw(view, l.fader);
    const { deck, mode } = this.control;
    const bpmOk = this.a.bpm === this.b.bpm;
    this.control.draw(view, l.control, {
      bpm: this[deck].bpm,
      phase: this.phase * (deck === 'b' ? 1 : -1),
      good: bpmOk && (mode === 'bpm' || Math.abs(this.phase) <= RULES.phaseTolerance),
    });
  }

  private plate(x: number, y: number, h: number, deck: DeckId, bpm: number): void {
    const { g } = this.game.view;
    const on = this.control.deck === deck;
    const color = deck === 'a' ? C.a : C.b;
    const since = this.changed[deck];
    // Jumps to double size when the speed changes, throws off a ring, and settles back.
    const big = since < PULSE;
    const pop = since < 0.07 ? 1 : 0;
    const w = big ? 70 : 44;
    const tall = big ? Math.min(22, h - 2) : 14;
    const px = x + 3;
    const py = Math.round(y + (h - tall) / 2);
    if (since < RING && !this.game.reducedMotion.matches) {
      const out = 2 + Math.round((since / RING) * 7);
      for (
        const [rx, ry, rw, rh] of [
          [px - out, py - out, w + out * 2, 2],
          [px - out, py + tall + out - 2, w + out * 2, 2],
          [px - out, py - out, 2, tall + out * 2],
          [px + w + out - 2, py - out, 2, tall + out * 2],
        ] as const
      ) rect(g, rx, ry, rw, rh, color);
    }
    box(g, px - pop, py - pop, w + pop * 2, tall + pop * 2, on ? color : C.black, big ? C.white : on ? C.black : color);
    const ink = on ? C.black : color;
    const cy = py + tall / 2;
    text(g, deck.toUpperCase(), px + (big ? 9 : 8), cy, ink);
    text(g, String(bpm), px + w - 2, cy - (big ? 0 : Math.round(this.push[deck] * 2)), ink, { align: 'right', size: big ? 16 : 8 });
  }

  private drawCrowd(l: Layout): void {
    const { g, w, h } = this.game.view;
    const space = h - l.deskEnd;
    if (space < 16) return;
    const gap = 24;
    // Fill the floor from the back row forward, each row standing between the heads of the last.
    const rows = Math.max(1, Math.floor((space - 4) / 28));
    for (let row = 0; row < rows; row++) {
      const y = l.deskEnd + (rows === 1 ? Math.max(9, space - 26) : 12 + (row * (space - 38)) / (rows - 1));
      const n = Math.ceil(w / gap) + 1;
      const start = w / 2 - ((n - 1) * gap) / 2 + (row % 2 ? gap / 2 : 0);
      for (let i = 0; i < n; i++) {
        const id = inCrowd(i, row);
        const d = this.dance(id);
        drawFriend(g, start + i * gap, y - d.hop + (id % 3), id, d.arms, 'back');
      }
    }
  }
}
