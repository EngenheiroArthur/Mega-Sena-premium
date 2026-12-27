// Quadro de baixo do computador: a cascata e as outras visões, de ponta a ponta, com as 60 dezenas à vista.
import { useMemo, useState } from 'react';
import { p2, TODAS } from '../../comum';
import { atrasos, type Atrasada } from '../../../../server/src/studies/painel.ts';
import { recordes } from '../../../../server/src/studies/ciclos.ts';
import { emSequencia, FRIA, frias, QUENTE, quentes, SEGUIDAS } from '../../../../server/src/studies/raiox.ts';
import type { Contas } from './dados';
import { Dezena } from '../../toques';
import { Abas, BolaToque, fmt, Recorde } from './pecas';

const LINHAS = 6;
type Aba = 'cascata' | 'ritmo' | 'sequencia' | 'atrasadas' | 'juntas' | 'recordes';
const ABAS = [['cascata', 'Cascata'], ['ritmo', 'Quentes e frias'], ['sequencia', 'Em sequência'], ['atrasadas', 'Atrasadas'], ['juntas', 'Duplas e trios atrasados'], ['recordes', 'Recordes']] as const;

export function Quadro({ c, proximo }: { c: Contas; proximo: number }) {
  const [aba, setAba] = useState<Aba>('cascata');
  const [k, setK] = useState(2);
  return (
    <section className="pn-quadro pn-baixo">
      <div className="pn-baixo-topo">
        <Abas rotulo="Quadro" itens={ABAS} atual={aba} mudar={setAba} />
        <div className="pn-legenda">
          {aba === 'cascata' && <><span><i className="cx atual">00</i> saiu no último</span><span><i className="cx queda">00</i> 2 ou mais seguidas</span><span><i className="cx antiga">00</i> parou</span><span>embaixo: concursos sem sair</span></>}
          {aba === 'ritmo' && <><span><i className="cx queda" /> quente: {QUENTE.vezes} ou mais nos últimos {QUENTE.janela} (a média é 1)</span><span><i className="cx frio" /> fria: nenhuma nos últimos {FRIA.janela}</span></>}
          {aba === 'sequencia' && <span>na Mega, {SEGUIDAS} concursos seguidos já é destaque</span>}
          {aba === 'atrasadas' && <span>concursos sem sair e o maior atraso da história de cada uma</span>}
          {aba === 'juntas' && <span>trios: só os que já saíram 4 vezes ou mais</span>}
          {aba === 'recordes' && <Abas className="peq" rotulo="Tamanho" atual={k} mudar={setK} itens={[[2, 'Duplas'], [3, 'Trios'], [4, 'Quadras']] as const} />}
          <span className="pn-ate">até o <b>{c.hist.length}</b> · próximo <b>{proximo}</b></span>
        </div>
      </div>
      {aba === 'cascata' && <Cascata c={c} />}
      {aba === 'ritmo' && <Ritmo c={c} />}
      {aba === 'sequencia' && <Sequencia c={c} />}
      {aba === 'atrasadas' && <Atrasadas c={c} />}
      {aba === 'juntas' && <Juntas c={c} />}
      {aba === 'recordes' && <Recordes c={c} k={k} />}
    </section>
  );
}

/** duas metades de 30: em tela larga ficam lado a lado (60 colunas); em tela menor, uma embaixo da outra */
const METADES = [TODAS.slice(0, 30), TODAS.slice(30)];

