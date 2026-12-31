"""Roda no projeto. compara.py <boloes do db_list> <estado do PC> <pasta de saida> [boloes-partes]
Diz o que falta: na pasta (grava ida-*.json, para o PC) e no painel (lista os TXT a ler)."""
import sys, json, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from codec import norm, sha, codifica
def linhas(f): return [json.loads(l) for l in open(f,encoding='utf-8') if l.strip()]
B,E,O=linhas(sys.argv[1]),json.load(open(sys.argv[2],encoding='utf-8')),sys.argv[3]; os.makedirs(O,exist_ok=True)
P={x['id']:x['data'] for x in linhas(sys.argv[4])} if len(sys.argv)>4 else {}
c=E['proximo']; painel={}; usados=[]
if not c['aberto']: print('NADA: o sorteio do',c['concurso'],'ja passou'); sys.exit()
for b in B:
    d=b['data']
    if d.get('concurso')!=c['concurso']: continue
    usados.append(int(d['numero'])); t=d.get('jogos')
    if t is None:
        try: t=''.join(P[f"{b['id']}.{i}"]['t'] for i in range(d['partes']))
        except KeyError: sys.exit(f"FALTA ler boloes-partes para {b['id']}")
    js=norm([[t[i+k:i+k+2] for k in range(0,12,2)] for i in range(0,len(t),12)])
    if len(t)!=12*d['quantidade'] or len(js)!=d['quantidade']: sys.exit(f"ERRO: {b['id']} com contagem diferente")
    painel[sha(js)]=(b['id'],d,js)
na={x['sha'] for x in E['pasta']}; ent={x['sha'] for x in E['entregues']}|set(); ide={x['id'] for x in E['entregues']}
ida=[(i,d,j) for s,(i,d,j) in painel.items() if s not in na and s not in ent and i not in ide]
for i,d,j in ida:
    json.dump(dict(id=i,concurso=d['concurso'],numero=d['numero'],observacao=d.get('observacao') or '',jogos=codifica(j)),open(os.path.join(O,f'ida-{i}.json'),'w'),ensure_ascii=True)
    print('IDA',i,d['quantidade'],'jogos ->',os.path.join(O,f'ida-{i}.json'))
vis=set()
for x in E['pasta']:
    if x['sha'] in painel or x['sha'] in vis: continue
    vis.add(x['sha']); print('VOLTA',x['n'],'jogos <-',x['arq'],'| numero livre',max(usados or [0])+len(vis))
for x in E['duvida']: print('DUVIDA',x)
if not ida and not vis: print('SEM NOVIDADE')
