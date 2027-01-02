import sys,json,subprocess,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small.en',compute_type='int8',cpu_threads=1)
for p in sys.argv[1:]:
    for a,b in(('vo','asr'),('wan','casr')):
        f=f'aff/{a}/p{p}.'+('wav' if a=='vo' else 'mp4'); a=np.frombuffer(subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',f,'-vn','-ac','1','-ar','16000','-f','f32le','-']),np.float32); s,_=m.transcribe(a,word_timestamps=True,beam_size=3)
        json.dump([dict(w=w.word.strip(),s=round(w.start,3),e=round(w.end,3)) for g in s for w in g.words],open(f'aff/{b}/p{p}.json','w'))
