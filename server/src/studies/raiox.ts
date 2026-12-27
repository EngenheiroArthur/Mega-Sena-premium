// Contas do Painel da Mega: medidas do sorteio (Raio-X), faixa normal de cada uma, barras dos ciclos,
// quentes e frias, e quantos jogos ficam com as regulagens da pessoa.
// Só contas sobre o histórico oficial (hist[0] = concurso 1). Rodam no aparelho, sem depender do servidor.
import { K, MOLDURA, N, PRIMOS, type Hist } from './painel.ts';

const TODAS = Array.from({ length: N }, (_, i) => i + 1);

// ---------- medidas ----------
export type Medida = 'pares' | 'soma' | 'recentes' | 'primos' | 'moldura' | 'sequencia' | 'baixas';
export type Faixa = [number, number];
export const MEDIDAS: Medida[] = ['soma', 'pares', 'recentes', 'primos', 'moldura', 'sequencia', 'baixas'];
/** as cinco medidas que têm relógio e regulagem, na ordem da tela */
export type Regulavel = 'pares' | 'soma' | 'recentes' | 'primos' | 'moldura';
export const REGULAVEIS: Regulavel[] = ['pares', 'soma', 'recentes', 'primos', 'moldura'];
/** menor e maior valor possível de cada medida */
export const LIMITES: Record<Medida, Faixa> = { pares: [0, 6], soma: [21, 345], recentes: [0, 6], primos: [0, 6], moldura: [0, 6], sequencia: [1, 6], baixas: [0, 6] };

/** "Saíram há pouco": quantas das 6 já tinham saído em algum dos 5 concursos de antes. */
export const HA_POUCO = 5;
/** as dezenas que saíram nos últimos 5 concursos antes do índice `ate` (sem ele) */
export const saidasHaPouco = (hist: Hist, ate = hist.length): number[] => [...new Set(hist.slice(Math.max(0, ate - HA_POUCO), ate).flat())];

/** Mede um jogo de 6 dezenas; `haPouco` são as dezenas dos 5 concursos de antes (só essa medida precisa). */
export function medir(ds: readonly number[], m: Medida, haPouco: readonly number[]): number {
  switch (m) {
    case 'pares': return ds.filter((d) => d % 2 === 0).length;
    case 'soma': return ds.reduce((a, b) => a + b, 0);
    case 'recentes': return ds.filter((d) => haPouco.includes(d)).length;
    case 'primos': return ds.filter((d) => PRIMOS.has(d)).length;
    case 'moldura': return ds.filter((d) => MOLDURA.has(d)).length;
    case 'baixas': return ds.filter((d) => d <= 30).length;
    case 'sequencia': {
      const s = [...ds].sort((a, b) => a - b);
      let maior = 1, c = 1;
      for (let i = 1; i < s.length; i++) { c = s[i] === s[i - 1] + 1 ? c + 1 : 1; maior = Math.max(maior, c); }
      return maior;
    }
  }
}

/** Faixa normal: na soma, a metade do meio dos sorteios; nas contagens, a menor faixa seguida que
 *  junta pelo menos 2 de cada 3 sorteios (na Mega: pares 2 a 4, primos 1 a 3, moldura 2 a 4...). */
export function faixaNormal(valores: readonly number[], m: Medida): Faixa {
  const n = valores.length;
  if (m === 'soma') { const s = [...valores].sort((a, b) => a - b); return [s[Math.floor(n * 0.25)], s[Math.floor(n * 0.75)]]; }
  const [min, max] = LIMITES[m], conta = Array(max + 1).fill(0);
  for (const v of valores) conta[v]++;
  for (let larg = 1; larg <= max - min + 1; larg++) {
    let melhor = -1, ini = min;
    for (let a = min; a + larg - 1 <= max; a++) { let s = 0; for (let v = a; v < a + larg; v++) s += conta[v]; if (s > melhor) { melhor = s; ini = a; } }
    if (melhor * 3 >= n * 2) return [ini, ini + larg - 1];
  }
  return [min, max];
}

export interface Leitura { valores: number[]; normal: Faixa }
/** Os valores de cada medida em todos os concursos (os 5 primeiros não têm 5 concursos antes e ficam fora da faixa) e a faixa normal. */
export function leituras(hist: Hist): Record<Medida, Leitura> {
  const r = {} as Record<Medida, Leitura>;
  for (const m of MEDIDAS) {
    const valores = hist.map((s, i) => medir(s, m, m === 'recentes' ? saidasHaPouco(hist, i) : []));
    r[m] = { valores, normal: faixaNormal(m === 'recentes' ? valores.slice(HA_POUCO) : valores, m) };
  }
  return r;
}
/** Quantas dezenas voltaram a sair depois de 20 ou mais concursos sem sair: 0 ou 1 em 85% dos sorteios até o 3099. */
export const NORMAL_VOLTARAM: Faixa = [0, 1];
export const dentro = (v: number, [a, b]: Faixa) => v >= a && v <= b;

