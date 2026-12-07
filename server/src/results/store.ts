// Armazenamento simples em arquivo JSON. Será trocado por banco (Supabase) quando o backend existir.
import { readFile, writeFile, rename } from 'node:fs/promises';
import type { Resultado } from './types.ts';

export async function carregar(path: string): Promise<Resultado[]> {
  const lista = JSON.parse(await readFile(path, 'utf8')) as Resultado[];
  // só concursos regulares: pode haver buraco na numeração (Mega da Virada fica de fora), mas nunca fora de ordem
  lista.forEach((r, i) => { if (!Number.isInteger(r.concurso) || r.concurso < 1 || (i > 0 && r.concurso <= lista[i - 1].concurso) || r.especial) throw new Error(`histórico fora de ordem na posição ${i + 1}`); });
  return lista;
}

export async function salvar(path: string, lista: Resultado[]): Promise<void> {
  const tmp = path + '.tmp';
  await writeFile(tmp, '[\n' + lista.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
  await rename(tmp, path);
}

/** Histórico só com as dezenas, até o concurso `ate` (inclusive). */
export const dezenas = (lista: Resultado[], ate = lista.length) => lista.slice(0, ate).map((r) => r.dezenas);
