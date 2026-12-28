import discoLoop from '../assets/disco-loop.mp3';
import loveHurts from '../assets/love-hurts.mp3';
import neonSpinCycle from '../assets/neon-spin-cycle.mp3';
import type { TrackSource } from './Track';

export const NEON_SPIN_CYCLE: TrackSource = { title: 'Neon Spin Cycle', url: neonSpinCycle, bpm: 130, beats: 128 };
export const DISCO_LOOP: TrackSource = { title: 'Disco Loop', url: discoLoop, bpm: 120, beats: 128 };
/** The whole song, not a cut from it. */
export const LOVE_HURTS: TrackSource = { title: 'Love Hurts', url: loveHurts, bpm: 132, beats: 424 };
