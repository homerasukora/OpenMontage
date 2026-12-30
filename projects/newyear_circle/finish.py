import numpy as np, soundfile as sf, subprocess
from scipy.signal import butter,sosfilt
SR=48000; rd=lambda p: sf.read(p,dtype='float32')[0]
v,C,X=rd('vo_fit.wav'),rd('muse1.wav'),rd('ext.wav'); N=33*SR; v=v[:N]; rng=np.random.default_rng(3)
am=np.zeros(N,np.float32); j=np.concatenate([C[:28*SR],X[:5*SR]]); j=j[:N]
rms=lambda x:np.sqrt((x**2).mean())
a=int(26.85*SR); tail=j[a:].copy(); am[a:a+len(tail)]+=tail            # real laugh + fireworks of the clip
fw=X[int(1.9*SR):int(4.9*SR)]; f=np.concatenate([fw,fw[::-1]])[:int(3.7*SR)].copy(); m=int(.25*SR); f[:m]*=np.linspace(0,1,m); f[-m:]*=np.linspace(1,0,m); am[int(23.4*SR):int(23.4*SR)+len(f)]+=f*.6
seam=28*SR; k=240
am*=.045/max(rms(tail),1e-6)
e=np.sqrt(np.convolve(v**2,np.ones(4800)/4800,'same')); am*=1-.45*np.clip(e/.06,0,1)
d=int(.031*SR); echo=np.r_[np.zeros(d),v[:-d]]*.10; x=v+sosfilt(butter(1,2500,'low',fs=SR,output='sos'),echo)
x=x+am; x=sosfilt(butter(2,130,'high',fs=SR,output='sos'),x); x=sosfilt(butter(2,8000,'low',fs=SR,output='sos'),x)
t=sosfilt(butter(1,600,'low',fs=SR,output='sos'),rng.standard_normal(N)); x+=t*10**(-54/20)/rms(t); n=int(.35*SR); x[-n:]*=np.linspace(1,0,n)
sf.write('mix0.wav',x.astype(np.float32),SR)
r=lambda *c:subprocess.run(c,check=True)
r('ffmpeg','-nostdin','-v','error','-y','-i','mix0.wav','-af','acompressor=threshold=0.1:ratio=3:attack=6:release=120,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000','mix.wav')
r('ffmpeg','-nostdin','-v','error','-y','-i','muse1.mp4','-i','ext.mp4','-i','mix.wav','-filter_complex','[0:v]setpts=PTS-STARTPTS,fps=24[a];[1:v]setpts=PTS-STARTPTS,fps=24[b];[a][b]concat=n=2:v=1,split[p][q];[q]scale=640:640:flags=lanczos[s]','-map','[p]','-map','2:a','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','/home/user/ganesha_newyear_square_720.mp4','-map','[s]','-map','2:a','-c:v','libx264','-crf','21','-maxrate','2200k','-bufsize','4400k','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-shortest','-movflags','+faststart','/home/user/ganesha_newyear_circle_640.mp4')
