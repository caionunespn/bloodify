import subprocess,time,re,json,os
S=os.environ.get('CELULAR',''); P={'blood':'com.example.bloodify','rn':'com.example.bloodifyrn','rnjs':'com.example.bloodifyrn'}
WORDS=['construcao','caetano veloso','aguas de marco','samba da bencao','alvorda']
def sh(c,t=60): return subprocess.run(['adb',*(['-s',S] if S else []),'shell',c],capture_output=True,timeout=t).stdout.decode('utf8','replace')
APPS='mCurrentFocus.*com.example.bloodify'
def tap(x,y):
    if not sh(f'dumpsys window | grep "{APPS}" && input tap {x} {y}').strip(): raise SystemExit('app fora da frente, toque cancelado')
def front(p):
    if f' {p}/' not in sh('dumpsys window | grep mCurrentFocus'): raise SystemExit(f'{p} saiu da frente, teste parado')
def stop():
    for p in set(P.values()): sh(f'am force-stop {p}')
def shot(f): open(f,'wb').write(subprocess.run(['adb',*(['-s',S] if S else []),'exec-out','screencap','-p'],capture_output=True).stdout)
def add(out,r): open(out,'a',encoding='utf8').write(json.dumps(r)+'\n')
def temp(): return int(re.search(r'\n  temperature: (\d+)',sh('dumpsys battery'))[1])/10
def sample(pid):
    # por thread: ns de CPU (schedstat) e ciclos (tempo em cada frequencia x a frequencia), o que desconta o clock
    o=sh(f'cat /proc/uptime; cd /proc/{pid}/task && grep "" */comm */schedstat */time_in_state').splitlines()
    r={'up':float(o[0].split()[0]),'t':{}}
    for l in o[1:]:
        f,_,v=l.partition(':'); k,_,f=f.partition('/'); q=v.split()
        if f=='comm': r['t'][k]=[v.strip(),0,0]
        elif k in r['t'] and f=='schedstat': r['t'][k][1]=int(q[0])
        elif k in r['t'] and len(q)==2 and q[0].isdigit(): r['t'][k][2]+=int(q[0])*int(q[1])/1e5  # kHz x 10 ms -> milhoes de ciclos
    return r
def diff(a,b,pid):
    d={x:0 for x in('code_ms','ui_ms','render_ms','all_ms','code_mc','ui_mc','render_mc','all_mc')}
    for k,(n,ns,mc) in b['t'].items():
        n0,ns0,mc0=a['t'].get(k,(n,0,0)); ms=(ns-ns0)/1e6; c=mc-mc0
        g='code' if n.startswith('mqt_v_js') else 'ui' if k==pid else 'render' if n=='RenderThread' else None
        for q in ([g] if g else [])+['all']: d[q+'_ms']+=ms; d[q+'_mc']+=c
    d['s']=b['up']-a['up']; return d
