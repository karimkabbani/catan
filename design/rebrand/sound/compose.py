# Builds composite effects from generated takes.
# usage: compose.py bell <strike.mp3> <out.mp3>            one bell strike, repeated 1.0 s later (city)
#        compose.py roll <roll.mp3> <fanfare.mp3> <out.mp3>  drum roll (1.45 s, 5 dB under), then the fanfare (win)
# Run process_sfx.py on the output afterwards to match the level of the sound it replaces.
import subprocess, numpy as np, sys
SR=44100
def dec(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(b,dtype=np.float32).copy()
def trim_start(x,db=-45):
    a=np.abs(x); i=np.argmax(a>10**(db/20)); return x[max(0,i-int(0.003*SR)):]
def mmax(x):
    w=int(0.4*SR); h=int(0.1*SR); return max(10*np.log10(np.mean(x[i:i+w]**2)+1e-12) for i in range(0,max(1,len(x)-w),h))
def enc(x,p):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','192k',p],input=x.astype(np.float32).tobytes(),check=True)
def fade_out(x,s):
    n=int(s*SR); x=x.copy(); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; return x
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='bell':   # one strike, repeated 1.0 s later
        src,dst=sys.argv[2:4]; x=trim_start(dec(src)); gap=int(1.0*SR); L=int(3.3*SR)
        y=np.zeros(L,np.float32); s=x[:L]; y[:len(s)]+=s; s2=x[:L-gap]*0.95; y[gap:gap+len(s2)]+=s2
        enc(fade_out(y,0.35),dst)
    if mode=='roll':   # drum roll, then a fanfare
        roll,fan,dst=sys.argv[2:5]; r=trim_start(dec(roll)); f=trim_start(dec(fan))
        r=r[:int(1.45*SR)]; r=fade_out(r,0.03)
        r*=10**((mmax(f)-5-mmax(r))/20)        # roll sits 5 dB under the fanfare's loudest moment
        enc(np.concatenate([r,f]),dst)
