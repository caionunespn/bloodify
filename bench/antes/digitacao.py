# python type.py rodadas saida.jsonl : custo de cada letra digitada na busca, medido por fora, igual nos dois apps
import subprocess,sys,time,json,statistics as st
B,R='com.example.bloodify','com.example.bloodifyrn'
WORDS=['construcao','caetano veloso','aguas de marco','samba da bencao','alvorda']
def sh(c): return subprocess.run(['adb','-s','R9QYA05XX0X','shell',c],capture_output=True,timeout=60).stdout.decode('utf8','replace')
def front(p):
    if f' {p}/' not in sh('dumpsys window | grep mCurrentFocus'): raise SystemExit(f'{p} saiu da frente, teste parado')
def ns(pid):
    # tempo de CPU em ns da thread do app e do processo todo
    o=sh(f'for t in /proc/{pid}/task/*; do echo "$(cat $t/comm) $(cat $t/schedstat)"; done').splitlines(); js=al=0
    for l in o:
        q=l.rsplit(' ',3)
        if len(q)<4 or not q[1].isdigit(): continue
        al+=int(q[1]); js+=int(q[1]) if q[0].startswith('mqt_v_js') else 0
    return js,al
def run(k,n,out):
    p=B if k=='blood' else R; sh(f'am force-stop {p}'); sh(f'am start -W -n {p}/.MainActivity'); time.sleep(7); front(p)
    sh('input tap 648 1330'); time.sleep(1)            # pausa a musica
    sh('input tap 360 1450'); time.sleep(1.5)          # aba Search
    y=235 if k=='blood' else 235
    sh(f'input tap 380 {y}'); time.sleep(1.5); front(p); pid=sh(f'pidof {p}').split()[0]
    if n==0: sh('input text construcao'); time.sleep(3); open(f'{out}.{k}.png','wb').write(subprocess.run(['adb','-s','R9QYA05XX0X','exec-out','screencap','-p'],capture_output=True).stdout); sh('input keyevent '+' '.join(['67']*10)); time.sleep(2)
    i0=ns(pid); time.sleep(2); i1=ns(pid); idle=[(b-a)/2e9 for a,b in zip(i0,i1)]
    for w in WORDS:
        a=ns(pid); t=time.time()
        sh(' ; '.join(f'input text {"%s" if c==" " else c}' for c in w)); time.sleep(.25)
        b=ns(pid); d=time.time()-t; front(p)
        js,al=[(y-x)/1e6/len(w)-i*d*1000/len(w) for x,y,i in zip(a,b,idle)]
        open(out,'a').write(json.dumps(dict(app=k,rodada=n,texto=w,js_ms=js,cpu_ms=al,ritmo_ms=d*1000/len(w)))+'\n')
        time.sleep(2.5); sh('input keyevent '+' '.join(['67']*len(w))); time.sleep(1.5)
    sh(f'am force-stop {p}')
if __name__=='__main__':
    for n in range(int(sys.argv[1])):
        for k in (['blood','rn'] if n%2==0 else ['rn','blood']): run(k,n,sys.argv[2]); print(n,k,'ok',flush=True)
    r=[json.loads(l) for l in open(sys.argv[2])]
    for w in WORDS+[None]:
        for k in ('blood','rn'):
            x=[q for q in r if q['app']==k and w in (None,q['texto'])]
            print(w or 'TUDO',k,*(f"{m} {st.median(q[m] for q in x):.1f} [{min(q[m] for q in x):.1f}-{max(q[m] for q in x):.1f}]" for m in ('js_ms','cpu_ms','ritmo_ms')))
