#!/usr/bin/env python3
"""Turn a song into a loop the game can beatmatch.

Finds every beat in the song, evens out any tempo drift, sets an exact BPM, and cuts a seamless
loop that starts on a downbeat. Needs numpy, and ffmpeg built with rubberband.

  Look at a song's tempo:
    tools/prepare-track.py "music/Disco Loop.m4a" --guess 125

  Cut a loop of 128 beats, starting at beat 32, that plays at 120 BPM:
    tools/prepare-track.py "music/Disco Loop.m4a" --guess 125 --start 32 --beats 128 \
        --bpm 120 --match 130 --out src/assets/disco-loop.mp3

--match is the BPM the track will be sped up or slowed down to in the game. Decks change pitch with
tempo, like vinyl, so the loop is tuned to land on the song's original key at that BPM.

The MP3 opens with a click MARKER_LEAD seconds before the loop. MP3 decoders add a different silence
at the front in each browser; src/audio/Track.ts finds the click to know exactly where the loop is.
"""
import argparse
import subprocess

import numpy as np

RATE = 44100
SCAN_RATE, HOP, WINDOW = 24000, 120, 1024
FPS = SCAN_RATE / HOP
MARKER_LEAD = 0.15
FADE = 0.012


def decode(path, rate, channels):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", str(channels), "-ar", str(rate), "-f", "f32le", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels)