function Cascata({ c }: { c: Contas }) {
  const rows = c.sorteios.slice(-LINHAS), n = rows.length;
  const tipo = (d: number, r: number) => {
    if (!rows[r].dezenas.includes(d)) return '';
    const s = c.ritmo[d - 1].seguidas;
    return r < n - s ? 'antiga' : s >= SEGUIDAS ? 'queda' : 'atual';
  };
  return (
    <div className="pn-cascata">
      {METADES.map((ds, m) => (
        <div key={m} className="pn-cascata-meia">
          {rows.map((s, r) => <div key={s.concurso} className="linha"><span>{s.concurso}</span>{ds.map((d) => { const t = tipo(d, r); return <i key={d} className={`cx ${t}`}>{t && p2(d)}</i>; })}</div>)}
          <div className="linha eixo"><span>dezena</span>{ds.map((d) => { const x = c.ritmo[d - 1]; return <Dezena key={d} d={d} className={`cx ${x.seguidas ? 'on' : ''}`}>{p2(d)}<small>{x.seguidas ? `${x.seguidas}×` : x.atraso}</small></Dezena>; })}</div>
        </div>
      ))}
    </div>
  );
}

function Ritmo({ c }: { c: Contas }) {
  const max = Math.max(4, ...c.ritmo.map((x) => x.vezes));
  return (
    <div className="pn-ritmo">
      {METADES.map((ds, m) => (
        <div key={m} className="pn-ritmo-meia">
          <span className="pn-media" style={{ bottom: `calc(var(--pe) + (100% - var(--pe) - 2.2rem) * ${1 / max})` }} />
          {ds.map((d) => { const x = c.ritmo[d - 1], t = x.vezes >= QUENTE.vezes ? 'quente' : x.atraso >= FRIA.janela ? 'fria' : ''; return (
            <div key={d} className={t}><span className="col"><b>{x.vezes || ''}</b><i style={{ height: `calc((100% - 2.2rem) * ${x.vezes / max})` }} /></span><Dezena d={d} className="pe" /></div>
          ); })}
        </div>
      ))}
    </div>
  );
}

function Sequencia({ c }: { c: Contas }) {
  const { hist } = c;
  const itens = useMemo(() => {
    const ult = hist[hist.length - 1];
    const maior = (d: number) => { let m = 0, k = 0; for (const s of hist) { k = s.includes(d) ? k + 1 : 0; if (k > m) m = k; } return m; };
    return ult.map((d) => ({ ...c.ritmo[d - 1], maior: maior(d) })).sort((a, b) => b.seguidas - a.seguidas || a.dezena - b.dezena);
  }, [hist, c.ritmo]);
  const repete = useMemo(() => {
    let dois = 0, tres = 0;
    for (let i = 2; i < hist.length; i++) { const r = hist[i].filter((d) => hist[i - 1].includes(d)); if (r.length) dois++; if (r.some((d) => hist[i - 2].includes(d))) tres++; }
    return [dois, tres].map((x) => Math.round((100 * x) / (hist.length - 2)));
  }, [hist]);
  const seg = emSequencia(c.ritmo).length;
  return (
    <div className="pn-sequencia">
      <div className="pn-cartoes seis">{itens.map((x) => (
        <div key={x.dezena} className={x.seguidas >= SEGUIDAS ? 'destaque' : ''}>
          <BolaToque d={x.dezena} tipo={x.seguidas >= SEGUIDAS ? 'quente' : ''} /><b>{x.seguidas >= SEGUIDAS ? `${x.seguidas} seguidas` : '1 vez'}</b><span>maior {x.maior} seguidas</span>
        </div>
      ))}</div>
      <p>{seg === 0 ? 'Nenhuma dezena do último sorteio repetiu do anterior.' : seg === 1 ? 'Das 6 do último sorteio, 1 vem saindo em sequência.' : `Das 6 do último sorteio, ${seg} vêm saindo em sequência.`} No histórico, em <b>{repete[0]}%</b> dos sorteios pelo menos 1 dezena repete do anterior, e em <b>{repete[1]}%</b> alguma chega a 3 seguidas.</p>
    </div>
  );
}

const BarraAtraso = ({ a, m }: { a: number; m: number }) => <span className="pn-barra"><i style={{ width: `${Math.min(100, (100 * a) / Math.max(1, m))}%` }} /></span>;

