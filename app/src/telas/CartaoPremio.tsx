import type { Premio } from '../api';
import { p2, faixaPremio } from '../comum';

// Prêmio completo de um concurso (tela Conferir).
const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
const reaisCent = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function CartaoPremio({ p, concurso }: { p: Premio; concurso: number }) {
  const atual = p.concurso === concurso;
  const g6 = p.faixas.find((f) => f.acertos === 6);
  return (
    <div className="card premio">
      {atual && (
        <div className="premio-res">
          <small>Concurso {p.concurso} · {p.data}</small>
          <b className={p.acumulou ? 'acumulou' : ''}>{p.acumulou ? 'ACUMULOU!' : `${g6?.ganhadores ?? 0} ${g6?.ganhadores === 1 ? 'ganhador' : 'ganhadores'} da sena`}</b>
          {!p.acumulou && p.locais.length > 0 && <small>{p.locais.join(' · ')}</small>}
          {p.ordem.length > 0 && <small>Ordem do sorteio: {p.ordem.map(p2).join(' · ')}{p.arrecadado ? ` · arrecadação ${reais(p.arrecadado)}` : ''}</small>}
          {p.faixas.length > 0 && <table className="premio-faixas"><thead><tr><th>Acertos</th><th>Ganhadores</th><th>Prêmio</th></tr></thead><tbody>{p.faixas.map((f) => (
            <tr key={f.acertos}><td>{faixaPremio(f.acertos)} <small>({f.acertos} acertos)</small></td><td>{f.ganhadores.toLocaleString('pt-BR')}</td><td>{f.ganhadores ? reaisCent(f.premio) : '–'}</td></tr>
          ))}</tbody></table>}
        </div>
      )}
      {p.proximo && <div className="premio-prox">
        <small>Estimativa para {p.proximo.data} · Concurso {p.proximo.concurso}</small>
        <b>{reais(p.proximo.estimativa)}</b>
        {p.proximo.acumulado ? <small>Acumulado para a sena: {reais(p.proximo.acumulado)}</small> : null}
        {p.proximo.especial ? <small>Acumulado para a Mega da Virada: {reais(p.proximo.especial)}</small> : null}
      </div>}
      <p className="aviso" style={{ margin: '8px 0 0' }}>Valores divulgados pela CAIXA. Confira sempre no site oficial.</p>
    </div>
  );
}
