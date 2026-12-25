"""Seat our clean voice on the lips of the clip: DTW per phrase between our take and the clip's own speech, then a WSOLA warp (pitch untouched)."""
import os, sys, numpy as np, soundfile as sf
from scipy.signal import stft
D=os.path.dirname(os.path.abspath(__file__)); SR=48000; HOP=480
rd=lambda n: sf.read(f'{D}/{n}',dtype='float32')[0]
MF=np.linspace(2595*np.log10(1+100/700),2595*np.log10(1+7000/700),28); MF=700*(10**(MF/2595)-1)
def feat(x):
    f,_,Z=stft(x,SR,nperseg=1440,noverlap=1440-HOP); P=np.abs(Z)**2; B=np.array([np.clip(np.minimum((f-a)/(b-a),(c-f)/(c-b)),0,None) for a,b,c in zip(MF[:-2],MF[1:-1],MF[2:])])
    L=np.log(B@P+1e-7); L=L-L.mean(0); C=np.cos(np.pi/26*(np.arange(26)+.5)[None]*np.arange(1,14)[:,None])@L; C=(C-C.mean(1,keepdims=True))/(C.std(1,keepdims=True)+1e-6); return C.T
def dtw(A,B):
    n,m=len(A),len(B); d=np.sqrt(((A[:,None]-B[None])**2).sum(-1)); G=np.full((n+1,m+1),1e9); G[0,0]=0
    for i in range(1,n+1):
        for j in range(max(1,int(i*m/n-.25*m)),min(m,int(i*m/n+.25*m)+1)+1): G[i,j]=d[i-1,j-1]+min(G[i-1,j-1],G[i-1,j]+.6,G[i,j-1]+.6)
    i,j=n,m; P=[]
    while i>0 and j>0: P.append((i-1,j-1)); k=np.argmin([G[i-1,j-1],G[i-1,j],G[i,j-1]]); i-=k!=2; j-=k!=1
    return np.array(P[::-1]), G[n,m]/(n+m)
def trim(x,a,b,th=.06):
    e=np.sqrt(np.convolve(x[int(a*SR):int(b*SR)]**2,np.ones(960)/960,'same')); k=np.where(e>e.max()*th)[0]; return a+k[0]/SR, a+k[-1]/SR
def warp(src,s0,s1,ot,st):
    """ot (s, from 0) -> st (s in src). WSOLA, 30 ms frames."""
    N=1440; H=N//2; w=np.hanning(N+1)[:N]; L=int(ot[-1]*SR); out=np.zeros(L+2*N); nrm=np.zeros(L+2*N); prev=None; pad=np.pad(src,(N*2,N*3)); off=N*2
    for p in range(0,L+H,H):
        c=int(np.interp(p/SR,ot,st)*SR)+off-H
        if prev is not None:
            tgt=pad[prev+H:prev+H+N]; S=360; best=max(range(-S,S+1,6),key=lambda q: float(np.dot(tgt,pad[c+q:c+q+N])/(np.linalg.norm(pad[c+q:c+q+N])+1e-3))); c+=best
        fr=pad[c:c+N]; out[p:p+N]+=fr*w; nrm[p:p+N]+=w; prev=c
    return (out/np.maximum(nrm,1e-3))[H:H+L].astype(np.float32)
def build(clip,plan,dur):
    c=rd(clip); y=np.zeros(int(dur*SR),np.float32); rep=[]
    for name,src,(a,b),(ca,cb),anch in plan:
        s=rd(src); a,b=trim(s,a,b); ca,cb=(ca,cb) if anch=='S' else trim(c,ca,cb)
        if anch is None:
            P,cost=dtw(feat(s[int(a*SR):int(b*SR)]),feat(c[int(ca*SR):int(cb*SR)])); n=max(3,int((cb-ca)/.22)); g=np.linspace(0,cb-ca,n); stm=np.array([np.median(P[np.abs(P[:,1]*.01-x)<.05,0])*.01 if (np.abs(P[:,1]*.01-x)<.05).any() else np.nan for x in g]); stm[0]=0; stm[-1]=b-a
            ok=~np.isnan(stm); g,stm=g[ok],np.maximum.accumulate(stm[ok])
            r=(b-a)/(cb-ca); stm=.75*stm+.25*g*r      # stay close to an even tempo
        elif anch=='S': g=np.array([0,cb-ca]); stm=np.array([0,b-a]); cost=0
        else: g=np.array([x-ca for x,_ in anch]+[cb-ca]); stm=np.array([x-a for _,x in anch]+[b-a]); g[0]=stm[0]=0; cost=0
        v=warp(s[int(a*SR):int(b*SR)],a,b,g,stm); f=int(.012*SR); v[:f]*=np.linspace(0,1,f); v[-f:]*=np.linspace(1,0,f)
        r_=np.sqrt((v**2).mean()); v=v*np.clip((.05/r_)**.7,.6,1.9)      # even out phrase loudness
        i=int(ca*SR); v=v[:len(y)-i]; y[i:i+len(v)]+=v; rep.append(f'{name}: clip {ca:.2f}-{cb:.2f}, tempo x{(b-a)/(cb-ca):.2f}, dtw {cost:.2f}')
    print('\n'.join(rep)); return y