function Atrasadas({ c }: { c: Contas }) {
  const l = useMemo(() => atrasos(c.hist, 1, 12), [c.hist]);
  return <div className="pn-cartoes doze">{l.map((a) => <div key={a.dezenas[0]} className={a.atraso >= a.recorde ? 'rec' : ''}><BolaToque d={a.dezenas[0]} /><b>{a.atraso}</b><BarraAtraso a={a.atraso} m={a.recorde} />{a.atraso >= a.recorde ? <Recorde /> : <span>maior {a.recorde}</span>}</div>)}</div>;
}

const BolasToque = ({ ds }: { ds: readonly number[] }) => <span className="pn-bolas">{ds.map((d) => <BolaToque key={d} d={d} />)}</span>;
export const Combo = ({ a }: { a: Atrasada }) => (
  <div className={`pn-combo ${a.atraso >= a.recorde ? 'rec' : ''}`}><BolasToque ds={a.dezenas} /><span className="pn-combo-txt"><b>{fmt(a.atraso)}</b>{a.atraso >= a.recorde ? <Recorde /> : <small>maior {fmt(a.recorde)}</small>}</span></div>
);

function Juntas({ c }: { c: Contas }) {
  const [duplas, trios] = useMemo(() => [atrasos(c.hist, 2, 6), atrasos(c.hist, 3, 6, 4)], [c.hist]);
  return <div className="pn-juntas"><div><h3>Duplas</h3><div>{duplas.map((a) => <Combo key={a.dezenas.join()} a={a} />)}</div></div><div><h3>Trios</h3><div>{trios.map((a) => <Combo key={a.dezenas.join()} a={a} />)}</div></div></div>;
}

function Recordes({ c, k }: { c: Contas; k: number }) {
  const r = useMemo(() => recordes(c.hist, k, [], 8), [c.hist, k]);
  const nome = { 2: 'duplas', 3: 'trios', 4: 'quadras' }[k];
  return (
    <div className="pn-recs">
      <p><b>{fmt(r.total)}</b> {nome} passaram do próprio recorde de atraso (só as que já saíram juntas 3 vezes ou mais). Cinco ou seis dezenas quase nunca se repetem na Mega.</p>
      <div>{r.itens.map((x) => <div key={x.dezenas.join()} className="pn-combo rec"><BolasToque ds={x.dezenas} /><span className="pn-combo-txt"><b>{fmt(x.atraso)}</b><small>recorde era {fmt(x.recorde)} · {x.vezes}×</small></span></div>)}</div>
    </div>
  );
}

/** Quentes, frias e em sequência em bolinhas grandes (celular). */
export function RitmoCelular({ c }: { c: Contas }) {
  const q = quentes(c.ritmo), f = frias(c.ritmo), s = emSequencia(c.ritmo);
  const grupo = (nome: string, regra: string, l: { dezena: number; t: string }[], tipo: string, vazio: string) => (
    <div className="pn-grupo"><h3>{nome} <small>{regra}</small></h3>{l.length ? <div className="pn-grandes">{l.map((x) => <span key={x.dezena}><BolaToque d={x.dezena} tipo={tipo} /><b>{x.t}</b></span>)}</div> : <p className="pn-vazio">{vazio}</p>}</div>
  );
  return (
    <>
      {grupo('Quentes', `${QUENTE.vezes} vezes ou mais nos últimos ${QUENTE.janela}`, q.map((x) => ({ dezena: x.dezena, t: `${x.vezes}×` })), 'quente', `Nenhuma dezena saiu ${QUENTE.vezes} vezes nos últimos ${QUENTE.janela}.`)}
      {grupo('Frias', `nenhuma vez nos últimos ${FRIA.janela}`, f.map((x) => ({ dezena: x.dezena, t: `${x.atraso}` })), 'fria', `Todas saíram pelo menos 1 vez nos últimos ${FRIA.janela}.`)}
      {grupo('Em sequência', `${SEGUIDAS} concursos seguidos ou mais`, s.map((x) => ({ dezena: x.dezena, t: `${x.seguidas}×` })), 'quente', 'Nenhuma dezena repetiu do sorteio anterior.')}
    </>
  );
}
