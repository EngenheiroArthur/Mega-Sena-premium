import { useEffect, useMemo, useState } from 'react';
import type { Geral } from '../../api';
import { K } from '../../comum';
import { guardarRegulagem, lerRegulagem } from '../../regulagem';
import { andar, dentro, jogosQueFicam, LIMITES, MEDIDAS, montarTabela, REGULAVEIS, saidasHaPouco, HA_POUCO, sorteiosQuePassam, type Faixa, type Medida, type Regulagem, type Regulavel, type Tabela } from '../../../../server/src/studies/raiox.ts';
import type { Contas } from './dados';
import { Abas, n1, useTamanho } from './pecas';
import { Relogio } from './Relogio';

const NOME: Record<Medida, string> = { pares: 'Pares', soma: 'Soma', recentes: 'Há pouco', primos: 'Primos', moldura: 'Moldura', sequencia: 'Sequência', baixas: '01 a 30' };
const TITULO: Record<Regulavel, string> = { pares: 'Pares / ímpares', soma: 'Soma', recentes: 'Saíram há pouco', primos: 'Primos', moldura: 'Moldura / centro' };
const VISTOS = 20;
type Periodo = 1 | 10 | 15 | 20;

export function RaioX({ g, c }: { g: Geral; c: Contas }) {
  const [periodo, setPeriodo] = useState<Periodo>(1);
  const [aba, setAba] = useState<Medida | 'todas'>('soma');
  const [reg, setReg] = useState<Regulagem>(() => lerRegulagem(g.concurso));
  const [tabela, setTabela] = useState<Tabela | null>(null);
  const l = c.leituras;
  // resultado novo: a regulagem antiga perde a validade
  useEffect(() => { setReg(lerRegulagem(g.concurso)); }, [g.concurso]);
  // conta dos 50 milhões de jogos: uma vez por concurso, em pedaços, devolvendo a vez à tela
  useEffect(() => {
    let vivo = true;
    setTabela(null);
    montarTabela(saidasHaPouco(c.hist), () => new Promise((ok) => setTimeout(ok, 0))).then((t) => { if (vivo) setTabela(t); });
    return () => { vivo = false; };
  }, [c.hist]);
  useEffect(() => { const t = setTimeout(() => guardarRegulagem(g.concurso, reg), 150); return () => { clearTimeout(t); guardarRegulagem(g.concurso, reg); }; }, [g.concurso, reg]);

  const ligadas = REGULAVEIS.filter((m) => reg[m]);
  const mudar = (m: Regulavel, p: number | null) => setReg((o) => { const n = { ...o }; if (p === null) delete n[m]; else n[m] = andar(l[m].normal, m, p); return n; });
  const conta = useMemo(() => {
    if (!ligadas.length || !tabela) return null;
    const p = (100 * jogosQueFicam(tabela, reg)) / tabela.total;
    return { p: p >= 10 ? String(Math.round(p)) : p >= 0.1 ? n1(p) : 'menos de 0,1', passam: sorteiosQuePassam(l, reg, VISTOS) };
  }, [reg, tabela, l]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="pn-quadro pn-raiox">
      <div className="pn-raiox-topo"><h2>Raio-X</h2>
        <Abas rotulo="Período" atual={periodo} mudar={setPeriodo} itens={[[1, `Sorteio ${g.concurso}`], [10, 'Últimos 10'], [15, 'Últimos 15'], [20, 'Últimos 20']] as const} />
      </div>
      <div className="pn-relogios">
        {REGULAVEIS.map((m) => {
          const { valores, normal } = l[m], janela = valores.slice(-periodo);
          const media = janela.reduce((a, b) => a + b, 0) / janela.length, ok = janela.filter((v) => dentro(v, normal)).length;
          const v = periodo === 1 ? janela[0] : media, passa = m === 'recentes' ? undefined : g.noFiltro?.[m];
          const texto = periodo > 1 ? (m === 'soma' ? String(Math.round(media)) : n1(media)) : m === 'pares' || m === 'moldura' ? `${v} / ${K - v}` : String(v);
          return (
            <Relogio key={m} m={m} nome={TITULO[m]} valor={v} texto={texto} normal={normal} passos={reg[m] ? reg[m]![0] - normal[0] : null} mudar={(p) => mudar(m, p)}
              foraDoPadrao={periodo === 1 && !ok} etiqueta={periodo === 1 ? (ok ? 'NO PADRÃO' : 'FORA DO PADRÃO') : `${ok} de ${periodo} no padrão`}
              linha={periodo > 1 ? `média dos ${periodo}` : m === 'recentes' ? `nos ${HA_POUCO} sorteios antes` : passa === undefined ? '' : passa ? '✓ passa no filtro' : '✕ não passa no filtro'}
              ativo={aba === m} escolher={() => setAba(m)} />
          );
        })}
      </div>
      <Abas className="pn-raiox-abas" rotulo="Gráfico" atual={aba} mudar={setAba} itens={[...MEDIDAS.map((m) => [m, NOME[m]] as const), ['todas', 'Todas'] as const]} />
      <div className="pn-raiox-frase">
        {!ligadas.length ? <span>Regule o próximo jogo em − e +. Vai para "Meus filtros" e só corta quando você aplicar.</span>
          : !conta ? <span>Contando os 50 milhões de jogos…</span>
            : <><span>{ligadas.length === 1 ? 'Com esta regulagem' : `As ${ligadas.length} juntas`}: ficam <b>{conta.p}%</b> dos jogos; <b>{conta.passam}</b> dos últimos {VISTOS} sorteios passariam.</span><button type="button" onClick={() => setReg({})}>Voltar tudo</button></>}
      </div>
      {aba === 'todas' ? <Todas c={c} /> : <Linha m={aba} c={c} reg={aba === 'sequencia' || aba === 'baixas' ? undefined : reg[aba]} />}
    </section>
  );
}

