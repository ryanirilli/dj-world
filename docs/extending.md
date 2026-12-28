# Extending the game

## Adding a level

1. Make a folder in `src/levels/` with a class that implements `Level` (see `src/levels/Level.ts`).
2. Give its entry in `src/levels/index.ts` a `load` function. It is then playable from the career screen.
   An `intro` there gives it a pop-up that says what to do.

The play screen handles loading, the intro, the goal meter, pausing, winning, losing (set `lost`) and saving best times, so a
level holds only its own rules and picture. Set `free` for a level with no goal: the meter goes away. Shared parts to build from:

- `audio/MediaChannel.ts`: keeps sound on when an iPhone's ringer switch is on silent
- `audio/energy.ts`: performs a spoken line with more or less excitement. The moods are at the top
- `audio/Singer.ts`, `audio/vocal.ts`: says any line in one of eight voices, trimmed and evened out
- `ui/TextEntry.ts`: a text field that works with a phone's keyboard
- `audio/Deck.ts`: a deck with tempo and nudging, accurate to the sample
- `ui/DeckControl.ts`: the controller with its deck and mode switches
- `ui/Crossfader.ts`, `ui/waveform.ts`, `ui/Menu.ts`
- `ui/LinkArea.ts`: an invisible web link over part of the picture, as on the title screen's credit
- `ui/pixels.ts`: the palette and the drawing calls (boxes, discs, dither, text, sprites)
- `levels/ibiza/figures.ts`: people big enough for a close-up
- `art/people.ts`, `art/props.ts`: the hero, dancers with moods, people walking, the DJ booth, confetti
- `art/portraits.ts`: the big figures and faces in Ibiza. `art/raster.ts`: the hard-edged curves they are drawn with
- `art/sky.ts`: skies from sunset to night, sea, palms, the rock. `art/stage.ts`, `art/screens.ts`: stages, and what their screens show
- `art/lettering.ts`: the DJ's name in lights and in small print. `art/booth.ts`: the DJ booth up close
- `art/things.ts`, `art/gear.ts`: bottles, the poster, lamps, desks, buttons

The game draws to a small canvas that is scaled up by a whole number, so everything lands on a real
pixel grid. Measure in game pixels, use the colours in `ui/pixels.ts`, and use `view.css(n)` when a
touch target needs a size in screen pixels.

## The player's DJ

MY DJ on the title screen, or the first PLAY, opens the editor in `src/scenes/DJScene.ts`. Face, skin, hair, eyes, mouth, beard,
clothes, build, their colours and the accessories are all picked by themselves. There are also six ready-made DJs, dice that make a
random one, and a name of up to 12 letters. Every level draws the DJ from `dj` in `src/core/dj.ts`, and `Save.ts` keeps it in the browser. The name shows on a
poster in level 1 (or a sticker on the desk where people hide the poster), and on the video walls of levels 3 and 5.

Everything there is to pick is listed in `PARTS` and `WEARS` in `src/core/dj.ts`, and the editor shows whatever is there. A new part has to be drawn twice:

- Up close: `art/face.ts` (chins, eyes, mouths, beards), `art/hair.ts`, and `art/closeup.ts` (clothes and accessories, also for their buttons)
- As a small sprite: `art/mini.ts` for the head, `art/people.ts` for the body

In the editor every option shows only its own part on a blank figure, and the big picture shows everything together.
Colours for both are in `art/wardrobe.ts`. The ready-made DJs are `CREW` in `core/dj.ts`.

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
