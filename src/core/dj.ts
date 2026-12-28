/** Who the player is: a DJ put together from parts, what they wear, and the name on the posters. */

/** Everything there is to choose, part by part. art/palette.ts has the colours and art/people the drawings. */
export const PARTS = {
  face: ['oval', 'round', 'heart', 'diamond', 'square', 'long', 'chiseled', 'full'],
  skin: ['porcelain', 'pale', 'peach', 'tan', 'bronze', 'brown', 'deep', 'alien', 'sky'],
  hair: ['bald', 'buzz', 'quiff', 'spikes', 'mohawk', 'curls', 'afro', 'bun', 'buns', 'bob', 'long', 'braids', 'dreads', 'mullet'],
  dye: ['black', 'brown', 'ginger', 'blond', 'silver', 'red', 'pink', 'violet', 'blue', 'green'],
  eyes: ['open', 'lashes', 'sleepy', 'fierce', 'happy', 'wink', 'stoned', 'stars', 'hearts', 'crosses'],
  iris: ['brown', 'hazel', 'green', 'blue', 'grey', 'violet', 'red', 'gold'],
  mouth: ['grin', 'smile', 'smirk', 'teeth', 'pout', 'flat', 'tongue', 'fangs', 'gap', 'whistle'],
  lips: ['bare', 'rose', 'red', 'plum', 'black', 'blue', 'green', 'gold'],
  beard: ['none', 'stubble', 'tache', 'handlebar', 'goatee', 'strap', 'full', 'long'],
  cloth: ['studs', 'leopard', 'quilt', 'plaid', 'zips', 'flames', 'track'],
  build: ['slim', 'curvy', 'big'],
  colour: ['ink', 'red', 'orange', 'mustard', 'teal', 'indigo', 'pink', 'cream'],
  tint: ['ink', 'red', 'orange', 'gold', 'mint', 'blue', 'pink', 'cream'],
} as const;
export type Part = keyof typeof PARTS;
export type Choice<P extends Part> = (typeof PARTS)[P][number];
export type Parts = { [P in Part]: Choice<P> };
const PART_NAMES = Object.keys(PARTS) as Part[];

/** Things that go in the same place, so only one of them can be worn. */
export const HEADWEAR = ['hat', 'cap', 'horns', 'crown'] as const;
export const EYEWEAR = ['shades', 'hearts', 'visor'] as const;
export const WEARS = ['phones', ...HEADWEAR, ...EYEWEAR, 'cig', 'grill', 'hoops', 'ring', 'tattoo', 'chain'] as const;
export type Wear = (typeof WEARS)[number];

export interface DJ extends Parts {
  wears: readonly Wear[];
  /** In capitals, or empty as long as the player has not picked one. */
  name: string;
}

/** Ready-made DJs, to play as they are or to start from. */
export const CREW: readonly Omit<DJ, 'name'>[] = [
  {
    face: 'square',
    skin: 'pale',
    hair: 'mohawk',
    dye: 'red',
    eyes: 'fierce',
    iris: 'green',
    mouth: 'grin',
    lips: 'bare',
    beard: 'none',
    cloth: 'studs',
    build: 'slim',
    colour: 'ink',
    tint: 'red',
    wears: ['phones', 'ring'],
  },
  {
    face: 'oval',
    skin: 'deep',
    hair: 'afro',
    dye: 'black',
    eyes: 'lashes',
    iris: 'brown',
    mouth: 'smile',
    lips: 'red',
    beard: 'none',
    cloth: 'leopard',
    build: 'slim',
    colour: 'mustard',
    tint: 'pink',
    wears: ['hoops'],
  },
  {
    face: 'chiseled',
    skin: 'tan',
    hair: 'bald',
    dye: 'black',
    eyes: 'sleepy',
    iris: 'grey',
    mouth: 'smirk',
    lips: 'bare',
    beard: 'stubble',
    cloth: 'quilt',
    build: 'slim',
    colour: 'orange',
    tint: 'ink',
    wears: ['tattoo', 'chain'],
  },
  {
    face: 'long',
    skin: 'peach',
    hair: 'bun',
    dye: 'ginger',
    eyes: 'open',
    iris: 'blue',
    mouth: 'grin',
    lips: 'bare',
    beard: 'long',
    cloth: 'plaid',
    build: 'slim',
    colour: 'red',
    tint: 'orange',
    wears: [],
  },
  {
    face: 'heart',
    skin: 'tan',
    hair: 'long',
    dye: 'pink',
    eyes: 'wink',
    iris: 'violet',
    mouth: 'tongue',
    lips: 'rose',
    beard: 'none',
    cloth: 'zips',
    build: 'curvy',
    colour: 'ink',
    tint: 'pink',
    wears: ['ring'],
  },
  {
    face: 'full',
    skin: 'brown',
    hair: 'curls',
    dye: 'blond',
    eyes: 'happy',
    iris: 'brown',
    mouth: 'gap',
    lips: 'bare',
    beard: 'goatee',
    cloth: 'flames',
    build: 'big',
    colour: 'indigo',
    tint: 'gold',
    wears: ['chain'],
  },
];
/** What the first version of the game drew on its six characters by itself, and is an accessory now. */
const ALWAYS: readonly (readonly Wear[])[] = [['ring'], ['hoops'], ['tattoo'], [], [], []];

