"""Outdoor sound for the rooftop note: echo off neighbouring buildings, night city bed, fireworks booms on the visible bursts. Picture is copied as is."""
import sys, numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
SR=48000; N=33*SR; rng=np.random.default_rng(11); rd=lambda p: sf.read(p,dtype='float32')[0]
f=lambda x,k,fc,o=2: sosfilt(butter(o,fc,k,fs=SR,output='sos'),x); rms=lambda x: float(np.sqrt((x**2).mean())); db=lambda d: 10**(d/20)
ECHO=float(sys.argv[1]) if len(sys.argv)>1 else 0.; CITY=float(sys.argv[2]) if len(sys.argv)>2 else 0.
v=rd('vo_fit.wav')[:N]; v=v/rms(v[np.abs(v)>.02])*.13
def loop(x):
    y=np.zeros(N,np.float32); c=int(1.2*SR); x=x[:len(x)-int(.4*SR)]; y[:len(x)]=x; r=N-len(x)+c; w=np.sin(np.linspace(0,np.pi/2,c)); s=len(x)-c; y[s:s+c]*=w[::-1]; t=x[int(4*SR):int(4*SR)+r].copy(); t[:c]*=w; y[s:s+r]+=t; return y
# voice two metres from an open-air phone: floor and parapet bounce, then the neighbouring facades, then a thin tail
ir=np.zeros(int(1.5*SR)); ir[0]=1
for ms,g in((7.5,-9),(13,-12),(21,-15)): ir[int(ms*SR/1000)]+=db(g)
near=fftconvolve(v,ir)[:N]
far=np.zeros(N)
for ms,g,fc,sp in((148,-14.5,3000,10),(236,-18,2300,16),(371,-22,1700,24),(540,-27,1300,34)):
    n=int(sp*SR/1000); b=rng.standard_normal(n)*np.hanning(n); b/=np.sqrt((b**2).sum()); d=int(ms*SR/1000); e=fftconvolve(f(v,'low',fc),b)[:N-d]; far[d:]+=e*db(g+ECHO)
n=int(1.1*SR); tl=rng.standard_normal(n)*np.exp(-np.arange(n)/(.26*SR)); tl[:int(.09*SR)]=0; tl/=np.sqrt((tl**2).sum()); far+=fftconvolve(f(f(v,'low',2200),'high',300),tl)[:N]*db(-23+ECHO)
voice=f(f(near,'high',150),'low',7000)+f(far,'high',220)
# city: traffic hum plus a mid-range street layer so that a phone speaker carries it
hum=loop(rd('city.wav')); hum=f(hum,'high',110); st=loop(rd('horn.wav')); st=f(f(st,'high',280),'low',3600,1)
m=int(.12*SR); r=np.zeros(m); r[0]=1; r[int(.06*SR)]=.5; st=fftconvolve(st,r)[:N]
en=np.sqrt(sosfiltfilt(butter(1,3,'low',fs=SR,output='sos'),st**2).clip(1e-9)); st=st*(rms(st)/en)**.45           # even out near horns
city=hum/rms(hum)*db(-37)+st/rms(st)*db(-36.5)
gust=np.interp(np.arange(N),np.linspace(0,N,14),rng.uniform(.75,1.2,14)); city*=gust*db(CITY)
# fireworks: laugh and crackle of the clip + booms 0.35 s after every visible burst
fx=np.zeros(N); X=rd('ext.wav'); j=np.concatenate([rd('muse1.wav')[:28*SR],X[:5*SR]])[:N]; a=int(26.85*SR); q=j[a:].copy(); k=int(.3*SR); q[:k]*=np.linspace(0,1,k); fx[a:]+=q/rms(q)*db(-31)
F=rd('fire.wav'); boom=F[:int(2.2*SR)].copy(); boom*=np.exp(-np.arange(len(boom))/(.8*SR)); boom=f(boom,'high',90); boom/=np.abs(boom).max()
for t,g,fc in((23.3,-15,2600),(26.17,-13,3400),(27.33,-12.5,3800),(29.33,-14,3400),(30.83,-14.5,3000)):
    b=f(boom,'low',fc); i=int((t+.35)*SR); L=min(len(b),N-i); fx[i:i+L]+=b[:L]*db(g); i+=int(.42*SR); L=min(len(b),N-i)
    if L>0: fx[i:i+L]+=f(b,'low',900)[:L]*db(g-9)
ev=np.sqrt(np.convolve(v**2,np.ones(7200)/7200,'same')); du=1-.42*np.clip(ev/.08,0,1)
x=voice+city*(1-.18*np.clip(ev/.08,0,1))+fx*du
x=np.tanh(x*1.0/.95)*.95; n=int(.6*SR); x[-n:]*=np.linspace(1,0,n)**.7; n=int(.05*SR); x[:n]*=np.linspace(0,1,n)
sf.write('st0.wav',x.astype(np.float32),SR); sf.write('st_city.wav',(city+fx).astype(np.float32),SR)
g=['ffmpeg','-nostdin','-v','error','-y']; import json
j=subprocess.run(['ffmpeg','-nostdin','-i','st0.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; m=json.loads(j[j.rindex('{'):j.rindex('}')+1])
gain=-15-float(m['input_i']); subprocess.run(g+['-i','st0.wav','-af',f'volume={gain}dB,alimiter=limit=0.82:attack=3:release=60:level=false','-ar','48000','street.wav'],check=True)
for s,br in(('square_720','160k'),('circle_640','112k')): subprocess.run(g+['-i',f'/home/user/ganesha_newyear_{s}.mp4','-i','street.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a',br,'-movflags','+faststart',f'/home/user/ganesha_newyear_{s}_street.mp4'],check=True)