// ---------- quantos jogos ficam ----------
export type Regulagem = Partial<Record<Regulavel, Faixa>>;
/** Quantos dos 50.063.860 jogos têm cada combinação de pares, primos, moldura, saíram há pouco e soma. */
export interface Tabela { celulas: { pares: number; primos: number; moldura: number; recentes: number; acum: Float64Array }[]; total: number }
const SOMA_MAX = 345;

/** Monta a tabela dezena por dezena (sem listar os 50 milhões de jogos). `pausa` devolve a vez à tela. */
export async function montarTabela(haPouco: readonly number[], pausa?: () => Promise<void>): Promise<Tabela> {
  // estado[k]: jogos parciais com k dezenas, separados por (pares, primos, moldura, saíram há pouco) e pela soma
  const estado: Map<number, Float64Array>[] = Array.from({ length: K + 1 }, () => new Map());
  estado[0].set(0, Float64Array.of(1));
  const tamanho = (k: number) => Math.min(SOMA_MAX, k * N) + 1;
  for (const d of TODAS) {
    const passo = (d % 2 === 0 ? 1 : 0) + (PRIMOS.has(d) ? 7 : 0) + (MOLDURA.has(d) ? 49 : 0) + (haPouco.includes(d) ? 343 : 0);
    for (let k = K - 1; k >= 0; k--) {
      for (const [c, de] of estado[k]) {
        let para = estado[k + 1].get(c + passo);
        if (!para) { para = new Float64Array(tamanho(k + 1)); estado[k + 1].set(c + passo, para); }
        const fim = Math.min(de.length, para.length - d);
        for (let s = 0; s < fim; s++) if (de[s]) para[s + d] += de[s];
      }
    }
    if (pausa && d % 6 === 0) await pausa();
  }
  let total = 0;
  const celulas = [...estado[K]].map(([c, v]) => {
    const acum = new Float64Array(v.length);
    let a = 0;
    for (let s = 0; s < v.length; s++) { a += v[s]; acum[s] = a; }
    total += a;
    return { pares: c % 7, primos: Math.floor(c / 7) % 7, moldura: Math.floor(c / 49) % 7, recentes: Math.floor(c / 343), acum };
  });
  return { celulas, total };
}

/** Quantos jogos passam nas regulagens juntas. */
export function jogosQueFicam(t: Tabela, r: Regulagem): number {
  const [s0, s1] = r.soma ?? LIMITES.soma;
  let n = 0;
  for (const c of t.celulas) {
    if (r.pares && !dentro(c.pares, r.pares)) continue;
    if (r.primos && !dentro(c.primos, r.primos)) continue;
    if (r.moldura && !dentro(c.moldura, r.moldura)) continue;
    if (r.recentes && !dentro(c.recentes, r.recentes)) continue;
    n += c.acum[Math.min(s1, c.acum.length - 1)] - (s0 > 0 ? c.acum[Math.min(s0 - 1, c.acum.length - 1)] : 0);
  }
  return n;
}

/** Quantos dos últimos `quantos` sorteios passariam nas regulagens juntas. */
export function sorteiosQuePassam(l: Record<Medida, Leitura>, r: Regulagem, quantos = 20): number {
  const n = l.soma.valores.length;
  let v = 0;
  for (let i = Math.max(0, n - quantos); i < n; i++) if (REGULAVEIS.every((m) => !r[m] || dentro(l[m].valores[i], r[m]!))) v++;
  return v;
}

/** começo e fim de cada relógio: fora daí quase não há sorteio (soma) */
export const MOSTRADOR: Record<Regulavel, Faixa> = { pares: [0, 6], soma: [78, 288], recentes: [0, 6], primos: [0, 6], moldura: [0, 6] };
/** Anda a regulagem `passos` a partir da faixa normal, sem sair do mostrador do relógio. */
export function andar(normal: Faixa, m: Regulavel, passos: number): Faixa {
  const [min, max] = MOSTRADOR[m], p = Math.max(min - normal[0], Math.min(max - normal[1], passos));
  return [normal[0] + p, normal[1] + p];
}

// ---------- barras dos ciclos ----------
export interface Barra { concurso: number; concursos: number }
export interface BarrasCiclo {
  /** últimos ciclos fechados: concurso em que fechou e quantos concursos durou */
  barras: Barra[];
  media: number; maior: number; fechados: number;
  /** ciclo aberto hoje: quantos concursos já tem (0 quando fechou no último) */
  hoje: number;
}
const resumo = (f: Barra[], hoje: number, quantas: number): BarrasCiclo => ({
  barras: f.slice(-quantas), fechados: f.length, hoje,
  media: f.length ? f.reduce((s, x) => s + x.concursos, 0) / f.length : 0,
  maior: f.reduce((m, x) => Math.max(m, x.concursos), hoje),
});

