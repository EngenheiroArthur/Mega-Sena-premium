"""Roda no projeto. volta.py <concurso> <nome da subpasta> <saida do "vigia_pc.py ler"> <pasta de saida>
Monta os documentos do painel para um bolao que so existe na pasta. As partes vao primeiro; o documento, por ultimo.
Gravar com db_write_files SEM ifVersion: se ja existir, o banco recusa, e fica como esta."""
import sys, json, os, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from codec import decodifica
c,nome,f,o=int(sys.argv[1]),sys.argv[2].replace('\\','/').rstrip('/').split('/')[-1],sys.argv[3],sys.argv[4]
P=json.load(open(f,encoding='utf-8')); js=decodifica(P); n='pasta-'+P['sha'][:8]; t=''.join('%02d'*6%j for j in js); assert len(t)==12*P['n']
d=dict(concurso=c,numero=n,cliente=nome,origem='pasta',quantidade=P['n'],escolhidas=P['E'],em=int(time.time()*1000)); os.makedirs(o,exist_ok=True); g=[]
if len(t)<=180000: d['jogos']=t
else:
    q=[t[i:i+180000] for i in range(0,len(t),180000)]; d['partes']=len(q); g=[(f'boloes-partes/{c}-{n}.{i}',{'t':x}) for i,x in enumerate(q)]
for p,x in g+[(f'boloes/{c}-{n}',d)]:
    a=os.path.join(o,p.replace('/','_')+'.json'); json.dump(x,open(a,'w'),ensure_ascii=False); print(p,a)
