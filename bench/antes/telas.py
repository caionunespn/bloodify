# python bench.py rodadas saida.jsonl
import subprocess,sys,time,re,json
B,R='com.example.bloodify','com.example.bloodifyrn'
def sh(c): return subprocess.run(['adb','-s','R9QYA05XX0X','shell',c],capture_output=True,timeout=40).stdout.decode('utf8','replace')
def tap(x,y): sh(f'input tap {x} {y}')
def front(p):
    if f' {p}/' not in sh('dumpsys window | grep mCurrentFocus'): raise SystemExit(f'{p} saiu da frente, teste parado')
def cpu(pid):
    o=sh(f'cat /proc/uptime; cat /proc/{pid}/stat; for t in /proc/{pid}/task/*; do n=$(cat $t/comm); case $n in mqt_v_js|RenderThread) echo "T $n $(cat $t/stat)";; esac; done').splitlines()
    ticks=lambda l:sum(map(int,l.rsplit(') ',1)[1].split()[11:13]))
    r={'up':float(o[0].split()[0]),'proc':ticks(o[1]),'main':sum(map(int,sh(f'cat /proc/{pid}/task/{pid}/stat').rsplit(') ',1)[1].split()[11:13]))}
    for l in o[2:]:
        k=l.split()[1]; r[k]=r.get(k,0)+ticks(l)
    return r
def vsync(p):
    # intervalo real entre quadros: um por vsync, sem somar superficies
    t=set(); k=None
    for l in sh(f'dumpsys gfxinfo {p} framestats').splitlines():
        c=l.strip().split(',')
        if 'IntendedVsync' in c: k=c.index('IntendedVsync')
        elif k is not None and len(c)>k and c[0].isdigit(): t.add(int(c[k]))
    t=sorted(t); return (len(t)-1)*1e9/(t[-1]-t[0]) if len(t)>2 else 0
def measure(p,name,secs=6,act=None):
    front(p); pid=sh(f'pidof {p}').strip()
    sh('dumpsys SurfaceFlinger --timestats -clear -enable'); sh(f'dumpsys gfxinfo {p} reset'); a=cpu(pid); t=time.time()
    while time.time()-t<secs:
        if act: act()
        else: time.sleep(.1)
    b=cpu(pid); g=sh(f'dumpsys gfxinfo {p}'); st=sh('dumpsys SurfaceFlinger --timestats -dump'); sh('dumpsys SurfaceFlinger --timestats -disable'); front(p)
    d=b['up']-a['up']; real=vsync(p); frames=max([int(m[1]) for m in re.finditer(r'layerName = VRI-'+re.escape(p)+r'/.*?totalFrames = (\d+)',st,re.S)] or [0])
    q=lambda r:float(re.search(r,g)[1])
    return dict(cena=name,fps=real,cpu=(b['proc']-a['proc'])/d,ui=(b['main']-a['main'])/d,js=(b.get('mqt_v_js',0)-a.get('mqt_v_js',0))/d,render=(b.get('RenderThread',0)-a.get('RenderThread',0))/d,jank=q(r'Janky frames: \d+ \(([\d.]+)%'),p90=q(r'90th percentile: (\d+)ms'),p99=q(r'99th percentile: (\d+)ms'))
def run(kind,n,out):
    p=B if kind=='blood' else R
    starts=[]
    for _ in range(3):
        sh(f'am force-stop {p}'); time.sleep(1.5); starts.append(int(re.search(r'TotalTime: (\d+)',sh(f'am start -W -n {p}/.MainActivity'))[1])); time.sleep(2)
    time.sleep(5); front(p)
    if kind=='rn-quadros': tap(650,120); time.sleep(1)
    res=[dict(cena='abrir',ms=sorted(starts)[1])]
    res.append(measure(p,'home'))
    def scroll():
        sh('input swipe 360 1100 360 350 250; input swipe 360 350 360 1100 250')
    res.append(measure(p,'home rolando',7,scroll)); time.sleep(1)
    tap(250,1332); time.sleep(5); res.append(measure(p,'player video'))
    tap(330,290); time.sleep(2); res.append(measure(p,'player vinil'))
    res.append(dict(cena='memoria',mb=int(re.search(r'TOTAL PSS:\s+(\d+)',sh(f'dumpsys meminfo {p}'))[1])/1024))
    if n==0: open(out+f'.{kind}.png','wb').write(subprocess.run(['adb','-s','R9QYA05XX0X','exec-out','screencap','-p'],capture_output=True).stdout)
    for r in res: open(out,'a').write(json.dumps(dict(app=kind,rodada=n,**r))+'\n')
    sh(f'am force-stop {p}')
kinds=['blood','rn-nativo','rn-quadros']
for n in range(int(sys.argv[1])):
    for k in kinds[n%3:]+kinds[:n%3]: run(k,n,sys.argv[2]); print(n,k,'ok',sh('dumpsys battery | grep "^  temperature"').strip(),flush=True)
