# python digitacao.py rodadas saida.jsonl : CPU e ciclos por letra digitada na busca, sem o consumo parado
import sys
from comum import *
def run(k,n,out):
    p=P[k]; stop(); time.sleep(1); sh(f'am start -W -n {p}/.MainActivity'); time.sleep(6); front(p)
    tap(648,1330); time.sleep(1); tap(360,1450); time.sleep(1.5); tap(380,235); time.sleep(1.5); front(p); pid=sh(f'pidof {p}').split()[0]
    a=sample(pid); time.sleep(2); b=sample(pid); idle=diff(a,b,pid); s0=idle.pop('s')
    for w in WORDS[n%5:]+WORDS[:n%5]:
        a=sample(pid); sh(' ; '.join(f'input text {"%s" if c==" " else c}' for c in w)); time.sleep(.25)
        b=sample(pid); front(p); d=diff(a,b,pid); s=d.pop('s')
        add(out,dict(app=k,rodada=n,texto=w,ritmo_ms=s*1000/len(w),**{q:(v-idle[q]/s0*s)/len(w) for q,v in d.items()}))
        time.sleep(1.5)
        if n==0 and w==WORDS[0]: shot(f'{out}.{k}.png')
        sh('input keyevent '+' '.join(['67']*len(w))); time.sleep(1)
    stop()
for n in range(int(sys.argv[1])):
    for k in (['blood','rn'] if n%2==0 else ['rn','blood']): run(k,n,sys.argv[2]); print(n,k,temp(),flush=True)
