# python telas.py rodadas saida.jsonl : CPU, ciclos, quadros e memoria em cada tela
import sys
from comum import *
def vsync(p):
    t=set(); k=None
    for l in sh(f'dumpsys gfxinfo {p} framestats').splitlines():
        c=l.strip().split(',')
        if 'IntendedVsync' in c: k=c.index('IntendedVsync')
        elif k is not None and len(c)>k and c[0].isdigit(): t.add(int(c[k]))
    t=sorted(t); return (len(t)-1)*1e9/(t[-1]-t[0]) if len(t)>2 else 0
def measure(p,pid,secs,act=None):
    front(p); sh(f'dumpsys gfxinfo {p} reset'); a=sample(pid); t=time.time()
    while time.time()-t<secs:
        if act: act()
        else: time.sleep(.1)
    b=sample(pid); g=sh(f'dumpsys gfxinfo {p}'); fps=vsync(p); front(p); d=diff(a,b,pid); s=d.pop('s')
    r={k.replace('_ms','_pct').replace('_mc','_mhz'):v/s/(10 if k.endswith('ms') else 1) for k,v in d.items()}
    return dict(fps=fps,jank=float(re.search(r'Janky frames: \d+ \(([\d.]+)%',g)[1]),**r)
def run(k,n,out):
    p=P[k]; stop(); time.sleep(1); sh(f'am start -W -n {p}/.MainActivity'); time.sleep(7); front(p); pid=sh(f'pidof {p}').split()[0]
    if k=='rnjs': sh('input swipe 150 120 150 120 900'); time.sleep(1)
    rec=lambda c,r: add(out,dict(app=k,rodada=n,cena=c,**r))
    rec('home',measure(p,pid,5))
    rec('rolando',measure(p,pid,6,lambda: sh('input swipe 360 1100 360 350 250; input swipe 360 350 360 1100 250'))); time.sleep(1)
    tap(250,1332); time.sleep(2); tap(214,1408); time.sleep(2.5)   # abre o player e volta a musica ao inicio
    rec('video',measure(p,pid,6))
    tap(330,290); time.sleep(2); rec('vinil',measure(p,pid,6))
    rec('memoria',dict(mb=int(re.search(r'TOTAL PSS:\s+(\d+)',sh(f'dumpsys meminfo {p}'))[1])/1024))
    if n==0: shot(f'{out}.{k}.png')
    stop()
ks=['blood','rn','rnjs']
for n in range(int(sys.argv[1])):
    for k in ks[n%3:]+ks[:n%3]: run(k,n,sys.argv[2]); print(n,k,temp(),flush=True)
