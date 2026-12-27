// Regulagem dos relógios do Raio-X (Painel). Preenche "Meus filtros" no Faça seu jogo e vale só até o
// próximo resultado. Não corta nada sozinha: o corte acontece quando a pessoa toca em Aplicar.
import { REGULAVEIS, type Regulagem } from '../../server/src/studies/raiox.ts';

const CHAVE = 'ntm-regulagem';
interface Guardada { concurso: number; faixas: Regulagem }
const valida = (f: unknown): f is Regulagem => !!f && typeof f === 'object' && Object.values(f).every((x) => Array.isArray(x) && x.length === 2 && x.every((n) => Number.isInteger(n)));

export function lerRegulagem(concurso: number): Regulagem {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Guardada | null;
    if (g && g.concurso === concurso && valida(g.faixas)) return Object.fromEntries(REGULAVEIS.flatMap((m) => (g.faixas[m] ? [[m, g.faixas[m]]] : [])));
  } catch { /* sem armazenamento */ }
  return {};
}
export function guardarRegulagem(concurso: number, faixas: Regulagem) {
  try {
    if (Object.keys(faixas).length) localStorage.setItem(CHAVE, JSON.stringify({ concurso, faixas } satisfies Guardada));
    else localStorage.removeItem(CHAVE);
  } catch { /* sem armazenamento: vale enquanto o Painel estiver aberto */ }
}
