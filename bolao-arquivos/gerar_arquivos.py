#!/usr/bin/env python3
"""Gera os arquivos do bolao da Mega-Sena (independentes da Lotofacil).
uso: gerar_arquivos.py dados.json jogos.txt pasta_saida [--bolao N] [--exemplo]
Com mais de um bolao no dia, use --bolao N para cada um (o primeiro e refeito com --bolao 1):
sai em pasta_saida/Bolao N, com o numero no nome dos arquivos, no cartao, na mensagem e na planilha.
Concurso, data, titulo, premio estimado (vazio = nao mostra) e tema (normal/virada) vem do dados.json.
--pasta "Familia X" acrescenta um nome so na subpasta ("Bolao 2 - Familia X"), nunca no que vai para o cliente.
DEPOIS DO SORTEIO: acrescente --resultado "01 02 03 04 05 06". Sai so "Conferência Mega-Sena N - Resultado CCCC - Megavision.xlsx"
(preenchida) e "Resumo Mega-Sena CCCC - Megavision.txt". O valor dos premios vem da CAIXA (e as dezenas sao comparadas com as dela);
se a CAIXA ainda nao publicou, o resumo sai avisando, e e so rodar de novo. --premios "quadra,quina,sena" informa a mao.
--sem-caixa e so para ensaio.
Todo nome de arquivo termina com " - Megavision". Os nomes NAO podem ser "Resultado*.xlsx" nem "NNN.txt": a automacao da Lotofacil procura
esses nomes tambem nas subpastas do dia."""
import sys, re, math, random, tempfile, os, argparse, base64, subprocess, json, datetime, urllib.request
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(AQUI,'lib'))
import xlsxwriter
p=argparse.ArgumentParser(); p.add_argument('dados'); p.add_argument('jogos'); p.add_argument('saida'); p.add_argument('--bolao',type=int,default=0); p.add_argument('--pasta',default=''); p.add_argument('--exemplo',action='store_true'); p.add_argument('--resultado'); p.add_argument('--premios'); p.add_argument('--sem-caixa',action='store_true')
a=p.parse_args()
C=json.load(open(a.dados,encoding='utf-8')); CONC,NOME,PRECO,DATA,HORA=C['concurso'],C['titulo'],C['preco'],C['data'],C['hora']
VIR=C['tema']=='virada'
try:
    dt=datetime.datetime.strptime(DATA,'%d/%m/%Y'); SEM=['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo'][dt.weekday()]
except ValueError: SEM='dia'
SORTEIO_LONGO=f'{SEM}, {DATA}, às {HORA}'
jogos=[]
for l in open(a.jogos,encoding='utf-8-sig'):
    if re.match(r'^\s*\d{1,2}(\s+\d{1,2}){5}\s*$',l): jogos.append(tuple(sorted(map(int,l.split()))))
    elif l.strip() and not l.startswith('//'): sys.exit('linha invalida: '+l)
for j in jogos:
    if len(set(j))!=6 or j[0]<1 or j[-1]>60: sys.exit(f'jogo invalido: {j}')
