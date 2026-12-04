"""Build the soundtrack: voice (timings.json) + SFX (timeline exported from anim.html) + ducked music.
Writes render/mix_raw.wav, render/sfx-timeline.txt. Loudness normalisation is done afterwards with ffmpeg loudnorm."""
import json, subprocess, pathlib, numpy as np, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
FFMPEG = "ffmpeg"
SR = 48000

def load(path):
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def rms_db(x):
    x = x[np.abs(x).max(axis=1) > 1e-3] if len(x) else x   # active part only
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)

def add(buf, x, t, gain=1.0):
    i = int(round(t * SR)); j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[:j - i] * gain

timings = json.loads((ROOT / "audio/voice/timings.json").read_text(encoding="utf-8-sig"))
sfx, total = json.loads((ROOT / "render/sfx.json").read_text(encoding="utf-8-sig"))
N = int(round(total * SR))
voice = np.zeros((N, 2), np.float32); fx = np.zeros((N, 2), np.float32)

vlev = []
for sc in timings["scenes"]:
    v = load(ROOT / sc["file"]); vlev.append(rms_db(v)); add(voice, v, sc["start"])
V = float(np.mean(vlev))
print(f"voice rms {V:.1f} dB")

cache = {}
lines = []
for t, name, db in sorted(sfx):
    if name not in cache:
        x = load(ROOT / "audio/sfx" / f"{name}.wav")
        cache[name] = x * 10 ** ((V - 7 - rms_db(x)) / 20)       # each SFX ~7 dB under the voice
    add(fx, cache[name], t, 10 ** ((db + 6) / 20))
    lines.append(f"{t:7.2f}  {name:14s} {db:+.0f} dB")

# music with voice-driven ducking (-8 dB normally, -18 dB under voice)
m = load(ROOT / "audio/music/energetic-sport-instrumental.mp3")[:N]
if len(m) < N: m = np.pad(m, ((0, N - len(m)), (0, 0)))
m *= 10 ** ((V - rms_db(m)) / 20)
tt = np.arange(N) / SR
duck = np.zeros(N, np.float32)
for sc in timings["scenes"]:
    for s in sc["subtitles"]:
        a, b = s["start"] - 0.25, s["end"] + 0.35
        duck = np.maximum(duck, np.clip(np.minimum((tt - a) / 0.25, (b + 0.5 - tt) / 0.5), 0, 1))
gdb = -8 - 10 * duck
env = 10 ** (gdb / 20)
env *= np.clip(tt / 0.6, 0, 1) * np.clip((total - tt) / 1.2, 0, 1)   # fade in / out (loop-friendly)
m *= env[:, None]

mix = voice + fx + m
peak = np.abs(mix).max(); print("peak", peak)
if peak > 0.97: mix *= 0.97 / peak
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()
import wave
with wave.open(str(ROOT / "render/mix_raw.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
(ROOT / "render/sfx-timeline.txt").write_text(
    "HADO tutorial — расстановка звуков (время в секундах, имя файла из audio/sfx, уровень относительно базового)\n"
    "Голос: audio/voice/sceneN.mp3 по timings.json; музыка: energetic-sport-instrumental.mp3, -8 dB, под голосом -18 dB\n\n"
    + "\n".join(lines) + "\n", encoding="utf-8")
print("events", len(lines))
