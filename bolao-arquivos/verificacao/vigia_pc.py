"""Roda no PC Arthur, ao lado do gerar_arquivos.py. Nunca troca nem apaga arquivo da pasta do dia.
  vigia_pc.py estado               -> o proximo concurso e os bolões da Mega que estao nas pastas (so leitura)
  vigia_pc.py ler <caminho.txt>    -> os jogos de um TXT, em texto curto
  vigia_pc.py gerar <pedido.json>  -> os quatro arquivos de um bolao novo do painel
--raiz troca a pasta RESULTADOS e --concurso troca o concurso: so para teste."""
import sys, os, re, json, glob, argparse, datetime as D, subprocess, tempfile, shutil, urllib.request
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from codec import norm, sha, codifica, decodifica
p=argparse.ArgumentParser(); p.add_argument('acao'); p.add_argument('alvo',nargs='?'); p.add_argument('--raiz'); p.add_argument('--concurso',type=json.loads); p.add_argument('--agora'); a=p.parse_args()
MES='Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split()
# sorteio: terca e quinta 21h, domingo 11h (CAIXA, desde julho/2026); data fora do comum entra aqui
ESPECIAL={3100:dict(pasta='2026-12-31',hora='11h',tema='virada',titulo='Mega da Virada',premio='R$ 1 bilhão')}
LIVRO=os.path.join(AQUI,'entregues.json' if not a.raiz else 'entregues-teste.json')
def raiz():
    if a.raiz: return a.raiz
    r=os.path.join(os.path.expanduser('~'),'iCloudDrive','Lotérica','RESULTADOS')
    if not os.path.isdir(r): sys.exit('ERRO: nao achei a pasta RESULTADOS')
    return r
def dia(d): return os.path.join(raiz(),str(d.year),MES[d.month-1],d.strftime('%d-%m'))
def data(s): return D.datetime.strptime(s,'%d/%m/%Y').date()
def dinheiro(v):
    if not v: return ''
    if v>=1e9: t=f'{v/1e9:.1f}'.replace('.',',').replace(',0',''); return f'R$ {t} '+('bilhão' if v<2e9 else 'bilhões')
    t=f'{v/1e6:.1f}'.replace('.',',').replace(',0',''); return f'R$ {t} '+('milhão' if v<2e6 else 'milhões')