if len(set(jogos))!=len(jogos): sys.exit('ha jogos repetidos')
jogos.sort(); n=len(jogos); dez=sorted({d for j in jogos for d in j})
BN=f'Bolão {a.bolao}' if a.bolao else ''; SUF=f' - {BN}' if BN else ''
if BN: a.saida=os.path.join(a.saida,BN+(f' - {a.pasta}' if a.pasta else ''))
os.makedirs(a.saida,exist_ok=True); ex='EXEMPLO - ' if a.exemplo else ''
MARCA=' - Megavision'  # todo arquivo termina com o nome de quem criou (regra de 30/12/2026)
def arq(x): b,e=os.path.splitext(x); return os.path.join(a.saida,ex+b+MARCA+e)
def mil(x): return f'{x:,}'.replace(',','.')
RES=[]; PREM={4:None,5:None,6:None}; ACERT=[]
def reais(v): return 'R$ '+f'{v:,.2f}'.replace(',','_').replace('.',',').replace('_','.')
def caixa():
    """Resultado oficial; None se ainda nao saiu."""
    try:
        q=urllib.request.Request(f'https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena/{CONC}',headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'})
        d=json.load(urllib.request.urlopen(q,timeout=20))
    except Exception as e: print('CAIXA fora do ar ou sem este concurso:',e); return None
    z=sorted(int(x) for x in d.get('listaDezenas') or [])
    return (z,{7-int(x['faixa']):float(x['valorPremio'] or 0) or None for x in d.get('listaRateioPremio') or []}) if int(d.get('numero') or 0)==CONC and len(z)==6 else None
if a.resultado:
    try: RES=sorted(int(x) for x in re.split(r'[\s,;.-]+',a.resultado.strip()))
    except ValueError: sys.exit('PAREI: resultado invalido')
    if len(RES)!=6 or len(set(RES))!=6 or RES[0]<1 or RES[-1]>60: sys.exit('PAREI: o resultado precisa de 6 dezenas diferentes, de 01 a 60')
    of=None if a.sem_caixa else caixa()
    if of:
        if of[0]!=RES: sys.exit('PAREI SEM GRAVAR: a CAIXA publicou '+' '.join(f'{x:02d}' for x in of[0]))
        PREM.update(of[1]); print('dezenas iguais as da CAIXA')
    else: print('ATENCAO: dezenas ainda nao conferidas com a CAIXA')
    if a.premios:
        for k,v in zip((4,5,6),a.premios.split(',')): PREM[k]=float(v) if v.strip() else None
    ACERT=[len(set(RES)&set(x)) for x in jogos]
QT={k:ACERT.count(k) for k in range(7)}
FALTA=[k for k in (4,5,6) if QT[k] and not PREM[k]]
TOTAL=sum(QT[k]*(PREM[k] or 0) for k in (4,5,6))
if a.resultado:
    h=datetime.datetime.now().hour; ganhou=QT[4]+QT[5]+QT[6]>0
    if not ganhou: fim_=f'💰 *Prêmio total: {reais(0)}*\n\n💚 *Não foi dessa vez, seguimos juntos no próximo!* 🍀'
    else:
        fim_=('💰 *Prêmio total:* a CAIXA ainda está calculando os valores. Assim que sair, aviso aqui!' if FALTA else f'💰 *Prêmio total: {reais(TOTAL)}*')+'\n\n🎉 *Parabéns a todos os participantes!* 🎉\n\n'
        fim_+='🚨 *Este prêmio é pago pela CAIXA. Aviso aqui no grupo como e quando será o pagamento de cada cota.*' if QT[5] or QT[6] else '🚨 *As premiações serão pagas até as 18h do próximo dia útil.*'
    resumo=f"""⚠️*{'Bom dia' if h<12 else 'Boa tarde' if h<18 else 'Boa noite'} !*⚠️

🍀*Resultado {NOME} - Concurso {CONC}*🍀
📅 {SEM}, {DATA}

🔢 *Dezenas sorteadas:*
*{' '.join(f'{x:02d}' for x in RES)}*

📊 *Conferência do {BN.lower() if BN else 'bolão'} - {mil(n)} apostas*
🏆 6 pontos (sena): *{QT[6]}*
🥇 5 pontos (quina): *{QT[5]}*
🥈 4 pontos (quadra): *{QT[4]}*
🔹 3 pontos: {QT[3]}

{fim_}

🍀*Sorte pra nós 💚*🍀
"""
    if a.exemplo: resumo='*[EXEMPLO - NÃO ENVIAR]*\n\n'+resumo
    open(arq(f'Resumo Mega-Sena {CONC}{SUF}.txt'),'w',encoding='utf-8-sig',newline='').write(resumo.replace('\n','\r\n'))
else:
    # 1) jogos para registrar
    open(arq(f'Jogos Mega-Sena {n}{SUF}.txt'),'w',encoding='utf-8',newline='').write(''.join(' '.join(f'{d:02d}' for d in j)+'\r\n' for j in jogos))
    # 2) mensagem do grupo
    cores='🔢*Dezenas do bolão na imagem 👇*'
    msg=f"""⚠️*Olá, pessoal !*⚠️

Abaixo 👇*Planilha* 👀, de fácil conferência no *computador* 👩‍💻, ou pelo *celular* 📲!

💚Contendo *{mil(n)} Apostas🍀* de um *Fechamento* com *{len(dez)} dezenas* para a *{NOME} !!!!*

{'🎯 *'+BN+'*'+chr(10)+chr(10) if BN else ''}📅 *Concurso {CONC}*, sorteio *{SORTEIO_LONGO}*

⚠️Só adicionar o *resultado do concurso* 🔢 na *planilha* 👩‍💻 e a conferência é *automática* !!!!

🍀*Sorte pra nós 💚*🍀

{cores}

➡️ *Assim que terminar de processar os jogos no terminal, encaminho aqui o comprovante de pagamento* !⬅️

🚨*OS PAGAMENTOS REFERENTES ÀS PREMIAÇÕES SERÃO EFETUADOS ATÉ 18:00hs do próximo dia útil!*🚨

📺*Sorteio ao vivo no YouTube da CAIXA às {HORA}* !💻
"""
    # mensagem especial: so na Mega da Virada; as outras usam a padrao acima
    if VIR: msg=f"""🎆 *MEGA DA VIRADA: NOSSO BOLÃO ESTÁ PRONTO!* 🎆

Olá, pessoal! 💚

{'🎯 *'+BN+'*'+chr(10)+chr(10) if BN else ''}São *{mil(n)} apostas* 🍀 em um *fechamento* com *{len(dez)} dezenas*{', para o prêmio estimado em *'+C['premio']+'*' if C.get('premio') else ''}!

🧠 *Como este bolão foi feito:*
Nada aqui foi escolhido no palpite. Estudamos o *histórico da Mega-Sena*, analisamos o momento de cada dezena e usamos *matemática e método próprio* para montar o fechamento. Depois, *cada jogo foi conferido um a um*.
É trabalho, dedicação e carinho em cada aposta. 🍀

📅 *Concurso {CONC}:* {SEM}, *{DATA}, às {HORA}*, ao vivo no YouTube da CAIXA 📺

📲 *Para conferir:* abra a *planilha*, no computador ou no celular, e digite o resultado. A conferência é *automática*!

🔢 As dezenas do bolão estão na imagem 👇

➡️ Assim que os jogos forem processados no terminal, envio aqui o *comprovante de pagamento*.

🚨 *As premiações serão pagas até as 18h do próximo dia útil.*

Obrigado pela confiança. *Feliz Ano-Novo e muita sorte pra nós!* 🥂💚
"""
    if a.exemplo: msg='*[EXEMPLO - NÃO ENVIAR]*\n\n'+msg
    open(arq(f'Mensagem grupo Mega-Sena {n}{SUF}.txt'),'w',encoding='utf-8-sig',newline='').write(msg.replace('\n','\r\n'))
    # 3) cartao
    def b64(f): return base64.b64encode(open(os.path.join(AQUI,f),'rb').read()).decode()
    fontes=''.join(f"@font-face{{font-family:M;font-weight:{w};src:url(data:font/woff2;base64,{b64(f'fontes/montserrat-latin-{w}-normal.woff2')})}}" for w in (500,600,700,800,900))
    def fogos():
        r=random.Random(31); o=''
        for x,y,R,k,cor in ((935,150,125,30,'#ffd76a'),(1030,300,60,20,'#5ff0d0'),(45,400,80,20,'#ffd76a'),(930,350,60,18,'#ff7ac8')):
            for i in range(k):
                t=2*math.pi*i/k+r.random()*.12; q=R*(.72+.28*r.random()); c,s_=math.cos(t),math.sin(t)
                o+=f'<line x1="{x+c*q*.3:.0f}" y1="{y+s_*q*.3:.0f}" x2="{x+c*q:.0f}" y2="{y+s_*q:.0f}" stroke="{cor}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/><circle cx="{x+c*q*1.06:.0f}" cy="{y+s_*q*1.06:.0f}" r="3.4" fill="{cor}"/>'
        for _ in range(70): o+=f'<circle cx="{r.random()*1080:.0f}" cy="{r.random()*480:.0f}" r="{1+r.random()*1.8:.1f}" fill="#ffe9a8" opacity="{.25+r.random()*.6:.2f}"/>'
        return o
    def orbitas(): return ''.join(f'<ellipse cx="850" cy="190" rx="{rx}" ry="{ry}" transform="rotate({g} 850 190)" fill="none" stroke="{c}" stroke-width="2" opacity=".4"/>' for rx,ry,g,c in ((420,150,-18,'#24d8f2'),(360,120,24,'#8248ed'),(480,190,8,'#38c98c')))
    T=dict(fundo='radial-gradient(900px 620px at 75% 8%,#3b1d6e 0,#150f45 45%,#040920 100%)',bola='radial-gradient(circle at 34% 26%,#fff6cf 0,#ffd45a 34%,#e9a416 78%,#b97806 100%)',num='#2a1700',brilho='0 0 20px rgba(255,196,60,.5)',tit='linear-gradient(180deg,#fff3c4,#ffc93c 55%,#e79a12)',cor='#ffd45a',arte=fogos()) if VIR else dict(fundo='radial-gradient(900px 620px at 75% 8%,#0c5a4a 0,#07283d 45%,#040920 100%)',bola='radial-gradient(circle at 34% 26%,#b9ffe0 0,#3bdc97 34%,#16a56b 78%,#0a7048 100%)',num='#002817',brilho='0 0 20px rgba(59,220,151,.45)',tit='linear-gradient(180deg,#eafff5,#5ff0b4 60%,#25c483)',cor='#5ff0b4',arte=orbitas())
    cel=''.join(f'<i class="{"v" if d in dez else "x"}">{d:02d}</i>' for d in range(1,61))
    pal=NOME.upper().rsplit(' ',1); tit2=pal[-1]; tit1=pal[0] if len(pal)>1 else ''
    fs=min(118,int(610/(len(tit2)*.74)))
    premio=f'<div class=p><span>PRÊMIO ESTIMADO</span><b>{C["premio"].upper()}</b></div>' if C.get('premio') else ''
    html=f"""<meta charset=utf-8><style>{fontes}*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:1350px;background:{T['fundo']};color:#fff;font-family:M;text-align:center;position:relative;overflow:hidden}}
svg{{position:absolute;inset:0}}.h{{position:absolute;top:58px;left:50px;right:50px;height:290px;display:flex;align-items:center;gap:36px;text-align:left}}.h img{{height:290px}}
.t1{{font-weight:800;font-size:46px;letter-spacing:5px}}.t2{{font-weight:900;font-size:{fs}px;line-height:1.08;letter-spacing:-1px;background:{T['tit']};-webkit-background-clip:text;color:transparent}}.t3{{font-weight:600;font-size:29px;margin-top:10px;color:#e4e8ff}}
.p{{position:absolute;top:366px;left:50px;right:50px;height:92px;border-radius:24px;border:2px solid {T['cor']};background:rgba(4,9,32,.72);display:flex;align-items:center;justify-content:center;gap:28px}}.p span{{font-weight:600;font-size:25px;letter-spacing:2px;color:#d5dbff}}.p b{{font-weight:900;font-size:58px;color:{T['cor']}}}
.g{{position:absolute;top:482px;left:36px;right:36px;padding:22px 20px;border-radius:34px;background:rgba(10,16,52,.86);border:1px solid rgba(255,255,255,.16);display:grid;grid-template-columns:repeat(10,1fr);gap:12px 8px;justify-items:center}}
i{{font-style:normal;width:88px;height:88px;line-height:86px;border-radius:50%;font-weight:800;font-size:42px}}.v{{background:{T['bola']};color:{T['num']};box-shadow:{T['brilho']}}}.x{{border:2px solid #3a4478;color:#7f8abf;font-weight:600;font-size:36px}}
.l{{position:absolute;top:1132px;left:0;right:0;display:flex;justify-content:center;align-items:center;font-weight:700;font-size:28px;gap:14px}}.l i{{width:34px;height:34px}}.l i+span{{margin-right:30px}}
.n{{position:absolute;top:1186px;left:0;right:0;font-weight:800;font-size:42px}}.w{{position:absolute;top:1246px;left:0;right:0;font-weight:600;font-size:28px}}.d{{position:absolute;top:1298px;left:0;right:0;font-weight:500;font-size:20px;color:#a9b2de}}
.e{{position:absolute;top:0;left:0;right:0;background:#fff;color:#111;font-weight:800;font-size:24px;padding:7px;z-index:3}}</style>
<svg viewBox="0 0 1080 1350">{T['arte']}</svg>{'<div class=e>EXEMPLO · dezenas sorteadas só para mostrar o modelo</div>' if a.exemplo else ''}
<div class=h><img src="data:image/png;base64,{b64('logo-loterica-nova.png')}"><div><div class=t1>{tit1}</div><div class=t2>{tit2}</div><div class=t3>Concurso {CONC}<br>{SEM.capitalize()}, {DATA}, às {HORA}</div></div></div>{premio}
<div class=g>{cel}</div><div class=l><i class=v></i><span>{len(dez)} dezenas escolhidas</span><i class=x></i><span style="margin:0">Fora do bolão</span></div><div class=n>{BN.upper()+' · ' if BN else 'BOLÃO COM '}{mil(n)} APOSTAS</div><div class=w>WhatsApp (17) 99744-6080 · @lotericatanabi</div><div class=d>Imagem ilustrativa. O comprovante válido é o recibo de cota emitido pela lotérica.</div>"""
    png=arq(f'Cartão Mega-Sena {n}{SUF}.png')
    if os.name=='nt':
        nav=next(x for x in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Google\Chrome\Application\chrome.exe') if os.path.exists(x))
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
            h=os.path.join(t,'c.html'); o=os.path.join(t,'c.png'); open(h,'w',encoding='utf-8').write('<!doctype html>'+html)
            subprocess.run([nav,'--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--user-data-dir='+os.path.join(t,'p'),'--window-size=1080,1350','--force-device-scale-factor=2','--virtual-time-budget=4000','--screenshot='+o,'file:///'+h.replace(os.sep,'/')],check=True,timeout=90)
            open(png,'wb').write(open(o,'rb').read())
    else:
        js="const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:2});let h='';for await(const c of process.stdin)h+=c;await p.setContent(h);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:process.argv[1]});await b.close()})()"
        subprocess.run(['node','-e',js,png],input=('<!doctype html>'+html).encode(),check=True)
# 4) planilha de conferencia
wb=xlsxwriter.Workbook(arq(f'Conferência Mega-Sena {n}{SUF}'+(f' - Resultado {CONC}' if RES else '')+'.xlsx')); ws=wb.add_worksheet('Início'); ws.hide_gridlines(2)
G='#209869'; F=lambda **k: wb.add_format({'font_name':'Calibri','valign':'vcenter',**k})
base=F(bg_color=G); cinza=F(bg_color='#595959'); navy=F(bg_color='#040920'); tit=F(font_color=G,bold=1,font_size=22,font_name='Arial'); ban=F(bg_color=G,font_color='#FFFFFF',bold=1,italic=1,font_size=34,font_name='Arial',align='center')
t1=F(bg_color=G,font_color='#FFFFFF',font_size=14); t2=F(bg_color=G,font_color='#FFFFFF',font_size=20); inp=F(bg_color='#FFFFFF',border=1,bold=1,font_size=16,align='center',num_format='00',locked=0)
num=F(bg_color='#FFFFFF',border=1,bold=1,align='center',num_format='00'); idx=F(bg_color=G,font_color='#FFFFFF',align='center'); ac=F(bg_color='#E3F3EB',border=1,bold=1,align='center')
cab=F(bg_color='#FFFFFF',border=1,bold=1,align='center'); val=F(bg_color='#FFFFFF',border=1,align='center',num_format='"R$" #,##0.00'); vali=F(bg_color='#FFF6CC',border=1,align='center',num_format='"R$" #,##0.00',locked=0)
d1=F(bg_color=G,font_color='#FFFFFF',bold=1,font_size=13); d2=F(bg_color='#FFFFFF',border=1,bold=1,font_size=13,align='center'); av=F(bg_color=G,font_color='#FFE34D',bold=1,font_size=12)
ws.set_column('A:A',4,base); ws.set_column('B:G',7,base); ws.set_column('H:H',8,base); ws.set_column('I:I',10,base); ws.set_column('J:J',3,base); ws.set_column('K:K',30,base); ws.set_column('L:M',19,base); ws.set_column('N:N',3,base)
br=F()
for r in range(5):
    ws.set_row(r,25)
    for c in range(14): ws.write_blank(r,c,None,navy if c<5 else br)
ws.insert_image('A1',f'{AQUI}/logo-fundo-escuro.png',{'x_scale':.17,'y_scale':.17,'x_offset':8,'y_offset':2,'description':'Lotérica Nova Tanabi'})
ws.write('F2','Conferência de Resultados',tit); ws.write('F4',f'{BN+" · " if BN else ""}{NOME} · Concurso {CONC} · {SORTEIO_LONGO}'+('  (EXEMPLO)' if a.exemplo else ''),F(font_color='#595959',font_size=12))
for c in range(14): ws.write_blank(5,c,None,cinza)
ws.set_row(5,10); ws.merge_range('B8:I9','MEGA-SENA',ban); ws.set_row(7,24); ws.set_row(8,24)
ini=19; fim=ini+n-1; R='$B$14:$G$14'
ws.write('B13','Digite Os Números Sorteados',t1)
for c in range(1,7): ws.write(13,c,RES[c-1] if RES else None,inp)
ws.set_row(13,26); ws.data_validation('B14:G14',{'validate':'integer','criteria':'between','minimum':1,'maximum':60,'error_title':'Atenção','error_message':'Digite um número de 01 a 60.'})
ws.write_formula('B15',f'=IF(COUNT({R})=0,"",IF(SUMPRODUCT((COUNTIF({R},{R})>1)*1)>0,"Tem número repetido no resultado",IF(COUNT({R})<6,"Faltam "&(6-COUNT({R}))&" números","")))',av,'')
ws.write('B18','Jogos realizados',t2); ws.set_row(17,28); ws.write('H18','JOGO',F(bg_color=G,font_color='#FFFFFF',bold=1,align='center')); ws.write('I18','ACERTOS',F(bg_color=G,font_color='#FFFFFF',bold=1,align='center'))
hit=F(bg_color='#FFD21F',border=1,bold=1,align='center',num_format='00'); acp={k:F(bg_color=v,font_color='#FFFFFF',border=1,bold=1,align='center') for k,v in ((4,'#F07C00'),(5,'#1D5FD8'),(6,'#DA1F26'))}
for i,j in enumerate(jogos):
    r=ini-1+i
    for c,d in enumerate(j): ws.write_number(r,1+c,d,hit if d in RES else num)
    ws.write_number(r,7,i+1,idx); ws.write_formula(r,8,f'=IF(COUNT({R})<6,"",SUMPRODUCT(COUNTIF({R},B{r+1}:G{r+1})))',acp.get(ACERT[i],ac) if RES else ac,ACERT[i] if RES else '')
ws.write('K10','Valor do jogo individual:',cab); ws.write('L10',PRECO,val)
ws.write_row('K11',['Pontos','Valor pago R$'],cab)
for k,(pt,nm) in enumerate(((4,'4 (quadra)'),(5,'5 (quina)'),(6,'6 (sena)'))): ws.write(11+k,10,nm,cab); ws.write(11+k,11,PREM[pt],vali); ws.write(11+k,12,'' if PREM[pt] else 'Digite após o sorteio',F(bg_color=G,font_color='#FFFFFF',italic=1))
I=f'$I${ini}:$I${fim}'
for k,(pt,nm) in enumerate(((4,'Você fez 4 pontos em'),(5,'5 pontos em'),(6,'6 pontos em'))):
    r=18+k; ws.write(r-1,10,nm,d1); ws.write_formula(r-1,11,f'=COUNTIF({I},{pt})',d2,QT[pt]); ws.write_formula(r-1,12,f'=IF(L{r}=1,"cartão.","cartões.")',d1,'cartão.' if QT[pt]==1 else 'cartões.')
ws.write('K22','Apostas',d1); ws.write_formula('L22',f'=COUNT($B${ini}:$B${fim})',F(bg_color='#FFFFFF',border=1,bold=1,font_size=13,align='center',num_format='#,##0'),n)
dv=F(bg_color='#FFFFFF',border=1,bold=1,font_size=13,align='center',num_format='"R$" #,##0.00')
ws.write('K23','Gastou',d1); ws.write_formula('L23','=L22*L10',dv,n*PRECO)
ws.write('K24','Ganhou',d1); ws.write_formula('L24','=L18*L12+L19*L13+L20*L14',dv,TOTAL)
ws.write_formula('K25','=IF(OR(AND(L18>0,L12=0),AND(L19>0,L13=0),AND(L20>0,L14=0)),"Falta digitar o valor do prêmio acima","")',av,'Falta digitar o valor do prêmio acima' if FALTA else '')
amar=wb.add_format({'bg_color':'#FFD21F','font_color':'#000000'}); 
ws.conditional_format(f'B{ini}:G{fim}',{'type':'formula','criteria':f'=COUNTIF({R},B{ini})>0','format':amar})
for v,cor in ((6,'#DA1F26'),(5,'#1D5FD8'),(4,'#F07C00')): ws.conditional_format(f'I{ini}:I{fim}',{'type':'cell','criteria':'==','value':v,'format':wb.add_format({'bg_color':cor,'font_color':'#FFFFFF'})})
ws.protect('',{'format_columns':True,'format_rows':True}); ws.set_paper(9); ws.set_landscape(); ws.fit_to_pages(1,0); ws.repeat_rows(17); ws.print_area(0,0,fim-1,13); ws.set_margins(.3,.3,.4,.4)
ws.set_footer('&CPágina &P de &N'); ws.set_selection('B14'); wb.close()
print(json.dumps({'jogos':n,**({'acertos':{k:QT[k] for k in (6,5,4,3)},'premio':TOTAL,'falta_valor':FALTA} if RES else {}),'dezenas':len(dez),'gasto':n*PRECO},ensure_ascii=False))
