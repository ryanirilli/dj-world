import { loadBeatmatch } from './beatmatch/BeatmatchLevel';
import { loadDrop } from './drop/DropLevel';
import { RATINGS } from './drop/rules';
import { loadIbiza } from './ibiza/IbizaLevel';
import type { LevelDefinition } from './Level';
import { loadPromoter } from './promoter/PromoterLevel';
import { RULES } from './visuals/rules';
import { loadVisuals } from './visuals/VisualsLevel';

/** The career, in order. Give a definition a `load` function to make it playable. */
export const LEVELS: LevelDefinition[] = [
  {
    id: 'bedroom',
    name: 'Bedroom DJ',
    intro: ['Match the BPM', 'Align the beats', 'Crossfade for a buttery smooth transition'],
    winTitle: 'IN THE MIX!',
    feat: 'to blend two tracks',
    load: loadBeatmatch,
  },
  {
    id: 'promoter',
    name: 'Promoter',
    intro: ['Hand out 20 flyers in\u00a01\u00a0minute', 'Swipe or tap to\u00a0hop\u00a0lanes', 'Avoid the cops', "3 strikes, you're\u00a0out!"],
    winTitle: 'WORD IS OUT!',
    feat: 'to hand out 20 flyers',
    load: loadPromoter,
  },
  {
    // Its first version had other rules, so the times from then don't count.
    id: 'visuals-2',
    name: 'Visuals',
    intro: [
      'Tap the blue\u00a0targets before they\u00a0go',
      'Catch the\u00a0beat for more\u00a0lasers',
      'Hit 16 in 30\u00a0seconds and\u00a0make\u00a0the crowd go\u00a0wild',
    ],
    segments: RULES.hits,
    winTitle: 'WHAT A SHOW!',
    feat: 'to make them go wild',
    encore: 5,
    load: loadVisuals,
  },
  {
    id: 'drop',
    name: 'Perfect the Drop',
    intro: [
      'Drag to stretch the\u00a0build-up',
      'Type a\u00a0vocal and pick\u00a0a\u00a0voice',
      'Tap when the line hits your\u00a0vocal to\u00a0drop the\u00a0beat',
    ],
    ratings: RATINGS,
    feat: 'your best drop',
    untimed: true,
    free: true,
    encore: 7.5,
    load: loadDrop,
  },
  {
    id: 'ibiza',
    name: 'Headline Ibiza',
    intro: ['You made it!', 'Tap anywhere to change the scene', 'Soak it in'],
    untimed: true,
    free: true,
    finale: true,
    winTitle: 'CONGRATS HEADLINER',
    encore: 0,
    load: loadIbiza,
  },
];