export const NAME_LENGTH = 12;
const START: DJ = { ...CREW[0]!, name: '' };

/** The DJ in the game right now. Everything that draws the hero looks here. */
export let dj: DJ = START;

export function setDJ(next: DJ): void {
  dj = next;
}

/** Makes what was typed fit the pixel letters: capitals, digits and a few signs. */
export function cleanName(typed: string): string {
  return typed
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .toUpperCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^A-Z0-9 .!?'&+$-]/g, '')
    .replace(/ +/g, ' ')
    .trim()
    .slice(0, NAME_LENGTH)
    .trim();
}

/** Turns whatever was saved into a DJ that can be drawn. A DJ from before there were parts keeps their looks. */
export function readDJ(raw: unknown): DJ {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const old = Number.isInteger(o.who) ? CREW[o.who as number] : undefined;
  const base = old ?? CREW[0]!;
  const parts = Object.fromEntries(PART_NAMES.map((p) => [p, (PARTS[p] as readonly unknown[]).includes(o[p]) ? o[p] : base[p]])) as Parts;
  const saved = Array.isArray(o.wears) ? (o.wears as unknown[]) : base.wears;
  const had = old && o.face === undefined ? ALWAYS[o.who as number]! : [];
  const wears = WEARS.filter((w) => saved.includes(w) || had.includes(w)).reduce<DJ>((d, w) => toggle(d, w), { ...parts, wears: [], name: '' }).wears;
  return { ...parts, wears, name: typeof o.name === 'string' ? cleanName(o.name) : '' };
}

/** Puts something on or takes it off. A new hat takes the place of the old one. */
export function toggle(d: DJ, w: Wear): DJ {
  const same: readonly Wear[] = [HEADWEAR, EYEWEAR].find((all: readonly Wear[]) => all.includes(w)) ?? [];
  const on = !d.wears.includes(w);
  return { ...d, wears: WEARS.filter((x) => (x === w ? on : d.wears.includes(x) && !(on && same.includes(x)))) };
}

/** Somebody new under the same name. `random` gives numbers from 0 up to 1. */
export function shuffle(d: DJ, random: () => number = Math.random): DJ {
  const pick = <T>(all: readonly T[]): T => all[Math.floor(random() * all.length)]!;
  const parts = Object.fromEntries(PART_NAMES.map((p) => [p, pick<string>(PARTS[p])])) as Parts;
  // Half of all DJs have no beard, and most paint their lips only now and then.
  if (random() < 0.5) parts.beard = 'none';
  if (random() < 0.6) parts.lips = 'bare';
  let next: DJ = { ...parts, wears: [], name: d.name };
  for (let i = 1 + Math.floor(random() * 3); i > 0; i--) {
    const w = pick(WEARS);
    if (!next.wears.includes(w)) next = toggle(next, w);
  }
  return next;
}

/** Names a look, for pictures that are kept. */
export const lookKey = (d: DJ): string => `${PART_NAMES.map((p) => d[p]).join()}:${d.wears.join('+')}`;
