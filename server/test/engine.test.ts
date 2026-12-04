import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csnOf, stats, toMask, toNums, TOTAL, Cnk } from '../src/engine/bits.ts';
import { run, falhas, contarAcertos, indexar, SEM_FILTROS } from '../src/engine/generate.ts';
import { parseClg, autoUpdate, compile, toClg, dezenasDinamicas, maxPorTamanho } from '../src/filters/clg.ts';
import { backtest } from '../src/studies/backtest.ts';

const url = (p: string) => new URL(p, import.meta.url);
const R: number[][] = JSON.parse(readFileSync(url('../data/resultados.json'), 'utf8')).map((r: any) => r.dezenas);
const base = JSON.parse(readFileSync(url('../data/acertos-base.json'), 'utf8'));
const clgVirada = readFileSync(url('./mega-virada-2024.clg'), 'latin1');
const clg2025 = readFileSync(url('../data/filtros.clg'), 'latin1');

test('CSN vai de 1 a C(60,6)', () => {
  assert.equal(TOTAL, Cnk(60, 6));
  assert.equal(csnOf([1, 2, 3, 4, 5, 6]), 1);
  assert.equal(csnOf([1, 2, 3, 4, 5, 7]), 2);
  assert.equal(csnOf([55, 56, 57, 58, 59, 60]), TOTAL);
});

test('máscaras e estatísticas', () => {
  const m = toMask([1, 30, 31, 60, 2, 3]);
  assert.deepEqual(toNums(m.lo, m.hi), [1, 2, 3, 30, 31, 60]);
  assert.deepEqual(stats([1, 2, 3, 30, 31, 60]), { s: 127, best: 3, pairs: 3, amp: 59 });
});

test('ACERTOS por bits confere com a conta direta', () => {
  const H = R.slice(0, 1000), idx = indexar(H), jogo = [4, 9, 17, 33, 41, 58];
  const direto = new Array(7).fill(0);
  for (const s of H) direto[s.filter((d) => jogo.includes(d)).length]++;
  assert.deepEqual([...contarAcertos(jogo, idx)], direto);
});

test('gerador sem filtros percorre todas as combinações', () => {
  const r = run(SEM_FILTROS, 0, [7], [1, 2, 3, 4, 5, 6, 8, 9, 10, 11]);
  assert.equal(r.total, Cnk(10, 5));
  assert.ok(r.jogos.every((j) => j.includes(7) && j.length === 6));
});

test('grupos automáticos reproduzem o .clg do COLOGA da Mega da Virada (concurso 2809)', () => {
  const orig = parseClg(clgVirada), f = parseClg(clgVirada);
  autoUpdate(f, R.slice(0, 2809), base);
  const H = R.slice(0, 2809), v60 = (ns: number[]) => ns.map((d) => H.slice(-60).filter((s) => s.includes(d)).length).sort((a, b) => a - b);
  for (let i = 0; i < f.length; i++) {
    // TOP/DOW 60: o desempate é nosso (vezes nos últimos 100, depois atraso); confere que o ranking por frequência é o mesmo
    if (f[i].din === 'TOP60' || f[i].din === 'DOW60') { assert.deepEqual(v60(f[i].nums!), v60(orig[i].nums!), f[i].name); continue; }
    assert.deepEqual([f[i].nums, f[i].min, f[i].max], [orig[i].nums, orig[i].min, orig[i].max], f[i].name);
  }
});

test('grupos automáticos reproduzem o mega 2025.clg (concurso 3071), TOP/DOW 60 do concurso 2954', () => {
  const orig = parseClg(clg2025), f = parseClg(clg2025);
  autoUpdate(f, R.slice(0, 3071), base);
  for (let i = 0; i < f.length; i++) {
    if (f[i].din === 'TOP60' || f[i].din === 'DOW60') continue;
    assert.deepEqual([f[i].nums, f[i].min, f[i].max], [orig[i].nums, orig[i].min, orig[i].max], f[i].name);
  }
  // mesmo ranking por frequência que o COLOGA no concurso 2954 (empates resolvidos pelo nosso desempate)
  const H = R.slice(0, 2954), v60 = (ns: number[]) => ns.map((d) => H.slice(-60).filter((s) => s.includes(d)).length).sort((a, b) => a - b);
  for (const din of ['TOP60', 'DOW60'] as const) assert.deepEqual(v60(dezenasDinamicas(din, H)), v60(orig.find((x) => x.din === din)!.nums!), din);
});

test('os 4.520 jogos da Mega da Virada gerados no COLOGA passam em todos os filtros do motor', () => {
  const jogos = readFileSync(url('./mega-virada-2024-4520-jogos.txt'), 'latin1').split(/\r?\n/).filter((l) => /^\d/.test(l)).map((l) => l.trim().split(/\s+/).map(Number));
  assert.equal(jogos.length, 4520);
  const C = compile(parseClg(clgVirada), R.slice(0, 2809));
  for (const j of jogos) { const m = toMask(j); assert.equal(falhas(C, j, m.lo, m.hi, 0), 0, j.join(' ')); }
});

test('.clg é regravado igual', () => {
  assert.equal(toClg(parseClg(clg2025)), clg2025.replace(/\r?\n?$/, '\r\n'));
});

test('backtest roda e concorda com o gerador', () => {
  const b = backtest(clg2025, R, base, R.length - 49);
  assert.equal(b.concursos, 50);
  assert.equal(b.porFalhas.reduce((a, c) => a + c, 0), 50);
});

test('L00 a L04 dividem as 60 dezenas pelas vezes nos últimos 10', () => {
  for (const n of [2809, 3071, R.length]) {
    const H = R.slice(0, n), linhas = (['L0', 'L1', 'L2', 'L3', 'L4'] as const).map((d) => dezenasDinamicas(d, H));
    assert.equal(linhas.flat().length, 60);
    assert.equal(new Set(linhas.flat()).size, 60);
  }
});

test('faixa automática das linhas pelo tamanho (97,5%)', () => {
  assert.deepEqual([1, 3, 4, 7, 8, 14, 15, 22, 23, 33].map((n) => maxPorTamanho(n, 0.975)), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const f = parseClg(clg2025); autoUpdate(f, R, base, { linhasAuto: 0.975 });
  const l = (nome: string) => f.find((x) => x.name === nome)!;
  for (const nome of ['L01', 'L02', 'L03', 'L04', 'CICLO']) assert.equal(l(nome).max, maxPorTamanho(l(nome).nums!.length, 0.975));
});
