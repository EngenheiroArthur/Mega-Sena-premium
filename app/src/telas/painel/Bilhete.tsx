import type { Geral } from '../../api';
import { K, p2, TODAS } from '../../comum';
import { dentro, NORMAL_VOLTARAM, type Medida } from '../../../../server/src/studies/raiox.ts';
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
    ['pares', 'Pares / ímpares', (v) => `${v} / ${K - v}`], ['soma', 'Soma', String], ['recentes', 'Saíram há pouco', String],
    ['primos', 'Primos', String], ['moldura', 'Moldura / centro', (v) => `${v} / ${K - v}`],
  ];
  const v = g.ultimo.voltaram, faixa = ([a, b]: readonly number[]) => (b - a === 1 ? `${a} ou ${b}` : `${a} a ${b}`);
  const quadrinho = (id: string, nome: string, valor: string, ok: boolean, normal: string, classe = '') => (
    <div key={id} className={ok ? '' : 'fora'}><span>{nome}</span><b className={classe}>{valor}</b><em>{ok ? 'NO PADRÃO' : 'FORA DO PADRÃO'}</em><span>normal: {normal}</span></div>
  );
  return (
    <div className="pn-seis">
      {itens.map(([m, nome, texto]) => { const { valores, normal } = c.leituras[m], x = valores[valores.length - 1]; return quadrinho(m, nome, texto(x), dentro(x, normal), faixa(normal)); })}
      {quadrinho('voltaram', 'Voltaram a sair', v.length ? v.map(p2).join(' ') : 'nenhuma', dentro(v.length, NORMAL_VOLTARAM), faixa(NORMAL_VOLTARAM), v.length === 1 || v.length === 2 ? '' : 'pn-nenhuma')}
      <p>Saíram há pouco: quantas das 6 tinham saído nos 5 sorteios de antes. Voltaram a sair: dezenas do último sorteio que estavam há 20 ou mais concursos sem sair.</p>
    </div>
  );
}
