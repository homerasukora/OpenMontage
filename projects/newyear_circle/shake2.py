"""Handheld instability for the rooftop note: sway, breathing, tremor, bumps on events, one refocus when the fireworks start. Sound is copied as is."""
import cv2, sys, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
K=float(sys.argv[1]) if len(sys.argv)>1 else 1.; OUT=sys.argv[2] if len(sys.argv)>2 else 'selfie'; F=24; N=846; U=1080; Z=1.065
rng=np.random.default_rng(26); t=np.arange(N)/F
def nz(lo,hi,a):
    x=sosfiltfilt(butter(2,[lo,hi],'band',fs=F,output='sos'),rng.standard_normal(N+20*F))[10*F:10*F+N]; return x/x.std()*a
x=nz(.12,.45,3.6)+nz(.5,1.4,1.5)+nz(4,8.5,.33); y=nz(.12,.45,3.0)+1.7*np.sin(2*np.pi*.27*t+.6)+nz(.5,1.4,1.4)+nz(4,8.5,.38); r=nz(.1,.4,.28)+nz(.5,1.5,.11)+nz(4,8,.022); z=nz(.08,.3,.0045)
def bump(t0,ax,ay,ar,f=2.6,d=5.5):
    global x,y,r; u=np.clip(t-t0,0,None); e=(1-np.exp(-u*16))*np.exp(-u*d); x=x+ax*e*np.cos(2*np.pi*f*u); y=y+ay*e*np.sin(2*np.pi*f*u+.5); r=r+ar*e*np.sin(2*np.pi*f*.8*u)
bump(.15,4,6,.35); bump(2.75,-3,5,-.3); bump(12.9,3,3,.2,1.6,3); bump(20.3,-3,3,-.2,1.7,3.5); bump(24.95,5,8,.5); bump(26.95,-5,5,-.4); bump(28.6,4,5,.4)
HO=23.25+157/24; K=K*np.clip((HO-t)/.9,0,1)*np.ones(N); Zt=np.where(t<HO-.001,Z,1.0); z=z*(t<HO); x,y,r=x*K,y*K,r*K; lim=720*(Z-1)/2-1.5
soft=lambda v,l: l*np.tanh(v/l)
r=soft(r,.95); m=lim-np.abs(np.radians(r))*360; x=m*np.tanh(x/m); y=m*np.tanh(y/m)
blur=1.5*np.exp(-((t-25.05)/.16)**2)+.7*np.exp(-((t-25.5)/.13)**2)+1.1*np.exp(-(t/.14)**2)+.9*np.exp(-((t-HO-.45)/.16)**2)
ex=1-.06*np.exp(-((t-25.0)/.22)**2)*(t>24.7)-.3*np.exp(-((t-HO)/.07)**2)+nz(.1,.5,.006)*(t<HO)
c=cv2.VideoCapture('src3.mp4'); base=['ffmpeg','-nostdin','-v','error','-y']
a='street3.wav'; o=f'/home/user/ganesha_newyear_%s_{OUT}.mp4'
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{U}x{U}','-r','24','-i','-','-i',a,'-filter_complex','[0:v]split[p][q];[p]scale=720:720:flags=lanczos,format=yuv420p[a];[q]scale=640:640:flags=lanczos,format=yuv420p[b]','-map','[a]','-map','1:a','-c:v','libx264','-crf','17','-preset','fast','-c:a','aac','-b:a','160k','-movflags','+faststart',o%'square_720','-map','[b]','-map','1:a','-c:v','libx264','-crf','21','-maxrate','2200k','-bufsize','4400k','-preset','fast','-c:a','aac','-b:a','112k','-movflags','+faststart',o%'circle_640'],stdin=subprocess.PIPE)
S=U/720; n=0; sub=4
def M(i):
    i0=int(min(i,N-1)); i1=min(i0+1,N-1); w=min(i,N-1)-i0; L=lambda v:v[i0]*(1-w)+v[i1]*w
    A=cv2.getRotationMatrix2D((360,360),L(r),(Zt[i0]+max(0,z[i0]))*S); A[0,2]+=U/2-360+L(x)*S; A[1,2]+=U/2-360+L(y)*S; return A
while n<N:
    ok,f=c.read()
    if not ok: break
    v=np.hypot(*(np.gradient(q)[n] for q in(x,y)))
    if v>1.6: g=np.mean([cv2.warpAffine(f,M(n+k*.5/sub),(U,U),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32) for k in range(sub)],0)   # motion blur of a half-open shutter
    else: g=cv2.warpAffine(f,M(n),(U,U),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    if blur[n]>.12: g=cv2.GaussianBlur(g,(0,0),blur[n]*S)
    h=n-558-157                                   # the hand-over: melt the palm into the arm with a fast swing instead of a jump
    if h==-1: palm=cv2.GaussianBlur(g,(0,0),14)
    if -5<=h<=7:
        w=int(150*(1-abs(h-.5)/8))|1; g=cv2.blur(g,(w,max(1,w//5)))
    if 0<=h<=3: k=(.62,.42,.22,.08)[h]; g=g*(1-k)+palm*k
    p.stdin.write(np.clip(g*ex[n],0,255).astype(np.uint8).tobytes()); n+=1
p.stdin.close(); p.wait(); print('frames',n,'max shift',round(np.abs(x).max(),1),round(np.abs(y).max(),1),'rot',round(np.abs(r).max(),2),'step',round(float(np.sqrt((np.diff(x)**2+np.diff(y)**2).mean())),2))
