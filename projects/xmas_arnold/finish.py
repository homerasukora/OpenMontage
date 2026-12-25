"""Telegram video note: clean voice laid over the Wan clip, phone-in-a-room sound, 1080 master + 640 note, QA sheet with the circle mask."""
import os, sys, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt
D=os.path.dirname(os.path.abspath(__file__)); SR=48000; run=lambda *c: subprocess.run(c,check=True)
def room(v):
    rng=np.random.default_rng(5); n=int(.38*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/(.075*SR)); ir[:int(.006*SR)]=0
    ir=sosfilt(butter(2,[250,5200],'band',fs=SR,output='sos'),ir); ir/=np.sqrt((ir**2).sum())
    wet=fftconvolve(v,ir)[:len(v)]; x=v+wet*.17
    x=sosfilt(butter(2,120,'high',fs=SR,output='sos'),x); x=sosfilt(butter(2,9500,'low',fs=SR,output='sos'),x)
    tone=sosfilt(butter(1,700,'low',fs=SR,output='sos'),rng.standard_normal(len(v))); tone*=10**(-56/20)/np.sqrt((tone**2).mean()); return x+tone
def loud(src,dst):
    j=subprocess.run(['ffmpeg','-nostdin','-i',src,'-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; m=json.loads(j[j.rindex('{'):j.rindex('}')+1])
    run('ffmpeg','-nostdin','-v','error','-y','-i',src,'-af',f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",'-ar',str(SR),dst)
if len(sys.argv)>1 and sys.argv[1]=='test':
    v,_=sf.read(f'{D}/vo/p01.wav',dtype='float32'); sf.write(f'{D}/room_t.wav',room(v),SR); loud(f'{D}/room_t.wav',f'{D}/room_test.wav'); print('sound ok'); sys.exit()
from faster_whisper import WhisperModel
_m=WhisperModel('small.en',device='cpu',compute_type='int8')
def asr(p):
    a,sr=sf.read(p,dtype='float32'); s,_=_m.transcribe(resample_poly(a,16000,sr).astype(np.float32),word_timestamps=True,beam_size=5); return [dict(w=w.word.strip(),s=round(w.start,3),e=round(w.end,3)) for g in s for w in g.words]
for d in ('asr','casr'): os.makedirs(f'{D}/{d}',exist_ok=True)
run('ffmpeg','-nostdin','-v','error','-y','-i',f'{D}/wan/p01.mp4','-vn','-ac','1','-ar','48000',f'{D}/casr/p01.wav')
A,C=asr(f'{D}/vo/p01.wav'),asr(f'{D}/casr/p01.wav'); json.dump(A,open(f'{D}/asr/p01.json','w')); json.dump(C,open(f'{D}/casr/p01.json','w')); print('clip says:',' '.join(x['w'] for x in C))
run(sys.executable,'/home/user/OpenMontage/tools/ganesha_affiliate/place_voice.py',D,'01')