def proximo():
    d=a.concurso
    if not d:
        q=urllib.request.Request('https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena',headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'})
        d=json.load(urllib.request.urlopen(q,timeout=20))
    n=int(d['numeroConcursoProximo']); e=ESPECIAL.get(n,{}); s=data(d['dataProximoConcurso']); h=e.get('hora') or ('11h' if s.weekday()==6 else '21h')
    fim=D.datetime.combine(s,D.time(int(h[:-1]))); agora=D.datetime.fromisoformat(a.agora) if a.agora else D.datetime.now()
    return dict(concurso=n,data=s.strftime('%d/%m/%Y'),hora=h,tema=e.get('tema','normal'),titulo=e.get('titulo') or ('Mega-Sena Acumulada' if d.get('acumulado') else 'Mega-Sena'),
      premio=e.get('premio') or dinheiro(d.get('valorEstimadoProximoConcurso')),preco=6,pasta=e.get('pasta') or s.isoformat(),anterior=data(d['dataApuracao']).isoformat(),aberto=agora<fim)
def le(f):
    js=[]
    for l in open(f,encoding='utf-8-sig',errors='replace'):
        if not l.strip() or l.startswith('//'): continue
        x=re.findall(r'\d+',l)
        if len(x)!=6 or re.search(r'[A-Za-z]',l): return None
        js.append(x)
    try: return norm(js) or None
    except ValueError: return None
def pastas(c):
    s=data(c['data']); d=D.date.fromisoformat(c['anterior'])+D.timedelta(1); r=[]
    while d<=s:
        if os.path.isdir(dia(d)): r.append(dia(d))
        d+=D.timedelta(1)
    return r
def achados(c):
    r=[]; duvida=[]
    for q in pastas(c):
        for t,_,fs in os.walk(q):
            rel=os.path.relpath(t,q)
            if 'mega' not in rel.lower() and not any('mega' in f.lower() for f in fs): continue
            tem=False; plan=[]
            for f in fs:
                b=f.lower(); mega='mega' in rel.lower() or 'mega' in b
                if not mega or f.startswith('~$') or b.startswith(('mensagem','resumo')): continue
                if b.endswith('.txt'):
                    js=le(os.path.join(t,f))
                    if js: tem=True; r.append(dict(arq=os.path.join(t,f),sub='' if rel=='.' else rel,n=len(js),sha=sha(js)))
                    else: duvida.append(os.path.join(t,f))
                elif b.endswith(('.xlsx','.xls','.csv')) and 'resultado' not in b: plan.append(os.path.join(t,f))
            if plan and not tem: duvida+=plan
    return r,duvida
livro=json.load(open(LIVRO,encoding='utf-8')) if os.path.exists(LIVRO) else []
if a.acao=='estado':
    c=proximo(); r,du=achados(c); print(json.dumps(dict(proximo=c,pasta=r,duvida=du,entregues=livro),ensure_ascii=False))
elif a.acao=='ler':
    js=le(a.alvo); print(json.dumps(codifica(js))) if js else sys.exit('ERRO: nao e lista de jogos da Mega')
elif a.acao=='gerar':
    P=json.load(open(a.alvo,encoding='utf-8')); c=proximo(); js=decodifica(P['jogos']); s=P['jogos']['sha']
    if P['concurso']!=c['concurso']: sys.exit(f"PAREI: o proximo concurso e {c['concurso']}")
    if not c['aberto']: sys.exit('PAREI: o sorteio ja passou')
    if any(x['id']==P['id'] or x['sha']==s for x in livro): print('JA ENTREGUE'); sys.exit()
    ja=[x['arq'] for x in achados(c)[0] if x['sha']==s]
    if ja: print('JA NA PASTA:',ja[0]); sys.exit()
    obs=re.sub(r'\s+',' ',re.sub(r'[<>:"/\\|?*\x00-\x1f]',' ',P.get('observacao') or '')).strip(' .-')[:40].strip(' .-')
    fim=os.path.join(dia(D.date.fromisoformat(c['pasta'])),'Bolão da Mega Sena'); n=int(P['numero'])
    # o primeiro do dia, sem observacao, vai direto na pasta; do segundo em diante, ou com observacao, em subpasta com o numero
    sub=n>1 or bool(obs) or any(re.match(r'jogos mega',f.lower()) for f in (os.listdir(fim) if os.path.isdir(fim) else []))
    with tempfile.TemporaryDirectory() as t:
        d=os.path.join(t,'d.json'); j=os.path.join(t,'j.txt'); o=os.path.join(t,'o')
        json.dump({k:c[k] for k in ('tema','titulo','concurso','data','hora','premio','preco')},open(d,'w',encoding='utf-8'),ensure_ascii=False)
        open(j,'w').write(''.join('%02d %02d %02d %02d %02d %02d\n'%x for x in js))
        cmd=[sys.executable,'-X','utf8',os.path.join(AQUI,'gerar_arquivos.py'),d,j,o]+(['--bolao',str(n),'--pasta',obs] if sub else [])
        subprocess.run(cmd,check=True,stdout=subprocess.DEVNULL)
        novos=[os.path.join(x,f) for x,_,fs in os.walk(o) for f in fs]; dest=[os.path.join(fim,os.path.relpath(f,o)) for f in novos]
        if len(novos)!=4: sys.exit(f'PAREI: sairam {len(novos)} arquivos, eram 4')
        ex=[f for f in dest if os.path.exists(f)]
        if ex: sys.exit('PAREI, ja existe: '+ex[0])
        for f,g in zip(novos,dest):
            os.makedirs(os.path.dirname(g),exist_ok=True)
            with open(f,'rb') as x, open(g,'xb') as y: shutil.copyfileobj(x,y)
            if open(f,'rb').read()!=open(g,'rb').read(): sys.exit('ERRO na copia: '+g)
    livro.append(dict(id=P['id'],sha=s,n=len(js),pasta=os.path.dirname(dest[0]),em=D.datetime.now().isoformat(timespec='minutes')))
    json.dump(livro,open(LIVRO,'w',encoding='utf-8'),ensure_ascii=False,indent=1); print('GRAVADO',*dest,sep='\n')
else: sys.exit('acao desconhecida')
