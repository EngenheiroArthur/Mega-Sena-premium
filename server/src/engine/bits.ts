// Representação de um jogo da Mega-Sena: 60 dezenas em duas máscaras de 30 bits.
// lo: dezenas 1 a 30 (dezena n no bit n - 1); hi: dezenas 31 a 60 (dezena n no bit n - 31).

export const DEZENAS = 60;
export const POR_JOGO = 6;
/** C(60,6) */
export const TOTAL = 50063860;

export interface Mask2 { lo: number; hi: number }

/** Quantidade de bits ligados. */
export function pc(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export const bitLo = (n: number): number => (n <= 30 ? (1 << (n - 1)) >>> 0 : 0);
export const bitHi = (n: number): number => (n > 30 ? (1 << (n - 31)) >>> 0 : 0);

export function toMask(nums: readonly number[]): Mask2 {
  let lo = 0, hi = 0;
  for (const n of nums) { lo |= bitLo(n); hi |= bitHi(n); }
  return { lo: lo >>> 0, hi: hi >>> 0 };
}

export function toNums(lo: number, hi: number): number[] {
  const r: number[] = [];
  for (let n = 1; n <= 30; n++) if (lo & (1 << (n - 1))) r.push(n);
  for (let n = 31; n <= 60; n++) if (hi & (1 << (n - 31))) r.push(n);
  return r;
}

/** Dezenas do jogo que estão no grupo. */
export const inter = (aLo: number, aHi: number, bLo: number, bHi: number): number => pc(aLo & bLo) + pc(aHi & bHi);

const CT: number[][] = [];
for (let n = 0; n <= DEZENAS; n++) {
  CT[n] = [];
  for (let k = 0; k <= DEZENAS; k++) CT[n][k] = k === 0 ? 1 : n === 0 ? 0 : CT[n - 1][k - 1] + CT[n - 1][k];
}
export const Cnk = (n: number, k: number): number => (k < 0 || k > n ? 0 : CT[n][k]);

/** CSN: posição lexicográfica do jogo (1 = 01..06, 50.063.860 = 55..60). nums em ordem crescente. */
export function csnOf(nums: readonly number[]): number {
  let r = 0, prev = 0;
  const k = nums.length;
  for (let i = 0; i < k; i++) {
    const n = nums[i];
    for (let v = prev + 1; v < n; v++) r += Cnk(DEZENAS - v, k - 1 - i);
    prev = n;
  }
  return r + 1;
}

export interface Stats {
  /** soma das dezenas */
  s: number;
  /** maior sequência seguida */
  best: number;
  /** pares de dezenas seguidas (como o COLOGA conta SEQUÊNCIA) */
  pairs: number;
  /** maior dezena menos menor dezena */
  amp: number;
}

/** nums em ordem crescente */
export function stats(nums: readonly number[]): Stats {
  let s = 0, run = 1, best = nums.length ? 1 : 0, pairs = 0;
  for (let i = 0; i < nums.length; i++) {
    s += nums[i];
    if (i && nums[i] === nums[i - 1] + 1) { run++; pairs++; if (run > best) best = run; } else run = 1;
  }
  return { s, best, pairs, amp: nums.length ? nums[nums.length - 1] - nums[0] : 0 };
}
