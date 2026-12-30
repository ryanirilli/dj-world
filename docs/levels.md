# The levels

How each one plays, its controls, and where its numbers live.

The first four are rated, from worst to best: chopped, kinda alright, mid, low key fire and dope af. Chopped is for not making
it, so it is never kept. The best rating shows in the career and at the end of Ibiza. What each one takes is `bars` in the
rules of a level (`reach` in the fourth), and the words are in `src/levels/ratings.ts`.

## 1. Bedroom: beatmatching

Neon Spin Cycle starts on deck A at 130 BPM and Disco Loop on deck B at 120. Bring both decks to the
same BPM, slide the waveforms until the beats line up, and hold it for ten seconds with both records
audible. Either deck can be changed. Losing sync restarts the ten seconds. The rating is for how fast it is done.

A short intro says what to do before the music starts. After that the level explains itself: color shows which deck is in hand, gold means matched, and
the crowd and the meter show how it is going.

| | Touch or mouse | Keyboard |
|---|---|---|
| Choose deck A / B | The A/B switch, or touch a waveform | Up / Down |
| Choose BPM / Align | The BPM/Align switch | Space |
| − / + BPM, or slide left / right | The two big buttons (hold to repeat) | Left / Right |
| Crossfader | Drag | , and . |
| Pause, mute | Buttons at the top | Esc or P, M |

All of these numbers are in `src/levels/beatmatch/rules.ts`.

## 2. Promoter

Hand out 20 flyers in a minute. People walk past on three lanes, and anyone who passes close by gets
a flyer. That includes the cops: three of those and it's over. Crossing a lane without stopping is
safe. The rating is for how fast the flyers go, and every strike takes it down a step.

| | Touch | Mouse or keyboard |
|---|---|---|
| Move a lane | Swipe up or down, or the arrow buttons | Up / Down |
| Go to a lane | Touch it | Click it |

Its numbers are in `src/levels/promoter/rules.ts`.

## 3. Visuals

Blue targets show up all over the stage. Tap one before it goes to fire a laser and hype the crowd: 16 hits in 30 seconds win, and
one that gets away takes a hit with it. A ring runs out from the middle of each target and meets its rim on the beat, and a tap
right then fires an extra laser. A tap on nothing gets a red X and costs nothing. As the crowd gets going, each hit sets
off more lasers, targets go sooner, and
some come in quick pairs. The great eye looks at the last tap. The rating is for how much of the show was on the beat.

| | Touch or mouse | Keyboard |
|---|---|---|
| Hit a target | Tap it | Space or Enter, on the beat |

How many hits it takes, how far off the beat still counts and how fast targets come are in `src/levels/visuals/rules.ts`.

## 4. Perfect the drop

Put a drop together on a timeline: a crescendo of 4 to 32 beats, a vocal of up to 8 beats, and the
song's beat coming back. Type any line for the vocal and pick one of eight voices to say it, chill, pumped or hyped. Playing
it starts the crescendo, and a marker swings back and forth over a line, faster and faster. As the crescendo peaks, the
vocal shows up in the middle of the line. Tap while the marker is on it, and the vocal plays and the beat drops. Any other tap,
or none, and it falls flat: try again as often as you like. Every
tap is rated by how close it was to the middle.

| | Touch or mouse | Keyboard |
|---|---|---|
| Stretch the crescendo | Drag its handle | Left / Right |
| Type the vocal | Touch the words | T |
| Pick a voice | Touch a face | 1 to 8 |
| Chill, pumped or hyped | Touch the mood | E |
| Hear the vocal again | Touch it on the timeline | |
| Play | The play button | Space |
| Set off the vocal | Anywhere | Space or Enter |
| Stop | The red button | |

The voices are made on the player's device by [Kitten TTS 2 Nano](https://huggingface.co/KittenML/kitten-tts-2-nano)
(Apache 2.0), so nothing typed is sent anywhere. The model and what runs it are about 35 MB, which
load in the background when the level opens. "Let the beat drop" comes recorded in every voice
(`src/assets/voices/let-the-beat-drop/`), so the level can be played before they load, or if they can't. `src/audio/Singer.ts` is the way in, and
`tools/prepare-voices.py` packs the voices. The model only talks calmly, so `src/audio/energy.ts` turns that into the three moods.

The words land on the beat. `src/audio/rhythm.ts` finds where each syllable is heard, gives it a place on a
grid of sixteenth notes with the strong ones on beats, and says how to stretch or squeeze the voice to fit.
How fast each mood talks is `pace` in `energy.ts`. If the ready-made recordings change, `syllables.json` beside
them has to be measured again.

In `src/levels/drop/`, `Studio.ts` makes the vocal, `mix.ts` and `Playback.ts` put the sound together and play it, and
`panel.ts`, `swing.ts`, `wall.ts` and `festival.ts` draw the console, the video wall and the crowd. The numbers are in `rules.ts`.

## 5. Ibiza

Ibiza. There is no goal and no way to lose. The whole of Love Hurts plays, the lights follow its
breakdowns and drops, and a tap cuts to another of six scenes at random. In a drop the scene
changes on every beat. The show starts at sunset and is dark a minute later. The scenes: the wide shot, a girl on her
friend's shoulders, tears of joy, hands in the air from behind, the DJ between two fire cannons, and
confetti over the crowd.

On the way up to the first drop the career comes by, a card for each level with its best result, and the drop lands on
"Headliner". Halfway through that drop the set is complete: a card sums it all up and offers to share it, as a
poster made in `src/scenes/share.ts`, or to dance on. The beats for all of this are `recap` in `src/levels/ibiza/rules.ts`.

| | Touch or mouse | Keyboard |
|---|---|---|
| Change the scene | Anywhere | Space, Enter or an arrow |

Each scene is a file in `src/levels/ibiza/scenes/`: list a new one in `SCENES` there and it joins the shuffle. The
camera drifts sideways: call `s.depth()` before drawing each layer, and draw `MARGIN` past both edges. How hard
each part of the song hits is in `src/levels/ibiza/rules.ts`.
