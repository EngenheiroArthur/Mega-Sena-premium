import type { Geral, Premio as TPremio } from '../../api';
import { ehVirada } from './dados';
import { Cabe, fmt } from './pecas';

const reais = (v: number, cent = false) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: cent ? 2 : 0, maximumFractionDigits: cent ? 2 : 0 })}`;
const NOMES: Record<number, string> = { 6: 'Sena', 5: 'Quina', 4: 'Quadra' };
const Pessoa = () => <svg className="pn-pessoa" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 8a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM1.5 15c.4-3.4 3-5 6.5-5s6.1 1.6 6.5 5z" fill="currentColor" /></svg>;

/** Acumulou de verdade? Na Mega da Virada o prêmio não acumula, mesmo sem ganhador da sena. */
export const acumulou = (p?: TPremio | null) => !!p && p.acumulou && !ehVirada(p.data);

function Situacao({ p, curto }: { p: TPremio; curto: boolean }) {
  const g6 = p.faixas.find((f) => f.acertos === 6)?.ganhadores ?? 0;
  if (acumulou(p)) return <p className="pn-situacao"><b className="pn-acumulou">ACUMULOU!</b> <span>ninguém fez a sena</span></p>;
  if (!p.faixas.length) return null;
  if (!g6) return <p className="pn-situacao"><b>Sena sem ganhador</b> <span>na Mega da Virada o prêmio vai para a quina</span></p>;
  const max = curto ? 2 : 4, resto = p.locais.length - max;
  return (
    <p className="pn-situacao">
      <b>{fmt(g6)} {g6 === 1 ? 'ganhador' : 'ganhadores'} da sena</b>{' '}
      <span title={p.locais.join(' · ')}>{p.locais.slice(0, max).join(' · ')}{resto > 0 && ` e mais ${resto} ${resto === 1 ? 'lugar' : 'lugares'}`}</span>
    </p>
  );
}

export function Premio({ g, pc }: { g: Geral; pc?: boolean }) {
  const p = g.premio?.concurso === g.concurso ? g.premio : null, prox = g.premio?.proximo ?? null;
  const virada = ehVirada(prox?.data);
  const titulo = <div className="pn-premio-tit"><h1>Painel Mega-Sena</h1><span>Concurso {g.concurso} · {g.data}</span></div>;
  const valor = prox && (
    <div className="pn-premio-valor">
      <span className="pn-premio-prox">Estimativa para {prox.data} · Concurso {prox.concurso}</span>
      <Cabe className="pn-ouro">{prox.estimativa ? reais(prox.estimativa) : 'A CAIXA ainda não informou'}</Cabe>
      {virada ? <span className="pn-premio-extra"><b>Mega da Virada</b>{prox.especial ? ` · já acumulados ${reais(prox.especial)}` : ''}</span>
        : prox.especial ? <span className="pn-premio-extra">Acumulado para a Mega da Virada: <b>{reais(prox.especial)}</b></span> : null}
    </div>
  );
  const faixas = p && p.faixas.length > 0 && (
    <div className="pn-faixas">{p.faixas.map((f) => (
      <div key={f.acertos}><span>{NOMES[f.acertos]}</span><b>{f.ganhadores ? reais(f.premio, true) : 'sem ganhador'}</b><span><Pessoa /> {fmt(f.ganhadores)}</span></div>
    ))}</div>
  );
  const fonte = g.aguardando
    ? <p className="pn-espera" role="status">Aguardando a CAIXA: resultado do concurso {g.aguardando.concurso} ({g.aguardando.data})</p>
    : <p className="pn-fonte">{pc ? 'Fonte: CAIXA, atualizado após cada sorteio. Confira no site oficial.' : 'Fonte: CAIXA. Confira no site oficial.'}</p>;
  return pc ? (
    <section className="pn-quadro pn-premio">
      <div className="pn-premio-esq">
        <div className="pn-premio-lin">{titulo}<div className="pn-premio-sit">{p && <Situacao p={p} curto />}{fonte}</div></div>
        {faixas}
      </div>
      {valor}
    </section>
  ) : (
    <section className="pn-quadro pn-premio">{titulo}{valor}{p && <Situacao p={p} curto={false} />}{faixas}{fonte}</section>
  );
}
