# Raises a bell take by N semitones (rubberband, timing kept) and lays a high-passed wind bed under it.
# usage: bellwind.py <bell.mp3> <semitones> <wind.mp3|none> <out.mp3> [wind dB under the bell, default 18]
# Then run process_sfx.py on the output.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import subprocess, numpy as np, sys
from compose import dec, mmax, enc, SR
bell, semis, wind, dst = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
under = float(sys.argv[5]) if len(sys.argv) > 5 else 18.0
r = 2 ** (semis / 12)
tmp = dst + '.p.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',bell,'-af',f'rubberband=pitch={r}:transients=crisp','-ac','1','-ar',str(SR),tmp],check=True)
b = dec(tmp); subprocess.run(['rm',tmp])
pre = int(0.25 * SR); L = pre + len(b)
y = np.zeros(L, np.float32); y[pre:] += b
if wind != 'none':
    w = dec(wind)   # high-passed so it reads as air, not rumble
    wt = dst + '.w.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-i',wind,'-af','highpass=f=350,highpass=f=350','-ac','1','-ar',str(SR),wt],check=True)
    w = dec(wt); subprocess.run(['rm',wt])
    w = w[int(0.5*SR):][:L] if len(w) > L + int(0.5*SR) else np.resize(w, L)
    w = w * 10 ** ((mmax(b) - under - mmax(w)) / 20)
    n = int(0.2 * SR); w[:n] *= np.linspace(0, 1, n)
    m = int(0.9 * SR); w[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    y += w[:L]
enc(y, dst)
