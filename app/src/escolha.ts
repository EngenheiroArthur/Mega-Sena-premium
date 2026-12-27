// Escolha de dezenas do app inteiro (quatro toques). O que se marca em qualquer tela aparece igual nas outras
// e no "Faça seu jogo", e o limite do painel numérico vale em todas. Sobrevive à troca de menu
// (e a recarregar a página, enquanto a aba do navegador estiver aberta).
import { useSyncExternalStore } from 'react';
import { K, N, p2 } from './comum';

/** 0 normal, 1 fixa, 2 variável, 3 excluída (não entra em sorteio nem em atalho) */
export type Estado = 0 | 1 | 2 | 3;
export interface Meta { total: number; fixas: number }
export interface Escolha { cartao: Estado[]; meta: Meta | null }

/** máximo de dezenas de uma aposta da Mega-Sena */
export const MAX_APOSTA = 20;
export const MAX_FIXAS = K - 1;
/** precisam sobrar pelo menos 6 dezenas para um jogo */
const MAX_EXCLUIDAS = N - K;
const CHAVE = 'ntm-escolha';

function ler(): Escolha {
  try {
    const e = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null') as Escolha | null;
    if (e && Array.isArray(e.cartao) && e.cartao.length === N && e.cartao.every((x) => x === 0 || x === 1 || x === 2 || x === 3)) return e;
  } catch { /* sem armazenamento: começa vazio */ }
  return { cartao: Array(N).fill(0), meta: null };
}

let atual: Escolha = ler();
/** o cartão de antes do Limpar, enquanto nada mais for marcado */
let antes: Estado[] | null = null;
const ouvintes = new Set<() => void>();
export const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
const avisarTodos = () => ouvintes.forEach((f) => f());
export const escolha = () => atual;
export function guardar(e: Partial<Escolha>) {
  if (e.cartao) antes = null;
  atual = { ...atual, ...e };
  try { sessionStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem armazenamento: vale até fechar o app */ }
  avisarTodos();
}

/** entra no jogo: fixa ou variável */
export const noJogo = (e: Estado) => e === 1 || e === 2;
/** dezenas que entram no jogo (fixas e variáveis), em ordem */
export const marcadas = (c: Estado[]) => c.flatMap((e, i) => (noJogo(e) ? [i + 1] : []));
export const quantas = (c: Estado[], e: Estado) => c.filter((x) => x === e).length;
/** quantas dezenas a pessoa pode marcar: o que travou no painel numérico, ou até o máximo de uma aposta */
export const limite = () => Math.max(1, atual.meta?.total ?? MAX_APOSTA);

/** recado curto do toque (aparece por cima da tela, sem empurrar nada) */
let recado = { texto: '', n: 0 };
export const avisar = (texto: string) => { recado = { texto, n: recado.n + 1 }; avisarTodos(); };

export const useCartao = () => useSyncExternalStore(ouvir, () => atual.cartao);
export const useMeta = () => useSyncExternalStore(ouvir, () => atual.meta);
export const useEstado = (d: number) => useSyncExternalStore(ouvir, () => atual.cartao[d - 1]);
export const useRecado = () => useSyncExternalStore(ouvir, () => recado);
export const usePodeDesfazer = () => useSyncExternalStore(ouvir, () => antes !== null);

const PROXIMO: Record<Estado, Estado> = { 0: 2, 2: 1, 1: 3, 3: 0 };
let ensinou = false;

/** Um toque: variável. Dois: fixa. Três: excluída. Quatro: volta ao normal.
 *  `livre`: no Faça seu jogo, sem número travado no painel, o fechamento aceita mais de 20 dezenas. */
export function tocar(d: number, livre = false) {
  const c = atual.cartao, e = c[d - 1], n = marcadas(c).length, m = atual.meta, fixas = quantas(c, 1);
  let novo = PROXIMO[e], meta = m, texto = '';
  if (novo === 2 && n >= limite() && !(livre && !m)) {
    avisar(m ? `Você escolheu jogar com ${m.total} dezenas. Tire uma, ou aumente no Painel numérico.` : `Já são ${n} dezenas. Uma aposta da Mega-Sena vai até ${MAX_APOSTA}; para fechar com mais, marque no Faça seu jogo.`);
    return;
  }
  if (novo === 1) {
    // não cabe mais fixa: passa para a excluída, para a dezena não ficar presa
    if (fixas >= MAX_FIXAS) { novo = 3; texto = `Já são ${MAX_FIXAS} fixas, o máximo. A ${p2(d)} foi para excluída.`; }
    // fixa a mais não aumenta o custo: o painel numérico acompanha em vez de travar
    else if (m && fixas >= m.fixas) { meta = { ...m, fixas: fixas + 1 }; texto = `O Painel numérico foi ajustado para ${fixas + 1} ${fixas ? 'fixas' : 'fixa'}.`; }
  }
  if (novo === 3 && quantas(c, 3) >= MAX_EXCLUIDAS) { novo = 0; texto = `No máximo ${MAX_EXCLUIDAS} excluídas: precisam sobrar ${K} dezenas para o jogo.`; }
  if (!texto && !ensinou) texto = `${p2(d)}: 1 toque variável, 2 fixa, 3 excluída, 4 volta ao normal.`;
  ensinou = true;
  if (texto) recado = { texto, n: recado.n + 1 };
  guardar({ cartao: c.map((x, i) => (i === d - 1 ? novo : x)), meta });
}

/** Marca uma lista de uma vez (atalhos). Excluída não volta por atalho; devolve quantas não couberam. */
export function marcarVarias(ds: readonly number[], novo: 1 | 2 | 3) {
  const c = atual.cartao.slice(), m = atual.meta;
  let n = marcadas(c).length, fx = quantas(c, 1), ex = quantas(c, 3), semLugar = 0, excluidas = 0;
  for (const d of ds) {
    const e = c[d - 1];
    if (e === novo) continue;
    if (e === 3) { excluidas++; continue; }
    if (novo === 3 ? ex >= MAX_EXCLUIDAS : (m && e === 0 && n >= m.total) || (novo === 1 && fx >= (m?.fixas ?? MAX_FIXAS))) { semLugar++; continue; }
    if (e === 1) fx--;
    if (novo === 1) fx++;
    if (novo === 3) { ex++; if (noJogo(e)) n--; } else if (e === 0) n++;
    c[d - 1] = novo;
  }
  guardar({ cartao: c });
  return { semLugar, excluidas };
}

/** Limpa tudo, inclusive as excluídas; logo depois dá para desfazer. */
export function limpar() {
  const c = atual.cartao;
  if (!c.some(Boolean)) return;
  guardar({ cartao: Array(N).fill(0) });
  antes = c;
  avisarTodos();
}
export function desfazerLimpar() { if (antes) guardar({ cartao: antes }); }
