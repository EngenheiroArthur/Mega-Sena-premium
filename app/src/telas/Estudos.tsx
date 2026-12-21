import { useEffect, useState } from 'react';
import { api, type Consulta, type Painel } from '../api';
import { Mini, p2, N, K, useFixarToque } from '../comum';
import { escolha, guardar, marcadas, limite, MAX_APOSTA } from '../escolha';

const NOMES: Record<number, string> = { 1: 'Dezena', 2: 'Dupla (duque)', 3: 'Trio', 4: 'Quadra', 5: 'Quina', 6: 'Sena' };
/** Chance de um grupo de k dezenas sair junto num sorteio (1 dezena: 10%). */
const esperado = (k: number) => { let p = 1; for (let i = 0; i < k; i++) p *= (K - i) / (N - i); return 100 * p; };
/** Mesmas faixas do app da Lotofácil, medidas pelo esperado: lá o normal é 60% (0–40 / 41–49 / 50–60 / 61+);
 *  na Mega o normal de uma dezena é 10%: abaixo de 6,7% vermelho · 6,7 a 8,2 amarelo · 8,3 a 10 verde escuro · acima de 10 verde destaque. */
const faixa = (pct: number, k = 1) => { const r = pct / esperado(k); return r > 1.0001 ? 'alta' : r >= 0.83 ? 'verde' : r >= 0.67 ? 'media' : 'baixa'; };
const LEGENDA = 'abaixo de 6,7% vermelho · 6,7% a 8,2% amarelo · 8,3% a 10% verde escuro · acima de 10% verde destaque (o normal de cada dezena é sair em 10% dos sorteios)';
const pct1 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 });
const JANELAS = [10, 20, 30, 50, 100, 200, 'todos'] as const;
const GRATIS = 10;

