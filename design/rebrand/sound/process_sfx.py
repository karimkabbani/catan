#!/usr/bin/env python3
"""Turn raw ElevenLabs effect takes into game-ready mp3s that match today's levels.

usage: process_sfx.py <old.mp3> <in.mp3> <out.mp3> [max_seconds]

- Trim silence before the first sound (-45 dBFS) and after the last (-55 dBFS).
- Cap the length at max_seconds (if given) with a 40 ms fade; 3 ms fade in, 25 ms fade out.
- Match loudness to the file it replaces, so the volumes tuned in app.js still hold:
  both are measured as the loudest 400 ms EBU R128 momentary loudness, with silence
  padded around them so very short clicks can be measured too.
- Keep sample peaks at or below -1 dBFS. Where matching needs more than that (sharp hits vs today's
  heavily compressed files), a look-ahead peak limiter takes off up to 6 dB; anything beyond that
  is left quieter and reported as 'short'.
- Mono, 44.1 kHz, 96 kbps mp3.
Prints one JSON line with the numbers.
"""
import json, re, subprocess, sys, tempfile, os
import numpy as np
SR = 44100

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def mmax(x):
    """Loudest momentary loudness (LUFS) of a mono clip padded with 0.5 s silence."""
    pad = np.zeros(int(0.5 * SR), np.float32)
    y = np.concatenate([pad, x, pad])
    p = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-af', 'ebur128=metadata=1,ametadata=print:key=lavfi.r128.M', '-f', 'null', '-'],
                       input=y.tobytes(), capture_output=True)
    vals = [float(v) for v in re.findall(r'lavfi\.r128\.M=(-?[\d.]+)', p.stderr.decode())]
    return max(vals) if vals else -99.0

def trim(x, start_db=-45, end_db=-55):
    a = np.abs(x)
    s = np.where(a > 10 ** (start_db / 20))[0]
    e = np.where(a > 10 ** (end_db / 20))[0]
    if len(s) == 0: return x
    i0 = max(0, s[0] - int(0.003 * SR))
    i1 = min(len(x), e[-1] + int(0.01 * SR))
    return x[i0:i1]

def fade(x, secs, start):
    k = min(len(x), int(secs * SR))
    if k <= 1: return x
    r = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, k))).astype(np.float32)
    if start: x[:k] *= r
    else: x[-k:] *= r[::-1]
    return x

MAX_GR = float(os.environ.get('PHX_MAX_GR', '6'))      # override per file for sharp hits that need more
RELEASE = float(os.environ.get('PHX_RELEASE', '0.08'))  # shorter release keeps a knock's ring from ducking

def limit(x, lim, look=0.0015, release=0.08):
    """Look-ahead peak limiter: instant attack over a 1.5 ms window, 80 ms release."""
    need = np.minimum(1.0, lim / np.maximum(np.abs(x), 1e-9))
    w = max(1, int(look * SR))
    padded = np.concatenate([need, np.ones(w, np.float32)])
    win = np.lib.stride_tricks.sliding_window_view(padded, w + 1).min(axis=1)[:len(x)]
    win = np.minimum(win, np.concatenate([np.ones(w), win[:-w]]) if len(win) > w else win)
    a = np.exp(-1.0 / (release * SR))
    g = np.empty_like(win); cur = 1.0
    for i, t in enumerate(win):
        cur = t if t < cur else a * cur + (1 - a) * t
        g[i] = cur
    y = (x * g).astype(np.float32)
    y = np.clip(y, -lim, lim)
    return y, round(float(-20 * np.log10(g.min())), 1)

def main():
    old, src, dst = sys.argv[1:4]
    cap = float(sys.argv[4]) if len(sys.argv) > 4 else None
    x = trim(decode(src))
    raw_len = len(x) / SR
    if cap and len(x) > cap * SR:
        x = fade(x[:int(cap * SR)], 0.04, False)
    x = fade(fade(x, 0.003, True), 0.025, False)
    target = mmax(decode(old))
    now = mmax(x)
    lim = 10 ** (-1 / 20)
    need = target - now
    pk_db = 20 * np.log10(float(np.abs(x).max()) + 1e-9) + need
    over = pk_db - (-1.0)
    if over > MAX_GR: need -= over - MAX_GR
    x = x * 10 ** (need / 20)
    gr_db = 0.0
    if float(np.abs(x).max()) > lim:
        x, gr_db = limit(x, lim, release=RELEASE)
    pk = float(np.abs(x).max())
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', wav],
                       input=x.astype(np.float32).tobytes(), check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '96k',
                        '-map_metadata', '-1', '-id3v2_version', '0', dst], check=True)
    out = mmax(decode(dst))
    print(json.dumps({'file': os.path.basename(dst), 'raw_len': round(raw_len, 2), 'len': round(len(x) / SR, 2),
                      'target': round(target, 1), 'out': round(out, 1), 'peak_db': round(20 * np.log10(max(1e-9, float(np.abs(x).max()))), 1),
                      'gr_db': gr_db, 'short': round(max(0.0, target - out), 1)}))

if __name__ == '__main__':
    main()
