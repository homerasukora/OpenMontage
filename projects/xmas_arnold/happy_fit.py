from fit import *
import subprocess
C=rd('wan/happy.wav'); y=np.zeros(22*SR,np.float32); log=[]
def path(s,c): P,_=dtw(feat(s),feat(c)); return (P[:,1]-P[:,0])*.01
def tempo(v,t):
    if abs(t-1)<.012: return v
    sf.write('rb.wav',v,SR); subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i','rb.wav','-af',f'rubberband=tempo={t:.4f}:formant=preserved:pitchq=quality','-ar','48000','rb2.wav'],check=True); return rd('rb2.wav')
def fitone(src,a,b,ca,cb):
    s=rd(src); a0,b0=trim(s,a,min(b,len(s)/SR),.04); c0,c1=trim(C,ca,cb,.04); best=None
    for t in sorted({1.0,round(float(np.clip((b0-a0)/(c1-c0),.93,1.08)),3)}):      # untouched, or a tempo change of at most 8 %
        v=tempo(s[int(max(a,a0-.04)*SR):int(min(b,b0+.1,len(s)/SR)*SR)],t); lead=(a0-max(a,a0-.04))/t; body=v[int(lead*SR):int((lead+(b0-a0)/t)*SR)]; d=path(body,C[int(c0*SR):int(c1*SR)]); sh=float(np.clip(np.median(d),-.08,.08)); e=float(np.abs(d-sh).mean()); pen=e+(0 if t==1 else .012)
        if best is None or pen<best[0]: best=(pen,e,float(np.abs(d-sh).max()),t,v,c0-lead+sh)
    return best
W=min(((fitone(f'r{k}.wav',0,9,3.9,7.3),f'r{k}.wav') for k in (1,2,3,4)),key=lambda q:q[0][0]); print('wish phrase take',W[1])
items=[('hello','t2.wav',.3,2.13,0,2.35),('tree','t2.wav',2.14,3.66,2.36,3.85),('wish',W[1],0,9,3.9,7.3),('and at GP…today','t2.wav',7.98,11.989,7.4,11.6),('family','t2.wav',11.99,13.82,11.65,13.7),('parents, call…','t2.wav',16.06,19.09,13.72,17.15),('health…family','t2.wav',19.10,21.69,17.15,20.05),('merry','t2.wav',21.70,22.96,20.05,21.9)]
sp=[]
for n,src,a,b,ca,cb in items:
    _,e,m,t,v,at=W[0] if n=='wish' else fitone(src,a,b,ca,cb); v=v.copy(); f=int(.012*SR); v[:f]*=np.linspace(0,1,f); v[-f:]*=np.linspace(1,0,f); r=np.sqrt((v**2).mean()); v*=np.clip((.05/r)**.6,.7,1.6)
    i=max(0,int(at*SR)); v=v[:len(y)-i]; y[i:i+len(v)]+=v; sp.append((i/SR,(i+len(v))/SR)); print(f'{n:16s} at {at:5.2f}-{at+len(v)/SR:5.2f} tempo {t:.2f} lips off mean {e:.3f} max {m:.2f}')
print('overlaps',[(round(p[1],2),round(q[0],2)) for p,q in zip(sp[:-1],sp[1:]) if p[1]>q[0]+.001]); sf.write('happy_voice.wav',y,SR)
