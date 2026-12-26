# python espera.py rodadas saida.jsonl : grava a tela e mede, quadro a quadro, da letra no campo ate a lista mudar, e do toque no icone ate a Home
import sys,numpy as np
from comum import *
def record(name,secs,act):
    f=f'/sdcard/cap_{name}.mp4'; r=subprocess.Popen(['adb',*(['-s',S] if S else []),'shell',f'screenrecord --bit-rate 16000000 --time-limit {secs} {f}']); time.sleep(1.3); act(); r.wait()
    subprocess.run(['adb',*(['-s',S] if S else []),'pull',f,f'{name}.mp4'],capture_output=True); sh(f'rm {f}')
def frames(name,x,y,w,h):
    pts=[float(l) for l in subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','frame=pts_time','-of','csv=p=0',f'{name}.mp4'],capture_output=True,text=True).stdout.replace(',','').split()]
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'{name}.mp4','-vf',f'crop={w}:{h}:{x}:{y},format=gray','-fps_mode','passthrough','-f','rawvideo','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.uint8).reshape(-1,h,w).astype(np.int16); n=min(len(pts),len(a)); return np.array(pts[:n]),a[:n]
def changes(a,limit,share): return [0]+[int((np.abs(a[i]-a[i-1])>limit).sum()>share) for i in range(1,len(a))]
def typing(k,n,w,out):
    name=f'v_{k}_{n}'
    record(name,int(len(w)*.42+3),lambda: sh('; '.join(f'input text {"%s" if c==" " else c}; sleep 0.2' for c in w)))
    t,field=frames(name,100,212,440,46); _,rest=frames(name,20,60,680,860)
    # lista = tudo menos a linha do campo; uma letra nova muda bem mais que o cursor piscando
    rest=np.concatenate([rest[:,:140],rest[:,330:]],1)
    ink=(field<60).sum((1,2)); fi=[i for i in range(1,len(t)) if abs(int(ink[i])-int(ink[i-1]))>25]
    li=[i for i,c in enumerate(changes(rest,40,25)) if c]
    keys=[]
    for i in fi:
        if not keys or t[i]-t[keys[-1]]>.15: keys.append(i)
    got=[]
    for a,i in enumerate(keys):
        end=t[keys[a+1]] if a+1<len(keys) else t[i]+.4
        z=[j for j in li if t[i]-.001<=t[j]<end]
        got.append(round((t[z[0]]-t[i])*1000,1) if z else None)
    add(out,dict(app=k,rodada=n,tipo='letra',texto=w,letras=len(keys),ritmo=round(float(np.median(np.diff(t[keys])))*1000),ms=got))
def opening(k,n,out):
    name=f'a_{k}_{n}'; p=P[k]; stop(); sh('input keyevent 3'); time.sleep(1.5)
    record(name,6,lambda: sh(f'am start -n {p}/.MainActivity'))
    t,a=frames(name,40,60,640,950); c=changes(a[:,450:],30,3000); s=c.index(1); a=a[:,:700]; end=a[-1]  # o inicio ignora a area do widget
    ok=[(np.abs(f-end)>40).mean() for f in a]; h=next(i for i in range(s,len(t)) if ok[i]<.02)
    add(out,dict(app=k,rodada=n,tipo='abrir',ms=round((t[h]-t[s])*1000,1)))
def run(k,n,out):
    p=P[k]; opening(k,n,out); time.sleep(2); front(p)
    tap(648,1330); time.sleep(1); tap(360,1450); time.sleep(1.5); tap(380,235); time.sleep(1.5); front(p)
    typing(k,n,WORDS[n%5],out); front(p); stop()
if __name__=='__main__':
    for n in range(int(sys.argv[1])):
        for k in (['blood','rn'] if n%2==0 else ['rn','blood']): run(k,n,sys.argv[2]); print(n,k,temp(),flush=True)
