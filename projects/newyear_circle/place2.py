"""Fit the existing ElevenLabs takes to the lips of the new ending: take 2 until the palm, take 1 for the selfie."""
import numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, sosfiltfilt
SR=48000; rd=lambda p: sf.read(p,dtype='float32')[0]; A,S,E,V=rd('arn.wav'),rd('siya.wav'),rd('e2_1.wav'),rd('vo_fit.wav')
sos=butter(2,16,'low',fs=SR,output='sos'); E2=rd('e2_2.wav'); env=lambda x: np.log(np.maximum(sosfiltfilt(sos,np.abs(x)),2.5e-3))[::240]; EE=env(E2)
def tempo(x,r):
    sf.write('_t.wav',x,SR); subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i','_t.wav','-af',f'rubberband=tempo={r}:formant=preserved:pitchq=quality','_u.wav'],check=True); return rd('_u.wav')
lev=lambda x: np.sqrt((x[np.abs(x)>.02]**2).mean()); gA,gS=.11/lev(A),.11/lev(S); H=int(23.25*SR); N=int(35.25*SR)
ca,cs=A[int(12.2*SR):]*gA*.8,S[int(11.4*SR):]*gS*.8; L=max(len(ca),len(cs)+960); mx=np.zeros(L,np.float32); mx[:len(ca)]+=ca; mx[960:960+len(cs)]+=cs
w=np.convolve(np.abs(mx),np.ones(720)/720,'same'); on=np.flatnonzero(w>.012); print('chorus energy',on[0]/SR,on[-1]/SR,'len',L/SR)
dip=lambda a,b: int(a*SR)+int(np.argmin(w[int(a*SR):int(b*SR)])); q=dip(.93,1.12); q2=dip(1.9,2.12); print('splits',q/SR,q2/SR,[round(float(20*np.log10(w[k]+1e-5))) for k in(q,q2)]); print('chorus env',' '.join('%.0f'%(20*np.log10(w[k]+1e-5)) for k in range(0,L-10,2400)))
out=np.zeros(N,np.float32); out[:H+int(.2*SR)]=V[:H+int(.2*SR)]; f=int(.06*SR); out[H+int(.2*SR)-f:H+int(.2*SR)]*=np.linspace(1,0,f)
def fit(y,lo,hi,rs):
    best=(-9,)
    for r in rs:
        z=tempo(y,r) if r!=1 else y; e=env(z)
        for t in np.arange(lo,hi,.01):
            s=EE[int(t*200):int(t*200)+len(e)]
            if len(s)<len(e): continue
            c=np.corrcoef(e,s)[0,1]
            if c>best[0]: best=(c,round(float(r),3),round(float(t),3),z)
    return best
def put(z,t):
    z=z.copy(); n=int(.008*SR); z[:n]*=np.linspace(0,1,n); z[-n:]*=np.linspace(1,0,n); i=H+int(t*SR); z=z[:N-i]; out[i:i+len(z)]+=z
for nm,y,lo,hi,rs in (('roof',S[int(7.6*SR):int(9.03*SR)]*gS,0,.7,(1,)),('fw',S[int(9.03*SR):int(10.75*SR)]*gS,1.6,1.92,(1,))):
    b=fit(y,lo,hi,rs); print(nm,'corr %.2f tempo %s start %.2f end %.2f'%(b[0],b[1],b[2],b[2]+len(b[3])/SR))
    put(b[3],b[2])
c=E[int(7.42*SR):].copy(); c*=.105/lev(c[:int(3.3*SR)]); n=int(.05*SR); c[:n]*=np.linspace(0,1,n); i=H+int(7.42*SR); c=c[:N-i]; out[i:i+len(c)]+=c   # chorus: the clip's own voices, generated from our takes, exactly on the lips
sf.write('vo_new.wav',np.tanh(out/.9)*.9,SR); k=lambda x:' '.join('%.0f'%(20*np.log10(np.sqrt((x[i:i+4800]**2).mean())+1e-5)) for i in range(0,len(x)-100,4800)); print('clip /0.1s',k(E))
print('clip 20ms',' '.join('%.0f'%(20*np.log10(np.sqrt((E[i:i+2400]**2).mean())+1e-5)) for i in range(int(7.3*SR),int(11*SR),2400)))
