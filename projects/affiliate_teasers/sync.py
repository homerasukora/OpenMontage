# offset between our clean voice and the voice inside the lip-synced clips at the used moments
import numpy as np, soundfile as sf, subprocess, json
from scipy.signal import correlate
SR=48000
def clip(f): return np.frombuffer(subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',f,'-vn','-ac','1','-ar','48000','-f','f32le','-']),np.float32)
def off(c,v,tc,tv,L):
    s=v[int(tv*SR):int((tv+L)*SR)]; i0=max(0,int((tc-.4)*SR)); x=c[i0:int((tc+L+.4)*SR)]; r=correlate(x,s,'valid',method='fft')
    e=np.convolve(x**2,np.ones(len(s)),'valid') if len(s)<2000 else (lambda q:q[len(s):]-q[:-len(s)])(np.concatenate([[0],np.cumsum(x.astype(float)**2)]))
    n=r/np.sqrt((s**2).sum()*e+1e-9); j=int(n.argmax()); return (i0+j)/SR-tc,n[j]
def ct(segs,t):
    a=0
    for s0,s1 in segs:
        if t<a+s1-s0: return s0+t-a
        a+=s1-s0
for p,ts in(('01',(5.3,6.1,7.2,8.0)),('09',(1.9,3.8,4.8)),('12',(.3,1.2,2.5))):
    c=clip(f'aff/wan/p{p}.mp4'); v,_=sf.read(f'aff/vo_w/p{p}.wav',dtype='float32'); g=json.load(open(f'aff/seg/p{p}.json'))['segs']
    print(p,['%+.0f ms (%.2f)'%(1000*a,b) for a,b in(off(c,v,ct(g,t),t,.45) for t in ts)])
c=clip('wan_cta.mp4'); v,_=sf.read('cta.wav',dtype='float32'); print('cta',['%+.0f ms (%.2f)'%(1000*a,b) for a,b in(off(c,v,t,t,.45) for t in(.3,.9,1.3,2.5,2.8))])
