# Seamless sea: blend the sea tile with itself shifted by half, weighted so the tile's edges come from the
# shifted copy (whose edges wrap), so it repeats with no seams. Usage: python3 mk_sea.py <sea.webp> <out.webp>
import sys
from PIL import Image
import numpy as np
t = np.array(Image.open(sys.argv[1]).convert('RGB').resize((768, 768), Image.LANCZOS)).astype(float)
n = t.shape[0]
r = np.roll(np.roll(t, n // 2, 0), n // 2, 1)
w1 = np.clip((1 - np.abs(np.linspace(-1, 1, n))) / 0.5, 0, 1)
w = np.minimum(w1[:, None], w1[None, :])[..., None]
Image.fromarray((t * w + r * (1 - w)).clip(0, 255).astype('uint8')).save(sys.argv[2], quality=88)
