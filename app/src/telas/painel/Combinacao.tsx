// "Minha combinação ainda está atrasada?": faixa que abre no toque (celular) e tela grande por cima (computador).
// A consulta é feita no aparelho, no histórico completo. A lista acompanhada continua na mesma chave de sempre.
import { useEffect, useMemo, useState } from 'react';
import { K, p2, TODAS } from '../../comum';
import { atrasos, consultar, type Consulta } from '../../../../server/src/studies/painel.ts';
import { recordes } from '../../../../server/src/studies/ciclos.ts';
import { janelasDe, juntasNoMesmo, vezesNosUltimos } from '../../../../server/src/studies/raiox.ts';
import type { Contas } from './dados';
import { Abas, Bolas, fmt, n1, nomeTam, Recorde } from './pecas';

const CHAVE = 'ntm-acompanhar', MAX = 12;
const chave = (d: readonly number[]) => d.join('-');
export const lerAcompanhadas = (): number[][] => { try { const s = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); return Array.isArray(s) ? s : []; } catch { return []; } };
const noRecorde = (c: Consulta) => c.atraso > 0 && c.atraso >= c.maiorAtraso;

function useCombinacao(c: Contas) {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [lista, setLista] = useState<number[][]>(lerAcompanhadas);
  const mudarLista = (l: number[][]) => { setLista(l); try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch { /* sem armazenamento */ } };
  const res = useMemo(() => (marcadas.length ? consultar(c.hist, marcadas) : null), [c.hist, marcadas]);
  // sem repetir: a mesma combinação aparece uma vez só, mas nada é apagado do que a pessoa guardou
  const acompanhadas = useMemo(() => [...new Map(lista.map((d) => [chave(d), d])).values()].map((d) => consultar(c.hist, d)), [c.hist, lista]);
  const ja = lista.some((d) => chave(d) === chave(marcadas));
  return {
    marcadas, setMarcadas, res, acompanhadas, ja, cheia: lista.length >= MAX,
    alternar: (d: number) => setMarcadas((m) => (m.includes(d) ? m.filter((x) => x !== d) : m.length >= K ? m : [...m, d].sort((a, b) => a - b))),
    acompanhar: () => { if (!ja && lista.length < MAX) mudarLista([...lista, marcadas]); },
    remover: (d: number[]) => mudarLista(lista.filter((x) => chave(x) !== chave(d))),
  };
}
type Estado = ReturnType<typeof useCombinacao>;

const Cartao = ({ e }: { e: Estado }) => (
  <div className="pn-cartao60">{TODAS.map((d) => { const on = e.marcadas.includes(d); return <button key={d} type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!on && e.marcadas.length >= K} onClick={() => e.alternar(d)}>{p2(d)}</button>; })}</div>
);
const BotaoAcompanhar = ({ e }: { e: Estado }) => <button type="button" className="pn-btn" disabled={e.ja || e.cheia} onClick={e.acompanhar}>{e.ja ? 'Acompanhando' : e.cheia ? `Limite de ${MAX}` : 'Acompanhar'}</button>;

function Acompanhadas({ e }: { e: Estado }) {
  if (!e.acompanhadas.length) return <p className="pn-vazio">Nenhuma por enquanto. Marque as dezenas e toque em Acompanhar: elas ficam salvas neste aparelho e se atualizam a cada sorteio.</p>;
  return (
    <ul className={`pn-acomp ${e.acompanhadas.length > 6 ? 'duas' : ''}`}>{e.acompanhadas.map((x) => (
      <li key={chave(x.dezenas)}>
        <button type="button" onClick={() => e.setMarcadas(x.dezenas)}><b>{x.dezenas.map(p2).join(' ')}</b><span>{!x.vezes ? 'nunca saíram juntas' : x.atraso ? `${fmt(x.atraso)} sem sair · maior ${fmt(x.maiorAtraso)}` : 'saiu no último'}</span></button>
        {x.vezes > 0 && noRecorde(x) && <Recorde />}
        <button type="button" className="pn-x" aria-label={`Parar de acompanhar ${x.dezenas.map(p2).join(' ')}`} onClick={() => e.remover(x.dezenas)}>×</button>
      </li>
    ))}</ul>
  );
}

/** com menos de 3 vezes juntas ainda não dá para falar em média */
const temMedia = (r: Consulta) => r.vezes >= 3 && !!r.intervaloMedio;

