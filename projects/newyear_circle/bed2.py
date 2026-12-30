import numpy as np, soundfile as sf
SR=48000; rd=lambda p: sf.read(p,dtype='float32')[0]; A,S=rd('arn.wav'),rd('siya.wav'); lev=lambda x:np.sqrt((x[np.abs(x)>.02]**2).mean()); a=.11/lev(A); s=.11/lev(S)
o=np.zeros(12*SR,np.float32)
def put(y,t,g): i=int(t*SR); o[i:i+len(y)]+=y*g
put(S[int(7.6*SR):int(10.75*SR)],.25,s); put(A[int(12.2*SR):],6.6,a*.8); put(S[int(11.4*SR):],6.62,s*.8); sf.write('bed2.wav',np.tanh(o/.9)*.9,SR)
