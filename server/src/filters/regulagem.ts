// Regulagem do Filtro Inteligente: segunda etapa, depois do autoUpdate.
// O autoUpdate atualiza cada filtro com o último resultado, um por um. Aqui os grupos do momento (linhas, ciclo,
// média zero, fortes, fracas e último concurso) são olhados JUNTOS: a faixa de cada um sai da quantidade de dezenas
// que ele tem hoje, e a soma do corte de todos fica no mesmo ponto a cada concurso (o piso).
import { toMask, pc } from '../engine/bits.ts';
import { chanceNoGrupo, type Dinamico, type Filter } from './clg.ts';

export interface RegulagemOpcoes {
  /** parte dos sorteios possíveis que os grupos juntos têm de cobrir, no mínimo (ex.: 0.90) */
  piso: number;
  /** cobertura mínima de cada filtro sozinho (critério dos 95%) */
  pisoFiltro?: number;
  /** grupos regulados; sem: todos os dinâmicos e o último concurso */
  grupos?: ReadonlyArray<Dinamico | 'ULT'>;
}
export interface Faixa { nome: string; dezenas: number; antes: [number, number]; depois: [number, number] }
export interface Regulagem { cobertura: number; faixas: Faixa[] }

export const AMOSTRA = 40_000;
let sorteios: { lo: Int32Array; hi: Int32Array } | null = null;

/** 40 mil sorteios ao acaso, sempre os mesmos (mesma semente do painel), para medir as faixas juntas. */
export function amostraSorteios(): { lo: Int32Array; hi: Int32Array } {
  if (sorteios) return sorteios;
  let z = 20261225;
  const rnd = () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lo = new Int32Array(AMOSTRA), hi = new Int32Array(AMOSTRA), b = Array.from({ length: 60 }, (_, i) => i + 1);
  for (let i = 0; i < AMOSTRA; i++) {
    for (let j = 0; j < 6; j++) { const r = j + Math.floor(rnd() * (60 - j)); [b[j], b[r]] = [b[r], b[j]]; }
    const m = toMask(b.slice(0, 6)); lo[i] = m.lo; hi[i] = m.hi;
  }
  return (sorteios = { lo, hi });
}

/** Faixa de um grupo de n dezenas que perde no máximo `e` dos sorteios em cada ponta. */
export function faixaPorTamanho(n: number, e: number): [number, number] {
  const teto = Math.min(6, n);
  let a = 0, b = teto, c = chanceNoGrupo(n, 0);
  while (a < b && c <= e + 1e-9) c += chanceNoGrupo(n, ++a);
  c = chanceNoGrupo(n, b);
  while (b > a && c <= e + 1e-9) c += chanceNoGrupo(n, --b);
  return [a, b];
}

const coberta = (n: number, [a, b]: [number, number]) => { let s = 0; for (let k = a; k <= b; k++) s += chanceNoGrupo(n, k); return s; };

/** Quanto dos sorteios possíveis cabe em todas as faixas ao mesmo tempo. */
export function coberturaConjunta(grupos: ReadonlyArray<{ nums: readonly number[]; min: number; max: number }>): number {
  const A = amostraSorteios(), G = grupos.map((g) => ({ ...toMask(g.nums), min: g.min, max: g.max }));
  let ok = 0;
  fora: for (let i = 0; i < AMOSTRA; i++) {
    for (const g of G) { const c = pc(A.lo[i] & g.lo) + pc(A.hi[i] & g.hi); if (c < g.min || c > g.max) continue fora; }
    ok++;
  }
  return ok / AMOSTRA;
}

/**
 * Regula as faixas (altera os filtros). Chamar depois do autoUpdate.
 * Todos os grupos podem perder no máximo o mesmo pedaço `e` em cada ponta; escolhe o maior corte que ainda
 * respeita o piso conjunto e o piso de cada filtro.
 */
export function regular(filters: Filter[], opt: RegulagemOpcoes): Regulagem {
  const pisoFiltro = opt.pisoFiltro ?? 0.95;
  const alvo = filters.filter((f) => f.nums?.length && (f.kind === 'ult' || (f.kind === 'grp' && f.din)) && (!opt.grupos || opt.grupos.includes(f.kind === 'ult' ? 'ULT' : f.din!)));
  const cortes = new Set<number>([0]);
  for (const f of alvo) { let c = 0; for (let k = 0; k < Math.min(6, f.nums!.length); k++) { c += chanceNoGrupo(f.nums!.length, k); cortes.add(c); cortes.add(1 - c); } }
  const faixa = (n: number, e: number): [number, number] => {
    // se as duas pontas juntas passarem do limite do filtro, aperta menos só este grupo
    let x = e, r = faixaPorTamanho(n, x);
    while (coberta(n, r) < pisoFiltro - 1e-9) { x = x / 2 < 1e-6 ? 0 : x / 2; r = faixaPorTamanho(n, x); if (!x) break; }
    return r;
  };
  let melhor: { x: [number, number][]; j: number } = { x: alvo.map((f) => [0, Math.min(6, f.nums!.length)]), j: 1 }, ult = '';
  for (const e of [...cortes].filter((c) => c < 0.15).sort((a, b) => a - b)) {
    const x = alvo.map((f) => faixa(f.nums!.length, e)), t = JSON.stringify(x);
    if (t === ult) continue;
    ult = t;
    const j = coberturaConjunta(alvo.map((f, i) => ({ nums: f.nums!, min: x[i][0], max: x[i][1] })));
    if (j < opt.piso) break;
    melhor = { x, j };
  }
  const faixas = alvo.map((f, i): Faixa => {
    const antes: [number, number] = [f.min, f.max];
    [f.min, f.max] = melhor.x[i];
    f.semEfeito = f.min === 0 && f.max >= Math.min(6, f.nums!.length);
    return { nome: f.name, dezenas: f.nums!.length, antes, depois: [f.min, f.max] };
  });
  return { cobertura: melhor.j, faixas };
}
