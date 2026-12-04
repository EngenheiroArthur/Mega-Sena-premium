// Montagem do bolão: 1º fechamento (só matemática), 2º filtros da programação sobre os jogos do fechamento.
import { Cnk, toMask } from './bits.ts';
import { run, falhas, type Compiled, SEM_FILTROS } from './generate.ts';
import { fechar, GARANTIA, type TipoFechamento } from './fechamento.ts';
import { obterMatriz } from './matrizes.ts';

export interface PedidoBolao {
  fixas: number[];
  variaveis: number[];
  /** sena = todas as combinações; quina/quadra = fechamento reduzido com garantia */
  tipo: TipoFechamento;
  /** quantos filtros cada jogo pode reprovar */
  tolerancia?: number;
}

export interface Bolao {
  tipo: TipoFechamento;
  garantia: number;
  /** jogos do fechamento antes dos filtros */
  fechamento: number;
  /** jogos aprovados nos filtros */
  total: number;
  jogos: number[][];
  truncado: boolean;
}

export function montarBolao(p: PedidoBolao, F: Compiled = SEM_FILTROS, opt: { limite?: number; pastaMatrizes?: string } = {}): Bolao {
  const tol = p.tolerancia ?? 0, limite = opt.limite ?? Infinity;
  const k = 6 - p.fixas.length;
  if (p.tipo === 'sena') {
    // fechamento completo: o gerador percorre as combinações e filtra no caminho
    const r = run(F, tol, p.fixas, p.variaveis, { limite });
    return { tipo: 'sena', garantia: 6, fechamento: Cnk(p.variaveis.length, k), total: r.total, jogos: r.jogos, truncado: r.total > r.jogos.length };
  }
  const jogos = fechar(p.tipo, p.fixas, p.variaveis, (v, kk, t) => obterMatriz(v, kk, t, opt.pastaMatrizes));
  const cnt = new Int32Array(7), ok: number[][] = [];
  let total = 0;
  for (const j of jogos) {
    const m = toMask(j);
    if (falhas(F, j, m.lo, m.hi, tol, cnt) <= tol) { total++; if (ok.length < limite) ok.push(j); }
  }
  return { tipo: p.tipo, garantia: GARANTIA[p.tipo], fechamento: jogos.length, total, jogos: ok, truncado: total > ok.length };
}
