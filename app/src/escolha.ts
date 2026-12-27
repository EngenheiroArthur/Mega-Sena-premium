// Escolha de dezenas compartilhada entre as telas: o que se marca em "Estatística e dados" aparece no
// "Faça seu jogo" e vice-versa, e o limite do painel numérico vale nas duas. Sobrevive à troca de menu
// (e a recarregar a página, enquanto a aba do navegador estiver aberta).
import { N } from './comum';

export type Estado = 0 | 1 | 2; // não usada, fixa, variável
export interface Meta { total: number; fixas: number }
export interface Escolha { cartao: Estado[]; meta: Meta | null }

/** máximo de dezenas de uma aposta da Mega-Sena */
export const MAX_APOSTA = 20;
const CHAVE = 'ntm-escolha';

function ler(): Escolha {
  try {
    const e = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null') as Escolha | null;
    if (e && Array.isArray(e.cartao) && e.cartao.length === N && e.cartao.every((x) => x === 0 || x === 1 || x === 2)) return e;
  } catch { /* sem armazenamento: começa vazio */ }
  return { cartao: Array(N).fill(0), meta: null };
}

let atual: Escolha = ler();
const ouvintes = new Set<() => void>();
/** avisa quando a escolha muda (contador do menu) */
export const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const escolha = () => atual;
export function guardar(e: Partial<Escolha>) {
  atual = { ...atual, ...e };
  try { sessionStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem armazenamento: vale até fechar o app */ }
  ouvintes.forEach((f) => f());
}
/** dezenas marcadas (fixas e variáveis), em ordem */
export const marcadas = (c: Estado[]) => c.flatMap((e, i) => (e ? [i + 1] : []));
/** quantas dezenas a pessoa pode marcar: o que travou no painel numérico, ou até o máximo de uma aposta */
export const limite = () => Math.max(1, atual.meta?.total ?? MAX_APOSTA);