function Relogio({ r }: { r: Consulta }) {
  const media = temMedia(r) ? r.intervaloMedio! : 0, max = Math.max(r.maiorAtraso, media * 2.2, 1);
  const f = (v: number) => Math.min(1, v / max), arco = 'M20 110A90 90 0 0 1 200 110';
  const trecho = (de: number, ate: number, classe: string) => <path className={classe} d={arco} pathLength={100} strokeDasharray={`${(ate - de) * 100} 200`} strokeDashoffset={-de * 100} />;
  const ponto = (t: number, raio: number) => { const a = Math.PI * (1 - t); return { x: 110 + raio * Math.cos(a), y: 110 - raio * Math.sin(a) }; };
  const m = ponto(f(media), 109);
  return (
    <svg className="pn-relogiao" viewBox="0 0 220 128" role="img" aria-label={`${r.atraso} concursos sem sair, maior atraso ${r.maiorAtraso}`}>
      <g fill="none" strokeWidth="20">
        {media ? <>{trecho(0, f(media), 'z1')}{trecho(f(media), f(media * 2), 'z2')}{trecho(f(media * 2), 1, 'z3')}</> : trecho(0, 1, 'z0')}
      </g>
      <g className="ponteiro" style={{ transform: `rotate(${f(r.atraso) * 180 - 90}deg)` }}><path d="M107.5 110L109.3 38h1.4L112.5 110z" /><circle cx="110" cy="110" r="7" /></g>
      <text x="20" y="126">0</text><text x="200" y="126">{fmt(Math.round(max))}</text>
      {media > 0 && <text x={m.x} y={m.y} className="media" textAnchor={f(media) < 0.45 ? 'end' : 'middle'}>{fmt(Math.round(media))}</text>}
    </svg>
  );
}

/** Nunca saíram juntas: diz isso, sem ponteiro, e mostra o mais perto que já chegaram. */
function Nunca({ r, c }: { r: Consulta; c: Contas }) {
  const l = useMemo(() => juntasNoMesmo(c.hist, r.dezenas).slice(1), [c.hist, r.dezenas]);
  const perto = l.filter((x) => x.vezes).at(-1);
  return (
    <div className="pn-nunca-tudo">
      <p className="pn-nunca"><b>Nunca saíram juntas</b>Em {fmt(r.concursos)} concursos, estas {r.dezenas.length} dezenas ainda não saíram no mesmo sorteio. Por isso não há atraso nem recorde para mostrar.</p>
      <h3>Quantas delas já saíram no mesmo sorteio</h3>
      <div className="pn-perto">{l.map((x) => <div key={x.quantas} className={x === perto ? 'perto-max' : ''}><b>{x.quantas}</b><span>{x.vezes ? <><b>{fmt(x.vezes)}</b> {x.vezes === 1 ? 'vez' : 'vezes'}</> : 'nunca'}</span><small>{x.vezes ? `última no ${x.ultimo}` : '–'}</small></div>)}</div>
    </div>
  );
}

function Numeros({ r }: { r: Consulta }) {
  const falta = r.maiorAtraso - r.atraso;
  return (
    <div className="pn-nums">
      <div><span>maior atraso</span><b>{fmt(r.maiorAtraso)}</b></div>
      <div><span>sai a cada</span><b>{temMedia(r) ? fmt(Math.round(r.intervaloMedio!)) : '–'}</b></div>
      <div><span>já saiu</span><b>{fmt(r.vezes)}×</b></div>
      <div><span>para o recorde</span>{falta > 0 ? <b>{fmt(falta)}</b> : <Recorde />}</div>
    </div>
  );
}

function BarrasJanelas({ r, c }: { r: Consulta; c: Contas }) {
  const itens = janelasDe(r.dezenas.length, r.concursos).map((j) => ({ j, v: vezesNosUltimos(c.hist, r.dezenas, j), normal: (r.esperado / r.concursos) * j }));
  const topo = Math.max(1, ...itens.map((x) => Math.max(x.v, x.normal)));
  return (
    <div className="pn-janelas">
      <div className="pn-janelas-cab"><h3>{r.dezenas.length === 1 ? 'Saiu nos últimos' : 'Saíram juntas nos últimos'}</h3><span><i className="pn-traco" /> normal</span></div>
      <div className="pn-janelas-area">{itens.map((x) => (
        <div key={x.j}><div><b style={{ bottom: `${(x.v / topo) * 100}%` }}><u>{x.v}×</u></b><i style={{ height: `${(x.v / topo) * 100}%` }} /><s style={{ bottom: `${(x.normal / topo) * 100}%` }} /></div><small>{x.j === r.concursos ? 'todos' : fmt(x.j)}</small></div>
      ))}</div>
    </div>
  );
}

