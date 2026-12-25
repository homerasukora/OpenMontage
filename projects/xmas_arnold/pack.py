import sys, subprocess, soundfile as sf, numpy as np
sys.argv=[sys.argv[0],*sys.argv[1:]]; clip,voice,name=sys.argv[1:4]
src=open('finish.py').read().split("if len(sys.argv)>1 and sys.argv[1]=='test'")[0]; exec(compile(src,'finish.py','exec'),{'__file__':'/tmp/claude-0/s/164325057938/scratchpad/xmas/finish.py','__name__':'x'},g:={}) if False else None
ns={'__file__':'/tmp/claude-0/s/164325057938/scratchpad/xmas/finish.py'}; exec(src,ns)
v,_=sf.read(voice,dtype='float32'); x=ns['room'](v); f=int(.25*48000); x[-f:]*=np.linspace(1,0,f); sf.write('room_t.wav',x,48000); ns['loud']('room_t.wav',f'{name}.wav')
ps=[subprocess.Popen(['ffmpeg','-nostdin','-v','error','-y','-i',clip,'-i',f'{name}.wav','-map','0:v','-map','1:a','-vf',f'scale={s}:{s}:flags=lanczos,format=yuv420p','-c:v','libx264','-profile:v','high','-preset','medium','-crf',q,'-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',f'{name}_{s}.mp4']) for s,q in ((720,'17'),(640,'20'))]
[p.wait() for p in ps]