/** Ciclo das dezenas (ou das ausentes): uma barra por ciclo fechado. */
export function barrasCiclo(hist: Hist, ausentes = false, quantas = 9): BarrasCiclo {
  const f: Barra[] = [];
  let visto = new Set<number>(), inicio = 0;
  hist.forEach((s, i) => {
    if (ausentes) { for (const d of TODAS) if (!s.includes(d)) visto.add(d); } else for (const d of s) visto.add(d);
    if (visto.size === N) { f.push({ concurso: i + 1, concursos: i - inicio + 1 }); visto = new Set(); inicio = i + 1; }
  });
  return resumo(f, hist.length - inicio, quantas);
}

/** Ciclo inverso: uma barra cada vez que saiu a dezena que faltava (e não uma por concurso, que só sobe
 *  de um em um). O tamanho é quantos concursos, contando o que completou, tinham as 60 dezenas. */
export function barrasInverso(hist: Hist, quantas = 9): BarrasCiclo & { fechouAgora: boolean; fechou: number[] } {
  const ultimo = Array(N + 1).fill(-1), f: Barra[] = [];
  let fechou: number[] = [], menor = -1;
  const maisAntiga = () => { let m = Infinity; for (const d of TODAS) if (ultimo[d] < m) m = ultimo[d]; return m; };
  hist.forEach((s, i) => {
    fechou = [];
    if (menor >= 0) {
      const faltavam = TODAS.filter((d) => ultimo[d] === menor);
      if (faltavam.every((d) => s.includes(d))) { fechou = faltavam; f.push({ concurso: i + 1, concursos: i - menor }); }
    }
    for (const d of s) ultimo[d] = i;
    menor = maisAntiga();
  });
  return { ...resumo(f, hist.length - 1 - menor, quantas), fechouAgora: fechou.length > 0, fechou };
}

// ---------- quentes, frias e em sequência ----------
/** Na Mega cada dezena sai em média 1 vez a cada 10 concursos:
 *  quente = 3 vezes ou mais nos últimos 10 (o triplo da média); fria = nenhuma vez nos últimos 20. */
export const QUENTE = { janela: 10, vezes: 3 }, FRIA = { janela: 20 }, SEGUIDAS = 2;
export interface Ritmo { dezena: number; vezes: number; atraso: number; seguidas: number }
export function ritmo(hist: Hist): Ritmo[] {
  const n = hist.length;
  return TODAS.map((dezena) => {
    let vezes = 0, atraso = 0, seguidas = 0;
    for (let i = Math.max(0, n - QUENTE.janela); i < n; i++) if (hist[i].includes(dezena)) vezes++;
    for (let i = n - 1; i >= 0 && !hist[i].includes(dezena); i--) atraso++;
    for (let i = n - 1; i >= 0 && hist[i].includes(dezena); i--) seguidas++;
    return { dezena, vezes, atraso, seguidas };
  });
}
export const quentes = (r: Ritmo[]) => r.filter((x) => x.vezes >= QUENTE.vezes).sort((a, b) => b.vezes - a.vezes || a.dezena - b.dezena);
export const frias = (r: Ritmo[]) => r.filter((x) => x.atraso >= FRIA.janela).sort((a, b) => b.atraso - a.atraso || a.dezena - b.dezena);
export const emSequencia = (r: Ritmo[]) => r.filter((x) => x.seguidas >= SEGUIDAS).sort((a, b) => b.seguidas - a.seguidas || a.dezena - b.dezena);

// ---------- combinação consultada ----------
/** Janelas que dizem alguma coisa para cada tamanho: na Mega uma dupla sai a cada 118 concursos em média,
 *  e um trio a cada 1.711, então os últimos 5 ou 10 estariam sempre zerados. */
export const janelasDe = (k: number, total: number): number[] =>
  (k === 1 ? [10, 20, 30, 50, 100, 200] : k === 2 ? [50, 100, 200, 300, 500, 1000] : [100, 500, 1000, 1500, 2000]).filter((j) => j < total).concat(k > 2 ? [total] : []);
export const vezesNosUltimos = (hist: Hist, ds: readonly number[], j: number) => { let v = 0; for (let i = Math.max(0, hist.length - j); i < hist.length; i++) if (ds.every((d) => hist[i].includes(d))) v++; return v; };

/** Em quantos concursos saíram juntas 0, 1, 2... das dezenas escolhidas, e o último concurso de cada caso. */
export function juntasNoMesmo(hist: Hist, ds: readonly number[]): { quantas: number; vezes: number; ultimo: number }[] {
  const r = Array.from({ length: ds.length + 1 }, (_, quantas) => ({ quantas, vezes: 0, ultimo: 0 }));
  hist.forEach((s, i) => { const x = r[ds.filter((d) => s.includes(d)).length]; x.vezes++; x.ultimo = i + 1; });
  return r;
}
