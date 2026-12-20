"""Rebuild the original seamless hotel finishes. Requires numpy, scipy and Pillow."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
out=Path(__file__).resolve().parents[1]/'public'/'finishes'
out.mkdir(exist_ok=True)
rng=np.random.default_rng(99251)
N=768
y,x=np.mgrid[:N,:N]/N
pi=np.pi
def noise(u,v=None):
    v=v or u
    return map_coordinates(rng.normal(size=(v,u)),[y*v,x*u],order=3,mode='grid-wrap')
def clamp(v): return np.clip(v,0,1)
def rgb(t):return np.array(list(bytes.fromhex(t)),float)
def blend(a,b,f):return a+(b-a)*clamp(f)[...,None]
def tone(base,s):return base*clamp(s*.5)[...,None]*2
def save(name,a,h):
    for suffix,src in [('',a),('-h',255*h)]:
        Image.fromarray(np.clip(src,0,255).astype('uint8')).save(out/(name+suffix+'.jpg'),quality=89,subsampling=0)
def dist(a):return abs((a+.5)%1-.5)
def line(v,w):return np.exp(-(v/w)**2)
f=rng.normal(size=x.shape)
broad=noise(4)*.55+noise(9)*.31+noise(21)*.23
fine=noise(63)*.4+noise(125)*.3+noise(264)*.2+f*.13
dirt=clamp(-broad*.8-fine*.3-.18)
for name in ['wood','floor']:
    seam=dist(y*10)
    end=dist(x*2+(np.floor(y*10)*.381)%1)
    joint=clamp(1-np.minimum(seam*29,end*130))
    phase=y*44+noise(3,9)*.71+noise(6,17)*.23+noise(13,45)*.08+fine*.041
    grain=np.sin(phase*2*pi)*.42+np.cos(phase*6*pi)*.13+noise(8,168)*.64+noise(19,403)*.51
    cut=clamp(.28-grain)*clamp(noise(18,96)*.5+.13)
    tint=1+.085*broad+.105*grain-.23*cut+.042*f
    if name=='floor':
        board=rng.uniform(-.19,.19,(10,2))[np.floor(y*10).astype(int),np.floor((x*2+(np.floor(y*10)*.381)%1)%2).astype(int)]
        tint+=board-.84*joint+.1*line(seam-.045,.02)
    save(name,tone(rgb('82533b' if name=='floor' else '704332'),tint),.61+grain*.14-cut*.24-(joint*.53 if name=='floor' else 0))
# Curved veins, worn grout and clipped corners.
v=np.sin(2*pi*(2*x+y+.29*broad+.06*fine))
vein=line(v,.11)+.35*line(abs(v)-.23,.045)
a=blend(rgb('253135'),rgb('8c9684'),vein*.52)
save('marble',tone(a,1+.23*broad+.12*fine+.033*f),.5+.065*vein+.08*fine)
for name in ['stone','tile','enamel']:
    side=6 if name=='tile' else 8
    u,w=dist(x*side),dist(y*side)
    seam=np.minimum(u,w)+fine*.004
    crease=clamp((.025-seam)*54)
    tile=(np.floor(x*side)+np.floor(y*side))%2
    if name=='stone': base=rgb('4b5054'); val=.17
    elif name=='tile':
        base=blend(rgb('354046'),rgb('c6bfab'),tile)
        base=blend(base,rgb('865834'),(u+w<.115));val=.07
    else:base=rgb('849c92');val=.04
    albedo=tone(base,1+broad*val+fine*val+f*.038+vein*.086-crease*.7+.13*line(seam-.031,.009)-dirt*.22)
    save(name,albedo,.53+fine*val+.05*broad-.42*crease)
save('brass',tone(blend(rgb('d7a461'),rgb('506852'),dirt*.66),1+.076*f+.038*noise(7,289)+fine*.079),.52+.21*fine+.095*f-dirt*.19)
save('plaster',tone(rgb('9a9485'),1+.11*broad+.09*fine-.15*dirt),.53+.25*fine)
weave=np.sin(x*pi*620)*np.sin(y*pi*560)*.48+f*.35+noise(12,287)*.16
save('linen',tone(rgb('e9d9c2'),.97+.146*weave+.025*broad),.53+.36*weave)
# Stepped fan wallpaper and scrolling woven medallions.
u=(x*6+.5*(np.floor(y*6)%2))%1-.5
w=(y*6)%1
r=np.hypot(u,w)
angle=np.arctan2(u,w)
fan=clamp((.49-r)*100)*(line(np.sin(angle*14),.23)*.55+line(r-.43,.015)+line(r-.48,.012)+line(r-.12,.021))
fan+=line(abs(u)+.5*w-.49,.009)*.6+line(abs(u)+.5*(1-w)-.49,.009)*.36
save('paper',tone(blend(rgb('3e554e'),rgb('bd9358'),fan*.57),1+.14*broad+.08*fine+.05*f-.22*dirt),.52+.08*fine+.23*fan)
u,w=dist(x*3),dist(y*3)
r=np.hypot(u,w)
a=np.arctan2(u,w)
floral=line(r-.093-.026*np.cos(a*8),.017)+line(r-.28-.078*np.cos(a*8),.017)+line(r-.2-.048*np.cos(a*8),.009)
stars=line(u+w-.464,.011)+line(u+w-.5,.012)+line(r-.024,.017)
m=blend(rgb('78272c'),rgb('1e3332'),(r<.255)+.6*(u+w>.51))
m=blend(m,rgb('d6a763'),(.8*floral+.91*stars)*(1-.6*dirt))
save('rug',tone(m,.97+.12*broad+.11*fine+.18*weave),.48+.2*weave+.08*stars)
