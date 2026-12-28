#!/usr/bin/env python3
"""Pack the voices of the Kitten TTS 2 Nano model into one small file for the game.

The model comes with a file of styles, 510 for each voice: one for every length of text. Lines in the
game are short, so this keeps the first 128, in the order of VOICES in src/audio/Singer.ts.

From https://huggingface.co/KittenML/kitten-tts-2-nano (Apache 2.0), kitten_tts_2_nano_en.onnx goes to
src/assets/voices/kitten-nano.onnx as it is, and voices_en.npz goes through here:

  tools/prepare-voices.py voices_en.npz src/assets/voices/styles.bin
"""
import sys

import numpy as np

ORDER = ["max", "martha", "otis", "edith", "danny", "serena", "vincent", "eleanor"]
LENGTHS = 128

voices = np.load(sys.argv[1])
packed = np.stack([voices[v][:LENGTHS] for v in ORDER]).astype("<f4")
assert packed.shape == (len(ORDER), LENGTHS, 256), packed.shape
packed.tofile(sys.argv[2])
print(f"{packed.nbytes / 1e6:.1f} MB")