def onsets(x):
    """How strongly something new starts, 200 times a second, in eight frequency bands."""
    padded = np.concatenate([np.zeros(WINDOW // 2), x, np.zeros(WINDOW)])
    frames = np.lib.stride_tricks.sliding_window_view(padded, WINDOW)[::HOP][: 1 + len(x) // HOP]
    spectrum = np.abs(np.fft.rfft(frames * np.hanning(WINDOW), axis=1))
    f = np.fft.rfftfreq(WINDOW, 1 / SCAN_RATE)
    edges = [30, 110, 200, 400, 800, 1600, 3200, 6400, 11900]
    bands = np.stack([np.log1p(20 * spectrum[:, (f >= a) & (f < b)].mean(1)) for a, b in zip(edges, edges[1:])], 1)
    rise = np.zeros_like(bands)
    rise[1:-1] = np.maximum(0, bands[2:] - bands[:-2])
    box = np.ones(int(FPS * 4)) / int(FPS * 4)
    for band in rise.T:
        band /= np.sqrt(np.convolve(band**2, box, "same")) + 0.02
    return rise


def find_beats(x, guess):
    """Beat times in seconds: the steadiest path through the strongest onsets."""
    strength = onsets(x) @ np.array([2.5, 1, 0.5, 0.6, 0.8, 0.8, 1, 1])
    blur = np.exp(-0.5 * (np.arange(-6, 7) / 2) ** 2)
    strength = np.convolve(strength, blur / blur.sum(), "same")
    strength /= strength.std()
    period = 60 * FPS / guess
    lags = np.arange(int(period * 0.85), int(period * 1.17) + 1)
    penalty = -400 * np.log(lags / period) ** 2
    score, back = strength.copy(), -np.ones(len(strength), int)
    for t in range(lags[-1], len(strength)):
        options = score[t - lags] + penalty
        best = options.argmax()
        score[t] += options[best]
        back[t] = t - lags[best]
    t = len(score) - 200 + score[-200:].argmax()
    beats = []
    while t >= 0:
        beats.append(t)
        t = back[t]
    return np.array(beats[::-1]) / FPS


def attack_offset(mono, beat_len, beats):
    """Seconds from the grid to where the average kick starts."""
    pad = int(0.05 * RATE)
    k = np.hanning(int(RATE / 160))
    low = np.convolve(mono, k / k.sum(), "same")
    size = int(0.12 * RATE)
    hits = [np.abs(np.diff(low[int(b * beat_len * RATE) - pad:][: size + 1])) for b in range(1, beats - 1)]
    env = np.mean(hits, 0)
    env = np.convolve(env, np.ones(200) / 200, "same")
    floor = env[: pad // 2].mean()
    return (np.argmax(env > floor + 0.5 * (env.max() - floor)) - pad) / RATE


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("song")
    p.add_argument("--guess", type=float, required=True, help="rough BPM of the song")
    p.add_argument("--start", type=int, help="beat to start the loop on")
    p.add_argument("--beats", type=int, default=128)
    p.add_argument("--bpm", type=float, help="BPM of the finished loop")
    p.add_argument("--match", type=float, help="BPM where the loop should be in its original key")
    p.add_argument("--degree", type=int, default=5, help="how bendy the tempo curve is; more for a whole song")
    p.add_argument("--out")
    a = p.parse_args()

    beats = find_beats(decode(a.song, SCAN_RATE, 1)[:, 0].astype(float), a.guess)
    gaps = 60 / np.diff(beats)
    print(f"{len(beats)} beats, first at {beats[0]:.3f}s, average {60 * (len(beats) - 1) / (beats[-1] - beats[0]):.2f} BPM")
    for i in range(0, len(gaps) - 31, 32):
        print(f"  beat {i:4d}  {beats[i]:6.1f}s  {60 * 32 / (beats[i + 32] - beats[i]):6.2f} BPM")
    if a.out is None:
        return

    # A smooth curve through the beats follows the drift without the measuring noise.
    pad = 8
    n = np.arange(-pad, a.beats + pad + 1)
    # Beats before the start or after the end of the song are guessed from the ones next to them.
    known = np.arange(len(beats))
    early, late = (beats[16] - beats[0]) / 16, (beats[-1] - beats[-17]) / 16
    want = n + a.start
    times = np.interp(want, known, beats) + np.minimum(0, want) * early + np.maximum(0, want - known[-1]) * late
    curve = np.polynomial.Polynomial.fit(n, times, a.degree)
    off = (curve(n) - times) * 1000
    natural = 60 * a.beats / (curve(a.beats) - curve(0))
    print(f"loop is {natural:.2f} BPM in the song; beats sit within {np.abs(off).max():.1f} ms of the curve (rms {off.std():.1f})")

    fine = decode(a.song, RATE * 4, 2)
    out_t = np.arange(-pad * 60 / natural, (a.beats + pad) * 60 / natural, 1 / RATE)
    at = curve(out_t * natural / 60) * RATE * 4
    even = np.stack([np.interp(at, np.arange(len(fine)), fine[:, c]) for c in (0, 1)], 1).astype(np.float32)
    pitch = a.bpm / (a.match or a.bpm)
    stretched = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
         "-af", f"rubberband=tempo={a.bpm / natural}:pitch={pitch}:pitchq=quality:channels=together", "-f", "f32le", "-"],
        input=even.tobytes(), check=True, capture_output=True,
    ).stdout
    y = np.frombuffer(stretched, np.float32).reshape(-1, 2)

    beat = 60 / a.bpm
    offset = attack_offset(y.mean(1), beat, a.beats + pad)
    print(f"kick starts {offset * 1000:.1f} ms from the grid; moved onto it")
    first = round((pad * beat + offset) * RATE)
    length = round(a.beats * beat * RATE)
    loop = y[first : first + length].copy()
    fade = int(FADE * RATE)
    k = np.linspace(0, 1, fade)[:, None]
    loop[-fade:] = loop[-fade:] * (1 - k) + y[first - fade : first] * k
    loop *= min(0.16 / np.sqrt((loop**2).mean()), 0.92 / np.abs(loop).max())
    lead = round(MARKER_LEAD * RATE)
    file = np.concatenate([np.zeros((2 * lead, 2)), loop, loop[:lead]]).astype(np.float32)
    file[2 * lead - fade : 2 * lead] = loop[-fade:] * k
    file[lead] = 0.9
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
         "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "160k", a.out],
        input=file.tobytes(), check=True,
    )
    print(f"wrote {a.out}: {a.beats} beats at {a.bpm:g} BPM")


if __name__ == "__main__":
    main()
