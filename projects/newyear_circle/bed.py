import numpy as np, soundfile as sf, json
SR=48000; DUR=28.0
def rd(p): return sf.read(p,dtype='float32')[0]
def seg(x,a,b):
    y=x[int(a*SR):int(b*SR)].copy(); i=np.where(np.abs(y)>.012)[0]; y=y[max(0,i[0]-960):i[-1]+4800]
    r=np.sqrt((y[np.abs(y)>.01]**2).mean()); y*=.11/r; y=np.tanh(y/.9)*.9; n=480; y[:n]*=np.linspace(0,1,n); y[-n*3:]*=np.linspace(1,0,n*3); return y
A,S,F=rd('arn.wav'),rd('siya.wav'),rd('fr.wav')
parts=[('friend',seg(F,0,2.32),.35,None),('A1',seg(A,0,7.4),3.1,None),('S1',seg(S,0,7.0),None,.28),('A2',seg(A,7.5,11.8),None,.32),('S2',seg(S,7.3,11.0),None,.18),('A3',seg(A,11.8,14.72),24.0,None),('S3',seg(S,11.2,14.0),24.03,None)]
out=np.zeros(int(DUR*SR),np.float32); end=0; T={}; tr={}
for n,y,at,gap in parts:
    t=at if at is not None else end+gap; i=int(t*SR); k=.8 if n in('A3','S3') else (.55 if n=='friend' else 1); out[i:i+len(y)]+=y*k; end=t+len(y)/SR; T[n]=(round(t,2),round(end,2)); 
sf.write('bed.wav',np.clip(out,-.95,.95),SR); json.dump(T,open('bed.json','w')); print(T)
