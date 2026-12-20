"""Deterministic world-space data mask. No photographic inputs."""
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
from pathlib import Path
rng=np.random.default_rng(6903)
n=1024
y,x=np.mgrid[:n,:n]/n
def noise(w,h=None):
    h=h or w
    return map_coordinates(rng.standard_normal((h,w)),[y*h,x*w],order=3,mode="grid-wrap")
def limit(a):
    return np.clip(a,0,1)
base=noise(6)*.44+noise(14)*.27+noise(39)*.14+noise(117)*.08+noise(256)*.057
grain=rng.standard_normal((n,n))
silt=noise(121,5)*.29+noise(310,15)*.14
# Red is flaking paper, green is streaking and blue is a roughness field.
paper=limit(.36+base*.37+.047*grain+.11*silt)
stain=limit(.42+base*.36+.47*silt+.03*grain)
rough=limit(.49+.21*noise(11)+.14*noise(43)+.07*noise(190)+grain*.071)
dst=Path(__file__).resolve().parents[1]/'public'/'finishes'/'erosion.png'
Image.fromarray((np.stack([paper,stain,rough],axis=2)*255).astype(np.uint8)).save(dst)
