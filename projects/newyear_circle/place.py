import numpy as np, soundfile as sf, json
from scipy.signal import butter,sosfiltfilt
SR=48000; rd=lambda p: sf.read(p,dtype='float32')[0]
A,S,F,C=rd('arn.wav'),rd('siya.wav'),rd('fr.wav'),rd('muse1.wav')
sos=butter(2,18,'low',fs=SR,output='sos'); env=lambda x: np.log(np.maximum(sosfiltfilt(sos,np.abs(x)),2e-3))[::240]
EC=env(C)
import subprocess
sf.write('l0.wav',A[int(5.15*SR):int(6.37*SR)],SR); subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i','l0.wav','-af','atempo=0.87','l1.wav'],check=True); L=rd('l1.wav')
w=np.convolve(np.abs(S),np.ones(720)/720,'same'); q=(int(3.78*SR)+int(np.argmin(w[int(3.78*SR):int(3.98*SR)])))/SR
P=[('go1',F,0,.5,.36),('go2',F,.55,1.7,1.23),('go3',F,1.78,2.32,2.61),
('hny',A,.03,1.6,4.29),('thank',A,1.75,3.65,6.23),('story',A,3.7,4.80,8.15),('and',A,4.82,5.14,9.72),('late',L,0,None,10.10),('year',A,6.37,7.2,11.74),
('naya',S,.05,2.0,13.49),('may',S,2.0,q,15.44),('that',S,q,4.72,17.36),('thing',S,4.72,6.7,18.20),('so',A,8.05,9.86,20.46),('grab',A,9.86,11.7,22.11),('roof',S,7.6,9.03,23.61),('fw',S,9.03,10.75,25.12)]
out=np.zeros(int(33*SR),np.float32); log=[]
def put(y,t,g=1.):
    y=y.copy(); n=int(.006*SR); m=int(.012*SR); y[:n]*=np.linspace(0,1,n); y[-m:]*=np.linspace(1,0,m); i=int(t*SR); out[i:i+len(y)]+=y*g
lev=lambda x:np.sqrt((x[np.abs(x)>.02]**2).mean()); gA,gS,gF=.11/lev(A),.11/lev(S),.05/lev(F)
for n,X,a,b,on in P:
    y=X if b is None else X[int(a*SR):int(b*SR)]; b=b or len(X)/SR; g=gA if X is A or X is L else gS if X is S else gF
    i0=np.flatnonzero(np.convolve(np.abs(y),np.ones(480)/480,'same')>.012)[0]/SR; e=env(y); best=(-9,0)
    for d in (np.arange(-.05,.0501,.005) if n in('late','year','that','thing') else np.arange(-.12,.1201,.005)):
        k=int(round((on-i0+d)*200)); s=EC[max(k,0):k+len(e)]; 
        if k<0 or len(s)<len(e): continue
        c=np.corrcoef(e,s)[0,1]
        if c>best[0]: best=(c,d)
    t=on-i0+best[1]; log.append((n,round(float(best[0]),2),round(float(best[1]),3),round(t+i0,2),round(t+b-a,2))); put(y,t,g)
put(A[int(12.15*SR):],29.45-.12,gA*.6); put(S[int(11.4*SR):],29.48-.08,gS*.57)
sf.write('vo_fit.wav',np.tanh(out/.9)*.9,SR); [print(*l) for l in log]