const Detalhe = ({ r }: { r: Consulta }) => {
  const pct = r.esperado ? (r.vezes / r.esperado - 1) * 100 : 0;
  return <span>{r.atraso ? <>Última vez no concurso <b>{r.ultimoConcurso}</b></> : <>Saiu no último concurso (<b>{r.ultimoConcurso}</b>)</>}{r.vezes >= 3 ? <><br />Saiu {n1(Math.abs(pct))}% {pct >= 0 ? 'a mais' : 'a menos'} que o esperado</> : <><br />Saiu só {r.vezes} {r.vezes === 1 ? 'vez' : 'vezes'}: ainda não dá para falar em média</>}</span>;
};

/** Antes de marcar: o que dá para consultar e três atalhos com as mais atrasadas de hoje. */
function Comeco({ c, e }: { c: Contas; e: Estado }) {
  const l = useMemo(() => ([['Dezena', 1, 1], ['Dupla', 2, 1], ['Trio', 3, 4]] as const).map(([nome, k, vezes]) => ({ nome, a: atrasos(c.hist, k, 1, vezes)[0] })), [c.hist]);
  return (
    <div className="pn-comeco">
      <p className="pn-nunca"><b>Escolha as dezenas no cartão</b>Uma dezena, uma dupla, um trio ou até as suas 6 da sorte: aqui aparece há quantos concursos elas não saem juntas.</p>
      <h3>Ou veja as mais atrasadas de hoje</h3>
      {l.map(({ nome, a }) => <button key={nome} type="button" onClick={() => e.setMarcadas(a.dezenas)}><span>{nome}</span><Bolas ds={a.dezenas} /><b>{fmt(a.atraso)}<small> sem sair</small></b></button>)}
    </div>
  );
}

function useEsc(fechar: () => void) {
  useEffect(() => { const ao = (ev: KeyboardEvent) => { if (ev.key === 'Escape') fechar(); }; addEventListener('keydown', ao); return () => removeEventListener('keydown', ao); }, [fechar]);
}

