"""Outdoor sound for the rooftop note: voice doubled for body without echo, night city bed, fireworks booms on the visible bursts. Picture is copied as is."""
import sys, numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
SR=48000; N=int(35.25*SR); rng=np.random.default_rng(11); rd=lambda p: sf.read(p,dtype='float32')[0]
f=lambda x,k,fc,o=2: sosfilt(butter(o,fc,k,fs=SR,output='sos'),x); rms=lambda x: float(np.sqrt((x**2).mean())); db=lambda d: 10**(d/20)
ECHO=float(sys.argv[1]) if len(sys.argv)>1 else 0.; CITY=float(sys.argv[2]) if len(sys.argv)>2 else 0.
v=rd('vo_new.wav')[:N]; v=v/rms(v[np.abs(v)>.02])*.13
def loop(x):
    y=np.zeros(N,np.float32); c=int(1.2*SR); x=x[:len(x)-int(.4*SR)]; y[:len(x)]=x; r=N-len(x)+c; w=np.sin(np.linspace(0,np.pi/2,c)); s=len(x)-c; y[s:s+c]*=w[::-1]; t=x[int(4*SR):int(4*SR)+r].copy(); t[:c]*=w; y[s:s+r]+=t; return y
# voice: no audible repeats. Two quiet doubles, a few cents up and down, 11-19 ms behind, plus a very short open-air bounce
def dbl(x,cents,ms,rate,ph):
    t=np.arange(N)/SR; dep=(2**(cents/1200)-1)/(2*np.pi*rate); d=ms/1000+dep*np.sin(2*np.pi*rate*t+ph); return np.interp(t-d,t,x,left=0)
b1=f(f(v,'high',220),'low',4200); b2=f(f(v,'high',350),'low',6000)
near=v+dbl(b1,9,11.5,.55,0)*db(-10+ECHO)+dbl(b2,-8,18.5,.41,1.9)*db(-11.5+ECHO)
n=int(.07*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/(.016*SR)); ir[:int(.005*SR)]=0; ir/=np.sqrt((ir**2).sum())
near+=fftconvolve(f(f(v,'high',300),'low',3500),ir)[:N]*db(-17+ECHO)
voice=f(f(near,'high',130),'low',7800)
# city: traffic hum plus a mid-range street layer so that a phone speaker carries it
hum=loop(rd('city.wav')); hum=f(hum,'high',110); st=loop(rd('horn.wav')); st=f(f(st,'high',280),'low',3600,1)
m=int(.12*SR); r=np.zeros(m); r[0]=1; r[int(.06*SR)]=.5; st=fftconvolve(st,r)[:N]
en=np.sqrt(sosfiltfilt(butter(1,3,'low',fs=SR,output='sos'),st**2).clip(1e-9)); st=st*(rms(st)/en)**.45           # even out near horns
city=hum/rms(hum)*db(-37)+st/rms(st)*db(-36.5)
gust=np.interp(np.arange(N),np.linspace(0,N,14),rng.uniform(.75,1.2,14)); city*=gust*db(CITY)
# fireworks: laugh and crackle of the clip + booms 0.35 s after every visible burst
fx=np.zeros(N); H=23.25; X=rd('e2_1.wav'); Y=rd('e2_2.wav')
for src,a,b in((Y,3.62,6.4),(X,6.3,7.45)):     # laugh and rustle of the clips between the lines
    q=src[int(a*SR):int(b*SR)].copy(); k=int(.15*SR); q[:k]*=np.linspace(0,1,k); q[-k:]*=np.linspace(1,0,k); i=int((H+a)*SR); fx[i:i+len(q)]+=q*1.4
n=int(1.1*SR); u=np.arange(n)/SR; ru=f(f(rng.standard_normal(n),'high',350),'low',2600)*(np.exp(-((u-.25)/.10)**2)+.7*np.exp(-((u-.55)/.07)**2)+1.1*np.exp(-((u-.86)/.06)**2)); i=int((H+5.72)*SR); fx[i:i+n]+=ru/np.abs(ru).max()*db(-23)   # phone changes hands
th=np.sin(2*np.pi*95*u)*np.exp(-u/.035); i=int((H+6.5)*SR); fx[i:i+n]+=th*db(-20)
F=rd('fire.wav'); boom=F[:int(2.2*SR)].copy(); boom*=np.exp(-np.arange(len(boom))/(.8*SR)); boom=f(boom,'high',90); boom/=np.abs(boom).max()
for t,g,fc in((H+1.6,-13.5,3200),(H+6.8,-15,3000),(H+8.3,-16.5,3000)):
    b=f(boom,'low',fc); i=int((t+.35)*SR); L=min(len(b),N-i); fx[i:i+L]+=b[:L]*db(g); i+=int(.42*SR); L=min(len(b),N-i)
    if L>0: fx[i:i+L]+=f(b,'low',900)[:L]*db(g-9)
ev=np.sqrt(np.convolve(v**2,np.ones(7200)/7200,'same')); du=1-.42*np.clip(ev/.08,0,1)
x=voice+city*(1-.18*np.clip(ev/.08,0,1))+fx*du
x=np.tanh(x*1.0/.95)*.95; n=int(.6*SR); x[-n:]*=np.linspace(1,0,n)**.7; n=int(.05*SR); x[:n]*=np.linspace(0,1,n)
sf.write('st0.wav',x.astype(np.float32),SR); sf.write('st_city.wav',(city+fx).astype(np.float32),SR)
g=['ffmpeg','-nostdin','-v','error','-y']; import json
j=subprocess.run(['ffmpeg','-nostdin','-i','st0.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; m=json.loads(j[j.rindex('{'):j.rindex('}')+1])
gain=-15-float(m['input_i']); subprocess.run(g+['-i','st0.wav','-af',f'volume={gain}dB,alimiter=limit=0.82:attack=3:release=60:level=false','-ar','48000','street3.wav'],check=True)
