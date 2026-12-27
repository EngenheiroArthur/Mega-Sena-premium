import type { Geral } from '../../api';
import { K, p2, TODAS } from '../../comum';
import { dentro, type Medida } from '../../../../server/src/studies/raiox.ts';
import type { Contas } from './dados';

/** Bilhete de papel do último sorteio: desenho nosso, só leitura, na ordem do volante da Mega (6 linhas de 10). */
export function Bilhete({ g, pc }: { g: Geral; pc?: boolean }) {
  const v = g.ultimo.voltaram;
  return (
    <div className="pn-bilhete">
      <header><b>ÚLTIMO SORTEIO</b><span>Mega-Sena · Concurso <b>{g.concurso}</b> · {g.data}</span></header>
      <div className="pn-bilhete-corpo">
        <div className="pn-volante" role="img" aria-label={`Dezenas sorteadas: ${g.ultimo.dezenas.map(p2).join(', ')}`}>
          {TODAS.map((d) => <i key={d} className={g.ultimo.dezenas.includes(d) ? 'saiu' : ''}>{p2(d)}</i>)}
        </div>
        <footer>
          <span><i className="saiu" /> saiu</span><span><i /> não saiu</span>
          {pc && <span className="pn-voltaram">voltaram após 20+ sem sair: <b>{v.length ? v.map(p2).join(' ') : 'nenhuma'}</b></span>}
          <b className="pn-assina">Mega-Vision</b>
        </footer>
      </div>
    </div>
  );
}

/** Os seis quadrinhos do sorteio (celular). */
export function Quadrinhos({ g, c }: { g: Geral; c: Contas }) {
  const itens: [Medida, string, (v: number) => string][] = [
    ['pares', 'Pares / ímpares', (v) => `${v} / ${K - v}`], ['soma', 'Soma', String], ['repetidas', 'Repetidas', String],
    ['primos', 'Primos', String], ['moldura', 'Moldura / centro', (v) => `${v} / ${K - v}`],
  ];
  return (
    <div className="pn-seis">
      {itens.map(([m, nome, texto]) => {
        const { valores, normal } = c.leituras[m], v = valores[valores.length - 1], ok = dentro(v, normal);
        return (
          <div key={m} className={ok ? '' : 'fora'}>
            <span>{nome}</span><b>{texto(v)}</b><em>{ok ? 'NO PADRÃO' : 'FORA DO PADRÃO'}</em><span>normal: {m === 'repetidas' ? `${normal[0]} ou ${normal[1]}` : `${normal[0]} a ${normal[1]}`}</span>
          </div>
        );
      })}
      <div><span>Voltaram a sair</span><b className={g.ultimo.voltaram.length ? '' : 'pn-nenhuma'}>{g.ultimo.voltaram.length ? g.ultimo.voltaram.map(p2).join(' ') : 'nenhuma'}</b><span>após 20 ou mais sem sair</span></div>
    </div>
  );
}
