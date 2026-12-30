# Extending the game

## Adding a level

1. Make a folder in `src/levels/` with a class that implements `Level` (see `src/levels/Level.ts`).
2. Give its entry in `src/levels/index.ts` a `load` function. It is then playable from the career screen.
   An `intro` there gives it a pop-up that says what to do.

The play screen handles loading, the intro, the goal meter, pausing, winning, losing (set `lost`) and saving best ratings, so a
level holds only its own rules and picture. Set `free` for a level with nothing to fill up: the meter goes away. Give
a level a `rating` for how good the win was, with `why` to say what earned it (`src/levels/ratings.ts`). Give it a `feat` for the recap in the finale, and a
turn there: `recap` in `src/levels/ibiza/rules.ts` has room for four levels. Shared parts to build from:

| For | Look in |
|---|---|
| Boxes, discs, dither, text, sprites, the palette | `ui/pixels.ts` |
| Menus, text entry, web links, crossfader, waveforms, the deck controller | `ui/` |
| A deck with tempo and nudging, accurate to the sample | `audio/Deck.ts` |
| Sound effects, as `game.audio.fx` | `audio/SoundEffects.ts` |
| Any line of text in one of eight voices, calm or hyped | `audio/Singer.ts`, `audio/energy.ts` |
| The hero, the crowd, passers-by, close-ups | `art/people/index.ts` |
| Skies, sea and palms | `art/sky.ts` |
| Stages, lasers, and pictures for a video wall | `art/stage.ts`, `art/lasers.ts`, `art/screens.ts` |
| The DJ booth, small and up close | `art/props.ts`, `art/booth.ts` |
| Bottles, plants, lamps, posters | `art/things.ts` |
| The DJ's name, in lights or small print | `art/lettering.ts` |
| Easing, beats and repeatable randomness | `core/math.ts` |

The game draws to a small canvas that is scaled up by a whole number, so everything lands on a real
pixel grid. Measure in game pixels, and use `view.css(n)` when a touch target needs a size in screen pixels.

Shapes are written as points and sprites as pictures, so both can be read and edited in place:

```ts
fill(g, pts`0,-8 6,4 -6,4`, '#ffd63d');

const HEART = pixels`
  .RR.RR.
  RRRRRRR
  .RRRRR.
  ..RRR..
  ...R...
`;
```

## The player's DJ

MY DJ on the title screen, or the first PLAY, opens the editor in `src/scenes/DJScene.ts`. Face, skin, hair, eyes, mouth, beard,
clothes, build, their colours and the accessories are all picked by themselves. There are also six ready-made DJs, dice that make a
random one, and a name of up to 12 letters. Every level draws the DJ from `dj` in `src/core/dj.ts`, and `Save.ts` keeps it in the browser. The name shows on a
poster in level 1 (or a sticker on the desk where people hide the poster), and on the video walls of levels 3 and 5.

### Adding a part

Everything there is to pick is listed in `PARTS` and `WEARS` in `src/core/dj.ts`, and the editor shows whatever is there. Add a
name to the list, and the type check points at each drawing that is missing:

| New | Drawn in |
|---|---|
| Hairstyle | a file of its own in `art/people/hair/`, listed in its `index.ts` |
| Face, eyes, mouth or beard | `chins.ts`, `eyes.ts`, `mouths.ts` or `beards.ts` in `art/people/face/` |
| Jacket | `CLOTH` in `art/people/cloth.ts` |
| Hat, glasses or other accessory | `art/people/wears/`, with its button in `ICONS` |
| Colour | `art/palette.ts` |

Things that are neither a hat nor glasses also have to be put on the DJ, in `hero/head.ts` (small) and `hero/front.ts` (close up).

A part keeps its sprite and its close-ups side by side. `hair/bob.ts` is a good one to copy. The ready-made DJs are `CREW` in
`core/dj.ts`.

## Adding a song

Songs need a steady, exact tempo to be beatmatched. `tools/prepare-track.py` finds the beats in a
song, evens out drift, and cuts a seamless loop. Its `--help` has examples. Then add the loop to
`src/audio/tracks.ts`. The original songs are not in this repository; put your own in `music/`, which git ignores.

The current songs were made with:

```sh
tools/prepare-track.py "music/Disco Loop.m4a" --guess 125 --start 32 --beats 128 --bpm 120 --match 130 --out src/assets/disco-loop.mp3
tools/prepare-track.py "music/Neon Spin Cycle.m4a" --guess 132 --start 288 --beats 128 --bpm 130 --out src/assets/neon-spin-cycle.mp3
tools/prepare-track.py "music/Love Hurts.m4a" --guess 132 --start 3 --beats 424 --bpm 132 --match 132 --degree 9 --out src/assets/love-hurts.mp3
```

## Link preview

What messaging apps show for a shared link is in the `og:` lines of `index.html`, with the picture in
`public/share-2.png` (1200 by 630). They need full addresses, so change those if the game moves. Apps remember a
preview, so give a new picture a new file name.
