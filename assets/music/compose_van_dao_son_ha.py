import numpy as np, wave, subprocess
from pathlib import Path
sr=32000; beat=.8; length=64*beat; n=int((length+3)*sr); out=np.zeros((n,2)); rng=np.random.default_rng(61326)
def note(m,start,dur,amp,kind,pan):
 t=np.arange(int(dur*sr))/sr; f=440*2**((m-69)/12)
 if kind=='flute':
  p=2*np.pi*f*t+.12*np.sin(2*np.pi*5*t); env=np.minimum(t/.12,1)*np.minimum((dur-t)/.22,1); y=(np.sin(p)+.18*np.sin(2*p)+.065*np.sin(3*p))*env*(.9+.1*np.sin(2*np.pi*4*t))
 else:
  y=sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*(1.5+k*.65)) for k,a in [(1,1),(2,.42),(3,.22),(4,.1),(5,.06)])*np.minimum(t/.012,1)*np.minimum((dur-t)/.1,1)
 y*=amp; i=int(start*sr); out[i:i+len(y),0]+=y*np.sqrt((1-pan)/2);out[i:i+len(y),1]+=y*np.sqrt((1+pan)/2)
phrases=[[74,76,79,81,79,76,74],[69,74,76,79,76,74,69],[71,74,79,81,83,81,79],[76,74,71,69,74,76,74],[74,79,81,83,81,79,76],[69,71,74,76,79,76,74],[71,76,79,81,79,74,71],[76,74,69,71,74,69,74]]
for b,phrase in enumerate(phrases):
 base=b*8*beat; starts=[0,1,2,3.5,4.5,5.5,6.5]; ds=[.88,.88,1.35,.88,.88,.88,1.45]
 for m,s,d in zip(phrase,starts,ds): note(m,base+s*beat,d*beat,.13,'flute',-.18)
 root=[50,45,47,50,55,45,47,50][b]
 for j,offset in enumerate([0,.5,1.5,2.5,3.5,4,5,6,7]): note(root+[0,12,19,24,19,12,24,19,12][j],base+offset*beat,1.8,.082 if j else .13,'pluck',.33)
 for j in [0,4]:note(root-12,base+j*beat,2.7,.055,'pluck',0)
# stereo room reflections
for delay,amp in [(.13,.16),(.29,.12),(.47,.075)]:
 k=int(delay*sr);out[k:]+=out[:-k,::-1]*amp
fade=int(.7*sr);out[:fade]*=np.linspace(0,1,fade)[:,None];out[-sr:]*=np.linspace(1,0,sr)[:,None];out*=.73/max(abs(out).max(),.73)
with wave.open('/tmp/tienmon_music.wav','wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((out*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/tienmon_music.wav','-codec:a','libmp3lame','-b:a','128k','-metadata','title=Van Dao Son Ha','-metadata','comment=Original synthesized composition; no third-party samples','music2.mp3'],check=True)