function Linha({ m, c, reg }: { m: Medida; c: Contas; reg?: Faixa }) {
  const [ref, { w, h }] = useTamanho<HTMLDivElement>();
  const { valores, normal } = c.leituras[m], v = valores.slice(-VISTOS), n0 = valores.length - v.length + 1;
  const u = h / 14, pe = u * 2, topo = u * 2.1, base = h - pe - u * 1.7;
  const [min, max] = m === 'soma' ? [Math.min(...v, normal[0], reg?.[0] ?? 999), Math.max(...v, normal[1], reg?.[1] ?? 0)] : [LIMITES[m][0], Math.max(...v, normal[1], reg?.[1] ?? 0)];
  const y = (x: number) => base - ((x - min) / (max - min || 1)) * (base - topo), x = (i: number) => 22 + (i * (w - 44)) / (v.length - 1);
  const folga = m === 'soma' ? 0 : ((base - topo) / (max - min || 1)) * 0.3;
  const faixa = (f: Faixa) => ({ x: 1, width: Math.max(0, w - 2), y: y(f[1]) - folga, height: Math.max(3, y(f[0]) - y(f[1]) + folga * 2) });
  return (
    <div className="pn-linha" ref={ref}>
      {w > 0 && h > 0 && (
        <svg width={w} height={h} role="img" aria-label={`${NOME[m]} dos últimos ${VISTOS} concursos: ${v.join(', ')}`}>
          <rect className="l-normal" rx="4" {...faixa(normal)} />
          {reg && <rect className="l-jogo" rx="4" {...faixa(reg)} />}
          <polyline points={v.map((a, i) => `${x(i)},${y(a)}`).join(' ')} />
          {v.map((a, i) => {
            const ult = i === v.length - 1, viz = ((v[i - 1] ?? a) + (v[i + 1] ?? a)) / 2, cima = a >= viz;
            return (
              <g key={i} className={`${dentro(a, normal) ? '' : 'fora'} ${ult ? 'ult' : ''}`}>
                <circle cx={x(i)} cy={y(a)} r={ult ? 8 : 6} />
                <text x={x(i)} y={y(a) + (cima ? -u * 0.95 : u * 1.95)}>{a}</text>
                {(v.length - 1 - i) % 2 === 0 && <text className="l-conc" x={x(i)} y={h - 3}>{n0 + i}</text>}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

function Todas({ c }: { c: Contas }) {
  const n = c.hist.length, ini = Math.max(0, n - VISTOS);
  return (
    <div className="pn-todas" role="table" aria-label="Todas as medidas dos últimos 20 concursos">
      <div role="row"><span />{Array.from({ length: n - ini }, (_, i) => <small key={i}>{String(ini + i + 1).slice(-2)}</small>)}</div>
      {MEDIDAS.map((m) => <div role="row" key={m}><span>{NOME[m]}</span>{c.leituras[m].valores.slice(ini).map((v, i) => <b key={i} className={dentro(v, c.leituras[m].normal) ? '' : 'fora'}>{v}</b>)}</div>)}
    </div>
  );
}
