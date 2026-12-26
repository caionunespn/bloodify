import json,statistics as st,random
L=lambda f:[json.loads(l) for l in open(f)]
med=lambda x:st.median(x); random.seed(1)
def f(x): return f'{med(x):.1f} [{min(x):.1f}-{max(x):.1f}] n={len(x)}'
def ratio(a,b):
    r=sorted(med(random.choices(b,k=len(b)))/med(random.choices(a,k=len(a))) for _ in range(4000)); return f'{med(b)/med(a):.2f}x IC95 {r[100]:.2f}-{r[3899]:.2f}'
d=L('digitacao.jsonl'); W=['caetano veloso','aguas de marco','samba da bencao','construcao','alvorda']
for q in('code_ms','ui_ms','render_ms','all_ms','code_mc','all_mc'):
    a,b=[[r[q] for r in d if r['app']==k] for k in('blood','rn')]; print(q,f(a),'|',f(b),ratio(a,b))
for w in W:
    a,b=[[r['code_ms'] for r in d if r['app']==k and r['texto']==w] for k in('blood','rn')]; print(w,f(a),'|',f(b),ratio(a,b))
e=L('espera.jsonl')
a,b=[[r['ms'] for r in e if r['app']==k and r['tipo']=='abrir'] for k in('blood','rn')]; print('abrir',f(a),'|',f(b),ratio(a,b))
for w in W+[None]:
    a,b=[[v for r in e if r['app']==k and r['tipo']=='letra' and w in(None,r['texto']) for v in r['ms'] if v is not None] for k in('blood','rn')]; print('espera',w,f(a),'|',f(b),ratio(a,b))
t=L('telas.jsonl')
for c in('home','rolando','video','vinil'):
    for k in('blood','rn','rnjs'):
        g=lambda q:f([r[q] for r in t if r['app']==k and r['cena']==c]); print(c,k,'all',g('all_pct'),'code',g('code_pct'),'ui',g('ui_pct'),'rend',g('render_pct'),'fps',g('fps'),'jank',g('jank'),'mhz',g('all_mhz'))
for k in('blood','rn','rnjs'): print('mem',k,f([r['mb'] for r in t if r['app']==k and r['cena']=='memoria']))
