# DJ World

An 8-bit browser game about going from bedroom DJ to headlining Ibiza.

**Play it: [djworld.xyz](https://djworld.xyz)** (phone or computer, nothing to install)

![The title screen and the five levels](docs/screenshots.png)

Build your own DJ, then play five levels:

1. **Bedroom DJ:** beatmatch two records
2. **Promoter:** hand out flyers and dodge the cops
3. **Visuals:** fire lasers on the beat
4. **Perfect the Drop:** stretch the build-up, type a vocal, and time it to drop the beat
5. **Headline Ibiza:** no goal, just soak it in

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/ryanirilli/dj-world.git
cd dj-world
npm install
npm run dev
```

Open the address it prints. It also prints one for a phone on the same Wi-Fi.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the game and reloads as you edit |
| `npm test` | Runs the tests |
| `npm run check` | Types, lint, formatting and tests, as on every push |
| `npm run format` | Formats the code |
| `npm run build` | Checks types and writes a static site to `dist/` |
| `npm run preview` | Serves that build locally |

`dist/` works on any static host. There is no server and there are no keys to set up.

## Tech stack

- **TypeScript** and **Vite**, with **Vitest** for the tests
- **Canvas 2D** for everything on screen. No game engine, no UI framework, and the art is drawn in code rather than loaded as images
- **Web Audio** for the decks, effects and mixing
- **[Kitten TTS 2 Nano](https://huggingface.co/KittenML/kitten-tts-2-nano)** on **ONNX Runtime Web** for the voices in level 4. It runs in the browser, so what you type stays on your device

## How it's built

The game is a small framework with levels plugged into it.

- **Scenes** are screens: title, career, DJ editor, play. `Game` runs one at a time and passes it updates, drawing and input.
- **Levels** hold only their own rules and picture. `PlayScene` wraps each one with loading, the intro, the goal meter, pausing, winning and losing.
- **View** is a low-resolution canvas scaled up by whole numbers, which keeps the pixels crisp on any screen.

```
src/
  core/     game loop, scenes, canvas, saving, the player's DJ
  scenes/   title, career, DJ editor, play screen
  levels/   one folder per level, with its numbers in rules.ts
  audio/    decks, tracks, voices
  art/      people, places and things, all drawn in code
    people/   one file per hairstyle, and folders for faces and accessories
  ui/       buttons, crossfader, waveforms, the palette
test/       rules, timing, saving, and a random player let loose on every screen
tools/      scripts that prepare songs and voices
```

To add a level, make a folder in `src/levels/`, implement `Level`, and list it in `src/levels/index.ts`.

More detail:

- [The levels](docs/levels.md): controls, rules and where to tune them
- [Extending the game](docs/extending.md): new levels, DJ parts and songs

## Credits

Made by [Ryan Irilli](https://www.linkedin.com/in/ryanirilli). The songs were made with [Suno](https://suno.com).

The voice model is by KittenML, under [Apache 2.0](src/assets/voices/LICENSE); its style file is cut down to eight voices.
Pronunciation comes from [phonemizer.js](https://github.com/xenova/phonemizer.js), which includes eSpeak NG (GPL 3).
The fonts are Press Start 2P and Silkscreen, under the Open Font License.
