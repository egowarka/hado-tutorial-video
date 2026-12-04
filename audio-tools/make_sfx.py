"""Синтез звуковых эффектов для ролика HADO (свои звуки, без лицензий).
Запуск: python make_sfx.py  -> создаёт *.wav (44.1 кГц, стерео, пик -3 дБ) рядом со скриптом.
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).parent
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def norm(x, peak_db=-3.0):
    m = np.max(np.abs(x)) or 1.0
    return x / m * (10 ** (peak_db / 20))


def fade(x, a=0.005, r=0.02):
    n = len(x)
    ai, ri = int(SR * a), int(SR * r)
    env = np.ones(n)
    if ai:
        env[:ai] = np.linspace(0, 1, ai)
    if ri:
        env[-ri:] = np.linspace(1, 0, ri)
    return x * env


def sweep(f0, f1, dur, expo=True):
    t = t_(dur)
    if expo:
        f = f0 * (f1 / f0) ** (t / dur)
    else:
        f = f0 + (f1 - f0) * t / dur
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def svf_bandpass(x, centre, q=2.0):
    """Фильтр с плавающей центральной частотой (centre — массив той же длины)."""
    low = band = 0.0
    out = np.zeros_like(x)
    for i, s in enumerate(x):
        f = 2 * np.sin(np.pi * min(centre[i], SR / 6) / SR)
        low += f * band
        high = s - low - band / q
        band += f * high
        out[i] = band
    return out


def whoosh(dur=0.55, f0=300, f1=4500, peak=0.45):
    n = int(SR * dur)
    noise = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    centre = f0 * (f1 / f0) ** t
    y = svf_bandpass(noise, centre, q=1.4)
    env = np.sin(np.pi * np.clip(t / (1.0), 0, 1)) ** 1.5
    env = np.where(t < peak, (t / peak) ** 1.4, ((1 - t) / (1 - peak)) ** 1.8)
    return fade(y * env, 0.01, 0.05)


def ball_launch():
    y = whoosh(0.35, 600, 6000, 0.3) * 0.55
    z = sweep(1900, 260, 0.35) * np.exp(-t_(0.35) * 9)
    pad = np.zeros(len(y))
    pad[: len(z)] += z * 0.7
    return fade(y + pad, 0.002, 0.04)


def hit():
    t = t_(0.7)
    body = np.sin(2 * np.pi * np.cumsum(45 + 130 * np.exp(-t * 18)) / SR) * np.exp(-t * 6)
    click = rng.standard_normal(len(t)) * np.exp(-t * 60) * 0.5
    zap = sweep(2600, 500, 0.7) * np.exp(-t * 22) * 0.4
    return fade(body + click + zap, 0.001, 0.05)


def petal_break():
    t = t_(0.9)
    y = rng.standard_normal(len(t)) * np.exp(-t * 28) * 0.3
    for _ in range(26):
        f = rng.uniform(2200, 7200)
        st = rng.uniform(0, 0.28)
        d = rng.uniform(0.05, 0.22)
        idx = (t >= st)
        tt = np.where(idx, t - st, 0)
        y += np.sin(2 * np.pi * f * tt) * np.exp(-tt * (5 / d)) * idx * rng.uniform(0.05, 0.22)
    y += np.sin(2 * np.pi * np.cumsum(240 * np.exp(-t * 8)) / SR) * np.exp(-t * 10) * 0.5
    return fade(y, 0.001, 0.08)


def plus_one():
    t = t_(1.1)
    y = np.zeros(len(t))
    for st, f, a in [(0.0, 880.0, 1.0), (0.11, 1318.5, 0.9), (0.22, 1760.0, 0.7)]:
        tt = np.clip(t - st, 0, None)
        y += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 4.5) * (t >= st) * a
    return fade(y, 0.002, 0.15)


def shield_charge(dur=1.6):
    t = t_(dur)
    f = 180 * (900 / 180) ** (t / dur) ** 1.4
    y = np.sin(2 * np.pi * np.cumsum(f) / SR)
    y += 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    y *= 0.6 + 0.4 * np.sin(2 * np.pi * (6 + 10 * t / dur) * t)
    y *= (t / dur) ** 0.6
    return fade(y, 0.02, 0.03)


def shield_up():
    t = t_(1.3)
    body = sweep(280, 1500, 0.35) * np.exp(-t[: int(SR * 0.35)] * 3)
    y = np.zeros(len(t))
    y[: len(body)] += body * 0.8
    shim = np.zeros(len(t))
    for f in (523.3, 659.3, 784.0, 1046.5):
        shim += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * 3.2)
    shim *= np.minimum(1, t / 0.08) * 0.35
    air = whoosh(1.3, 1000, 7000, 0.15)[: len(t)] * 0.35
    return fade(y + shim + air, 0.003, 0.2)


def red_flash():
    t = t_(0.8)
    low = np.sin(2 * np.pi * np.cumsum(110 * np.exp(-t * 3)) / SR) * np.exp(-t * 4.5)
    saw = ((np.cumsum(np.full(len(t), 80 / SR)) % 1) * 2 - 1) * np.exp(-t * 7) * 0.35
    buzz = np.sin(2 * np.pi * 340 * t) * np.exp(-t * 9) * 0.3
    return fade(low + saw + buzz, 0.002, 0.1)


def shield_reset():
    t = t_(0.7)
    f = 900 * (140 / 900) ** (t / 0.7)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.5)
    y += (rng.standard_normal(len(t)) * np.exp(-t * 30)) * 0.3
    return fade(y, 0.002, 0.1)


def stun():
    t = t_(1.2)
    vib = 1 + 0.06 * np.sin(2 * np.pi * 7 * t)
    y = np.sin(2 * np.pi * np.cumsum(620 * vib * np.exp(-t * 0.6)) / SR) * np.exp(-t * 2.2)
    y += 0.4 * np.sin(2 * np.pi * np.cumsum(930 * vib * np.exp(-t * 0.6)) / SR) * np.exp(-t * 2.8)
    return fade(y, 0.005, 0.15)


def tick():
    t = t_(0.09)
    y = np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 70) + rng.standard_normal(len(t)) * np.exp(-t * 200) * 0.3
    return fade(y, 0.0005, 0.01)


def lock_on():
    t = t_(0.32)
    y = np.zeros(len(t))
    for st, f in [(0.0, 1200.0), (0.12, 1800.0)]:
        tt = np.clip(t - st, 0, None)
        y += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 30) * (t >= st)
    return fade(y, 0.001, 0.05)


def reload_clicks():
    t = t_(0.5)
    y = np.zeros(len(t))
    for st in (0.0, 0.14, 0.27):
        tt = np.clip(t - st, 0, None)
        y += (rng.standard_normal(len(t)) * 0.4 + np.sin(2 * np.pi * 2400 * tt) * 0.7) * np.exp(-tt * 90) * (t >= st)
    return fade(y, 0.0005, 0.04)


def transition():
    return whoosh(0.5, 250, 3500, 0.55) * 0.8


def logo_sting():
    t = t_(2.0)
    boom = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 2.5)) / SR) * np.exp(-t * 2.2)
    chord = np.zeros(len(t))
    for f in (261.6, 329.6, 392.0, 523.3):
        chord += np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6)
    chord *= np.minimum(1, t / 0.06) * 0.35
    up = whoosh(0.5, 400, 8000, 0.9)
    pad = np.zeros(len(t))
    pad[: len(up)] += up * 0.5
    return fade(boom + chord + pad, 0.002, 0.4)


SOUNDS = {
    "whoosh_punch": whoosh,          # удар рукой по воздуху
    "ball_launch": ball_launch,      # вылет шара
    "hit": hit,                      # попадание
    "petal_break": petal_break,      # лепесток разбивается
    "plus_one": plus_one,            # +1 очко
    "stun": stun,                    # игрок выведен из строя
    "shield_charge": shield_charge,  # зарядка щита
    "shield_up": shield_up,          # щит поставлен
    "red_flash": red_flash,          # красная вспышка при попадании
    "shield_reset": shield_reset,    # сброс шкалы щита
    "lock_on": lock_on,              # наведение крестика
    "reload_clicks": reload_clicks,  # патроны пополнились
    "tick": tick,                    # плашка/значок появился
    "transition": transition,        # смена сцены
    "logo_sting": logo_sting,        # финал с логотипом
}


def write_wav(path, mono):
    st = np.stack([mono, mono * 0.98], axis=1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    for name, fn in SOUNDS.items():
        y = norm(fn())
        write_wav(OUT / f"{name}.wav", y)
        print(f"{name}.wav  {len(y) / SR:.2f}s")
