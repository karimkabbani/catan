#!/usr/bin/env python3
"""Turn raw ElevenLabs music takes into the game's ingame_0N.mp3 files.

usage: process_music.py <in.mp3> <out.mp3> [fade_in_s] [fade_out_s]

1. Gentle level ride: short-term loudness (EBU R128, 3 s) smoothed over 10 s;
   pull loud stretches down and quiet ones up by 60% of their distance from the
   track's median, never more than 3 dB. Evens out build-ups without squashing.
2. Cosine fade in / fade out (the app plays 01 -> 02 -> 03 -> 01 back to back).
3. Two-pass loudnorm to -18 LUFS integrated, true peak -1.5 dBTP, linear gain.
4. 128 kbps CBR mp3, 44.1 kHz stereo, like the current files.
"""
import json, re, subprocess, sys, tempfile, os
import numpy as np

SR = 44100
TARGET_I, TARGET_TP = -18.0, -1.5
RIDE_K, RIDE_MAX, SMOOTH_S = 0.6, 3.0, 10.0

def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, **kw)

def decode(path):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()

def short_term(path):
    err = run(['ffmpeg', '-nostats', '-hide_banner', '-i', path, '-af',
               'ebur128=metadata=1,ametadata=print:key=lavfi.r128.S', '-f', 'null', '-'], text=True).stderr
    ts, vs, t = [], [], 0.0
    for line in err.splitlines():
        m = re.search(r'pts_time:([\d.]+)', line)
        if m: t = float(m.group(1))
        m = re.search(r'lavfi\.r128\.S=(-?[\d.]+|-inf)', line)
        if m and m.group(1) != '-inf':
            ts.append(t); vs.append(float(m.group(1)))
    return np.array(ts), np.array(vs)

def main():
    src, dst = sys.argv[1], sys.argv[2]
    fin = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    fout = float(sys.argv[4]) if len(sys.argv) > 4 else 5.0
    x = decode(src)
    n = len(x)
    # 1. level ride
    ts, vs = short_term(src)
    keep = vs > -60
    ts, vs = ts[keep], vs[keep]
    grid = np.arange(0, n / SR, 0.1)
    lev = np.interp(grid, ts, vs)
    w = int(SMOOTH_S / 0.1)
    pad = np.pad(lev, (w // 2, w - w // 2 - 1), mode='edge')
    smooth = np.convolve(pad, np.ones(w) / w, mode='valid')
    gain_db = np.clip(-RIDE_K * (smooth - np.median(lev)), -RIDE_MAX, RIDE_MAX)
    g = 10 ** (np.interp(np.arange(n) / SR, grid, gain_db) / 20)
    x *= g[:, None]
    # 2. fades
    for secs, at_start in ((fin, True), (fout, False)):
        k = int(secs * SR)
        if k <= 0: continue
        ramp = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, k))).astype(np.float32)
        if at_start: x[:k] *= ramp[:, None]
        else: x[-k:] *= ramp[::-1, None]
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, 'r.wav')
        p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', wav],
                           input=x.astype(np.float32).tobytes())
        assert p.returncode == 0
        # 3. two-pass loudnorm, linear
        ln = f'loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=20'
        err = run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', ln + ':print_format=json', '-f', 'null', '-'], text=True).stderr
        m = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
        ln2 = (f"{ln}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
               f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:print_format=json")
        p = run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-i', wav, '-af', ln2, '-ar', str(SR),
                 '-c:a', 'libmp3lame', '-b:a', '128k', '-id3v2_version', '0', '-map_metadata', '-1', dst], text=True)
        assert p.returncode == 0, p.stderr[-500:]
        r = json.loads(p.stderr[p.stderr.rindex('{'):p.stderr.rindex('}') + 1])
        print(f"{os.path.basename(dst)}: ride {gain_db.min():+.1f}..{gain_db.max():+.1f} dB, "
              f"in {m['input_i']} LUFS -> {r['output_i']} LUFS, TP {r['output_tp']}, {r['normalization_type']}")

if __name__ == '__main__':
    main()