export function Estudos({ premium, irConta, irJogos }: { premium: boolean; irConta: () => void; irJogos: () => void }) {
  const [p, setP] = useState<Painel | null>(null);
  const [janela, setJanelaBase] = useState<number | 'todos'>(GRATIS);
  const [avisoPremium, setAvisoPremium] = useState(false);
  // presença: 10 é grátis; as outras janelas são do Premium
  const setJanela = (j: number | 'todos') => { if (!premium && j !== GRATIS) { setAvisoPremium(true); return; } setAvisoPremium(false); setJanelaBase(j); };
  useEffect(() => { if (premium) setJanelaBase((j) => (j === GRATIS ? 50 : j)); }, [premium]);
  const [erro, setErro] = useState('');
  // a seleção é a mesma do "Faça seu jogo": começa com o que já está marcado lá e o que muda aqui aparece lá
  const [sel, setSelBase] = useState<number[]>(() => marcadas(escolha().cartao));
  const [avisoLimite, setAvisoLimite] = useState('');
  const setSel = (f: (s: number[]) => number[]) => setSelBase((s) => {
    const novo = f(s);
    // fixas continuam fixas; as novas entram como variáveis; as desmarcadas saem do cartão
    const c = escolha().cartao;
    guardar({ cartao: c.map((e, i) => (novo.includes(i + 1) ? (e || 2) : 0)) });
    return novo;
  });
  const [comp, setComp] = useState<Consulta | null>(null);
  useEffect(() => { api.estudos(janela).then((x) => { setP(x); setErro(''); }).catch((e) => setErro(e.message)); }, [janela]);
  useEffect(() => {
    // "saíram juntas" só faz sentido até 6 dezenas (um sorteio tem 6)
    if (!sel.length || sel.length > K) { setComp(null); return; }
    let vivo = true;
    api.consulta(sel).then((c) => { if (vivo) setComp(c); }).catch((e) => setErro(e.message));
    return () => { vivo = false; };
  }, [sel]);
  const fixar = useFixarToque();
  const alternar = (d: number) => {
    const lim = limite(), travado = !!escolha().meta;
    if (!sel.includes(d) && sel.length >= lim) {
      setAvisoLimite(travado ? `No Faça seu jogo você escolheu jogar com ${lim} dezenas. Desmarque uma, ou aumente lá no Painel numérico.` : `Uma aposta da Mega-Sena tem no máximo ${MAX_APOSTA} dezenas.`);
      return;
    }
    setAvisoLimite('');
    setSel((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d].sort((a, b) => a - b)));
  };
  if (erro) return <p className="erro">{erro}</p>;
  if (!p) return <p className="sub">Carregando…</p>;
  return (
    <>
      <h1>Estatística e dados</h1>
      <p className="sub">Até o concurso {p.concurso}.{premium ? '' : ' Os últimos 10 concursos são grátis; as outras opções são do Premium.'}</p>
      <div className="grid" style={{ marginBottom: 14 }}>
        <div className="card" style={{ margin: 0 }}><small className="aviso">Ciclo das dezenas nº {p.ciclo.numero}</small><div>{p.ciclo.fechouAgora ? <b>Fechou neste concurso</b> : <>{p.ciclo.faltam.length === 1 ? 'Falta' : 'Faltam'} <Mini nums={p.ciclo.faltam} on={p.ciclo.faltam} /></>}</div><small className="aviso">{p.ciclo.concursos} {p.ciclo.concursos === 1 ? 'concurso' : 'concursos'} no ciclo</small></div>
        <div className="card" style={{ margin: 0 }}><small className="aviso">Ciclo das ausentes nº {p.cicloAusentes.numero}</small><div>{p.cicloAusentes.fechouAgora ? <b>Fechou neste concurso</b> : <>{p.cicloAusentes.faltam.length === 1 ? 'Falta' : 'Faltam'} <Mini nums={p.cicloAusentes.faltam} on={p.cicloAusentes.faltam} /></>}</div><small className="aviso">{p.cicloAusentes.concursos} {p.cicloAusentes.concursos === 1 ? 'concurso' : 'concursos'} no ciclo</small></div>
        <div className="card" style={{ margin: 0 }}><small className="aviso">Repetidas do anterior</small><div className="big">{p.repetidas ?? '—'}</div></div>
        <div className="card inverso" style={{ margin: 0 }}>
          <small className="aviso">Ciclo inverso</small>
          <div>{p.cicloInverso.faltam.length === 1 ? 'Falta' : 'Faltam'} <Mini nums={p.cicloInverso.faltam} on={p.cicloInverso.faltam} /></div>
          <small className="aviso">Se {p.cicloInverso.faltam.length === 1 ? 'esta dezena sair' : 'estas dezenas saírem'}, fecha um ciclo iniciado no concurso {p.cicloInverso.inicio}, hoje com {p.cicloInverso.concursos} {p.cicloInverso.concursos === 1 ? 'concurso' : 'concursos'}.</small>
        </div>
      </div>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="aviso">Quantas vezes cada dezena saiu nos últimos</span>
        <div className="seg">{JANELAS.map((j) => <button key={j} className={!premium && j !== GRATIS ? 'bloq' : undefined} aria-pressed={janela === j} onClick={() => setJanela(j)} title={!premium && j !== GRATIS ? 'Só no Premium' : undefined}>{!premium && j !== GRATIS ? '🔒 ' : ''}{j === 'todos' ? 'Todos' : j}</button>)}</div>
        <span className="aviso">concursos</span>
      </div>
      {avisoPremium && <p className="aviso premium-aviso">🔒 Ver os últimos 20, 30, 50, 100, 200 ou todos os concursos é do Premium. <button className="btn peq" onClick={irConta}>Ver o Premium</button></p>}
      <div className="comparar card">
        {avisoLimite && <p className="erro" style={{ marginTop: 0 }}>{avisoLimite}</p>}
        {!sel.length ? (
          <p className="aviso" style={{ margin: 0 }}><b>Saíram juntas?</b> Toque em duas ou mais dezenas do quadro (por exemplo 10 e 53) e veja quantas vezes elas saíram no mesmo sorteio nos últimos 10, 20, 50 concursos e em toda a história.
            Cores: {LEGENDA}.</p>
        ) : (
          <>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="row" style={{ gap: 6 }}><b>{NOMES[sel.length] ?? `${sel.length} dezenas`}</b><Mini nums={sel} on={sel} /></span>
              <span className="row" style={{ gap: 6 }}>
                {sel.length >= K && <button className="btn peq" onClick={irJogos}>Gerar jogos com estas {sel.length} →</button>}
                <button className="btn alt peq" onClick={() => setSel(() => [])}>Limpar</button>
              </span>
            </div>
            <small className="aviso">{escolha().meta ? `Marcadas ${sel.length} de ${limite()} (o que você escolheu no Faça seu jogo).` : `Marcadas ${sel.length}. Você pode marcar até ${MAX_APOSTA}, o máximo de uma aposta.`} Elas já aparecem no Faça seu jogo.</small>
            {sel.length > K && <p className="aviso" style={{ margin: 0 }}>Com mais de 6 dezenas não dá para saírem todas juntas num sorteio. A comparação "saíram juntas" vale para até 6; para o jogo, toque em <b>Gerar jogos</b>.</p>}
            {comp && comp.dezenas.join() === sel.join() && (
              <>
                <div className="comparar-janelas">
                  {[...comp.ultimos.filter((u) => u.janela < comp.concursos).map((u) => ({ j: u.janela as number | 'todos', n: Math.min(u.janela, comp.concursos), v: u.vezes })), { j: 'todos' as const, n: comp.concursos, v: comp.vezes }].map((u) => {
                    const pct = (100 * u.v) / u.n;
                    return (
                      <button key={u.j} className={`janela ${faixa(pct, sel.length)} ${janela === u.j ? 'atual' : ''}`} onClick={() => setJanela(u.j)}>
                        <small>{u.j === 'todos' ? 'Todos' : `Últimos ${u.j}`}</small>
                        <b>{pct.toLocaleString('pt-BR', { maximumFractionDigits: pct < 1 ? 2 : 1 })}%</b>
                        <small>saiu {u.v.toLocaleString('pt-BR')} de {u.n.toLocaleString('pt-BR')}</small>
                      </button>
                    );
                  })}
                </div>
                <small className="aviso">{comp.atraso === 0 ? `Saíram juntas no último concurso (${comp.ultimoConcurso}).` : `Estão há ${comp.atraso} ${comp.atraso === 1 ? 'concurso' : 'concursos'} sem sair juntas · maior atraso da história: ${comp.maiorAtraso}.`}</small>
              </>
            )}
          </>
        )}
      </div>
      <div className="estudos-lado">
        <div>
        <div className="volante-cab"><b>Mega-Sena</b><small>presença nos últimos {p.janela === p.concurso ? 'todos os' : p.janela} jogos</small></div>
        <div className="volante-grid">
        {[...p.dezenas].sort((a, b) => a.dezena - b.dezena).map((d) => (
          <button key={d.dezena} className={`dz ${faixa((100 * d.recentes) / p.janela)} ${sel.includes(d.dezena) ? 'sel' : ''}`} aria-pressed={sel.includes(d.dezena)} onClick={(e) => { fixar(e.currentTarget); alternar(d.dezena); }}>
            <strong>{p2(d.dezena)}</strong>
            <span className="tags">
              {d.faltaNoCiclo && !p.ciclo.fechouAgora && <span className="tag c">C</span>}
              {d.faltaNoCicloAusentes && !p.cicloAusentes.fechouAgora && <span className="tag a">A</span>}
              {d.saiuNoUltimo && <span className="tag r">R</span>}
            </span>
            <b className="pct">{pct1((100 * d.recentes) / p.janela)}%</b>
            <small className="longo">{d.recentes} de {p.janela}</small>
            <small className="longo">{d.atraso ? `atraso ${d.atraso}` : d.seguidas > 1 ? `saindo há ${d.seguidas}` : 'saiu no último'}</small>
            {/* no celular as 10 colunas do volante deixam pouco espaço: mostra o atraso em forma curta */}
            <small className="curto">{d.atraso ? `atr ${d.atraso}` : d.seguidas > 1 ? `seg ${d.seguidas}` : 'últ.'}</small>
          </button>
        ))}
        </div>
        <div className="volante-legenda"><span className="baixa">até 6,6%</span><span className="media">6,7–8,2%</span><span className="verde">8,3–10%</span><span className="alta">acima de 10%</span></div>
        <div className="tags-legenda" aria-label="O que significam as letras">
          <span className="sel-conta" aria-live="polite"><span className="sel-amostra" aria-hidden="true" /> {sel.length} {sel.length === 1 ? 'selecionada' : 'selecionadas'}</span>
          <span><span className="tag c">C</span> falta sair no ciclo</span>
          <span><span className="tag a">A</span> falta sair no ciclo das ausentes</span>
          <span><span className="tag r">R</span> saiu no último concurso</span>
          <span className="so-celular">atr = atraso (concursos sem sair) · seg = saindo seguida · últ. = saiu no último</span>
        </div>
      </div>
        {p.juntas && (
          <aside className="juntas" aria-label="Dezenas amigas">
            <h2 className="passo">Dezenas amigas</h2>
            <p className="aviso" style={{ marginTop: 0 }}>Duplas, trios e quadras que mais saíram juntos.</p>
            <p className="aviso">Nos últimos {p.juntas.janela === p.concurso ? `${p.concurso} concursos (todos)` : `${p.juntas.janela} concursos`}. Empate: vence a que mais saiu no histórico todo.</p>
            {p.juntas.tamanhos.map((t) => (
              <div key={t.k} className="junta-grupo">
                <b>{t.nome}</b>
                {t.top.map((j) => (
                  <div key={j.dezenas.join('-')} className="junta">
                    <Mini nums={j.dezenas} on={j.dezenas} />
                    <small>saiu {j.vezes} de {p.juntas!.janela} · <b className="pct">{pct1((100 * j.vezes) / p.juntas!.janela)}%</b></small>
                  </div>
                ))}
                {t.empatadas > 0 && <small className="aviso">+ {t.empatadas} {t.empatadas === 1 ? 'outra empatada' : 'outras empatadas'} com a 3ª</small>}
              </div>
            ))}
          </aside>
        )}
      </div>
      <p className="aviso">Cores pela presença nos jogos escolhidos: {LEGENDA}. Toque nas dezenas para comparar. C falta no ciclo · A falta no ciclo das ausentes · R saiu no último concurso. Ciclo inverso: contando do último concurso para trás, as dezenas que ainda faltam para completar as 60.</p>
    </>
  );
}
