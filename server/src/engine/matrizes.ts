// Cache das matrizes de fechamento: dependem só de (v, k, t). Pequenas usam o guloso (melhor);
// grandes usam a versão rápida. Ficam em memória e, se houver pasta, em disco (Int32 little-endian).
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Cnk } from './bits.ts';
import { matrizCobertura, matrizRapida } from './fechamento.ts';

const memoria = new Map<string, Int32Array>();
/** acima disso de conjuntos × vizinhos, usa a versão rápida */
export const LIMITE_GULOSO = 3e7;
/** acima disso a matriz demora: só é usada depois de pré-calculada (npm run matrizes) */
export const LIMITE_NA_HORA = 2e8;

const arquivo = (pasta: string, v: number, k: number, t: number) => join(pasta, `fech-v1-${v}-${k}-${t}.bin`);

/** Custo aproximado: conjuntos × vizinhos de cada um. */
export function custo(v: number, k: number, t: number): number {
  const d = k - t, N = Cnk(v, k);
  const viz = d <= 0 ? 1 : d === 1 ? 1 + k * (v - k) : 1 + k * (v - k) + Cnk(k, 2) * Cnk(v - k, 2);
  return N * viz;
}

export function matrizPronta(v: number, k: number, t: number, pasta?: string): boolean {
  return memoria.has(`${v}-${k}-${t}`) || (!!pasta && existsSync(arquivo(pasta, v, k, t))) || k - t <= 0 || custo(v, k, t) <= LIMITE_NA_HORA;
}

export function obterMatriz(v: number, k: number, t: number, pasta?: string): Int32Array {
  const chave = `${v}-${k}-${t}`;
  const m = memoria.get(chave);
  if (m) return m;
  if (k - t <= 0 || t <= 0) { const r = matrizCobertura(v, k, t); return r; }
  const arq = pasta ? arquivo(pasta, v, k, t) : '';
  if (arq && existsSync(arq)) {
    const b = readFileSync(arq);
    const r = new Int32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    memoria.set(chave, r); return r;
  }
  const r = custo(v, k, t) <= LIMITE_GULOSO ? matrizCobertura(v, k, t) : matrizRapida(v, k, t, { candidatos: 16 });
  memoria.set(chave, r);
  if (arq) {
    try { mkdirSync(pasta!, { recursive: true }); writeFileSync(arq + '.tmp', Buffer.from(r.buffer)); renameSync(arq + '.tmp', arq); } catch { /* sem disco: fica só na memória */ }
  }
  return r;
}