/** Tela grande por cima do Painel (computador); o menu continua à vista. */
export function CombinacaoTela({ c, proximo, fechar }: { c: Contas; proximo: number; fechar: () => void }) {
  const e = useCombinacao(c), { res: r } = e;
  const [k, setK] = useState(2);
  useEsc(fechar);
  useEffect(() => { if (e.marcadas.length >= 2 && e.marcadas.length <= 4) setK(e.marcadas.length); }, [e.marcadas.length]);
  const recs = useMemo(() => recordes(c.hist, k, e.marcadas, 5), [c.hist, k, e.marcadas]);
  const plural = { 2: 'duplas', 3: 'trios', 4: 'quadras' }[k];
  return (
    <div className="pn-tela" role="dialog" aria-modal="false" aria-labelledby="pn-tela-tit">
      <header><h2 id="pn-tela-tit">Minha combinação ainda está atrasada?</h2><span className="pn-ate">até o concurso <b>{c.hist.length}</b> · próximo sorteio: <b>{proximo}</b></span><button type="button" className="pn-btn" onClick={fechar}>× Fechar</button></header>
      <div className="pn-tela-grade">
        <div className="pn-tela-col">
          <section className={`pn-caixa forte ${e.acompanhadas.length ? '' : 'cresce'}`}>
            <div className="pn-caixa-tit"><h3>Cartão: marque aqui</h3><span>{e.marcadas.length} de {K}</span></div>
            <Cartao e={e} />
            <div className="pn-cartao-pe"><span>Marque de 1 a 6 dezenas. Toque de novo para desmarcar.</span><button type="button" className="pn-btn alt" disabled={!e.marcadas.length} onClick={() => e.setMarcadas([])}>Limpar</button></div>
          </section>
          <section className={`pn-caixa ${e.acompanhadas.length ? 'cresce' : ''}`}><h3>Combinações que eu acompanho</h3><Acompanhadas e={e} /></section>
        </div>
        <div className="pn-tela-col">
          <section className="pn-caixa cresce pn-meio">
            {r && <div className="pn-meio-tit"><b>{nomeTam(r.dezenas.length)}</b><Bolas ds={r.dezenas} tipo="branca" />{r.vezes > 0 && noRecorde(r) && <Recorde />}</div>}
            {!r ? <Comeco c={c} e={e} />
              : !r.vezes ? <Nunca r={r} c={c} /> : <>
                <Relogio r={r} />
                <div className="pn-atraso"><b>{fmt(r.atraso)}</b><span>{r.atraso === 1 ? 'concurso' : 'concursos'} sem sair</span></div>
                {temMedia(r) && <div className="pn-zonas"><span className="z1">no costume</span><span className="z2">passou da média</span><span className="z3">mais que o dobro</span></div>}
              </>}
            {r && <div className="pn-meio-pe">{r.vezes ? <Detalhe r={r} /> : <span />}<BotaoAcompanhar e={e} /></div>}
          </section>
          {r && r.vezes > 0 && <><Numeros r={r} /><section className="pn-caixa pn-caixa-jan"><BarrasJanelas r={r} c={c} /></section></>}
        </div>
        <div className="pn-tela-col">
          <section className="pn-caixa cresce rec">
            <h3>Recordes de atraso de hoje</h3>
            <Abas rotulo="Quantas dezenas" atual={k} mudar={setK} itens={[[2, '2 dezenas'], [3, '3 dezenas'], [4, '4 dezenas']] as const} />
            <p><b>{fmt(recs.total)}</b> {plural} passaram do próprio recorde.{e.marcadas.length > 0 && ' Primeiro, as que têm mais das suas.'}</p>
            <div className="pn-rec-lista">{recs.itens.map((x) => (
              <div key={chave(x.dezenas)}>
                <div className="pn-rec-cab"><span className="pn-bolas">{x.dezenas.map((d) => <i key={d} className={`pn-bola ${e.marcadas.includes(d) ? 'branca' : ''}`}>{p2(d)}</i>)}</span><button type="button" className="pn-btn alt" onClick={() => e.setMarcadas(x.dezenas)}>Ver</button></div>
                <div className="pn-rec-barra"><i style={{ width: `${(100 * x.recorde) / x.atraso}%` }} /></div>
                <div className="pn-rec-pe"><span><b>{fmt(x.atraso)}</b> sem sair</span><span>recorde era {fmt(x.recorde)}</span><span>saíram {x.vezes}×</span></div>
              </div>
            ))}</div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Faixa curta do celular: abre no toque. */
export function CombinacaoFaixa({ c }: { c: Contas }) {
  const e = useCombinacao(c), { res: r } = e;
  const [aberta, setAberta] = useState(false), [mais, setMais] = useState(false);
  const rec = e.acompanhadas.filter((x) => x.vezes > 0 && noRecorde(x)).length;
  return (
    <section className="pn-quadro pn-faixa">
      <button type="button" className="pn-faixa-cab" aria-expanded={aberta} onClick={() => setAberta((a) => !a)}>
        <span><b>Minha combinação ainda está atrasada?</b><small>{e.acompanhadas.length ? `Você acompanha ${e.acompanhadas.length}${rec ? ` · ${rec} em RECORDE` : ''}` : 'Consulte sua dupla, trio ou jogo da sorte'}</small></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
      </button>
      {aberta && (
        <div className="pn-faixa-corpo">
          <p className="pn-dica">Toque em 1 a 6 dezenas.{e.marcadas.length > 0 && <button type="button" onClick={() => e.setMarcadas([])}>Limpar</button>}</p>
          <Cartao e={e} />
          {r && (r.vezes ? (
            <div className="pn-res">
              <div className="pn-meio-tit"><b>{nomeTam(r.dezenas.length)}</b><Bolas ds={r.dezenas} tipo="branca" />{noRecorde(r) && <Recorde />}</div>
              <div className="pn-atraso"><b>{fmt(r.atraso)}</b><span>{r.atraso === 1 ? 'concurso' : 'concursos'} sem sair</span></div>
              <div className="pn-nums tres"><div><span>maior atraso</span><b>{fmt(r.maiorAtraso)}</b></div><div><span>sai a cada</span><b>{temMedia(r) ? fmt(Math.round(r.intervaloMedio!)) : '–'}</b></div><div><span>já saiu</span><b>{fmt(r.vezes)}×</b></div></div>
              <div className="pn-res-bot"><button type="button" className="pn-btn alt" aria-expanded={mais} onClick={() => setMais((m) => !m)}>{mais ? 'Ver menos' : 'Ver mais'}</button><BotaoAcompanhar e={e} /></div>
              {mais && <><p className="pn-detalhe"><Detalhe r={r} />{r.maiorAtraso > r.atraso && <span>Faltam {fmt(r.maiorAtraso - r.atraso)} para o recorde</span>}</p><BarrasJanelas r={r} c={c} /></>}
            </div>
          ) : <div className="pn-res"><Nunca r={r} c={c} /><div className="pn-res-bot"><span /><BotaoAcompanhar e={e} /></div></div>)}
          <h3>Combinações que eu acompanho</h3>
          <Acompanhadas e={e} />
        </div>
      )}
    </section>
  );
}
