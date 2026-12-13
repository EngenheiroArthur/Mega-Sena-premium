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
// base da planilha "Cálculo acerto" do Arthur (2.650 concursos): é a que o COLOGA usou nos .clg de referência
const BASE_COLOGA = { ref: 2650, rows: [[0, 1325, 1373], [1, 990, 1040], [2, 230, 261], [3, 22, 33], [4, 0, 2], [5, 0, 1], [6, 0, 0]] as Array<[number, number, number]> };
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
  autoUpdate(f, R.slice(0, 2809), BASE_COLOGA);
  const H = R.slice(0, 2809), v60 = (ns: number[]) => ns.map((d) => H.slice(-60).filter((s) => s.includes(d)).length).sort((a, b) => a - b);
  for (let i = 0; i < f.length; i++) {
    // TOP/DOW 60: o desempate é nosso (vezes nos últimos 100, depois atraso); confere que o ranking por frequência é o mesmo
    if (f[i].din === 'TOP60' || f[i].din === 'DOW60') { assert.deepEqual(v60(f[i].nums!), v60(orig[i].nums!), f[i].name); continue; }
    assert.deepEqual([f[i].nums, f[i].min, f[i].max], [orig[i].nums, orig[i].min, orig[i].max], f[i].name);
  }
});

test('grupos automáticos reproduzem o mega 2025.clg (concurso 3071), TOP/DOW 60 do concurso 2954', () => {
  const orig = parseClg(clg2025), f = parseClg(clg2025);
  autoUpdate(f, R.slice(0, 3071), BASE_COLOGA);
  for (let i = 0; i < f.length; i++) {
    // ACERTO: o .clg do app traz as faixas recalibradas (conferência de 13/12), conferidas no teste seguinte
    if (f[i].din === 'TOP60' || f[i].din === 'DOW60' || f[i].kind === 'ac') continue;
    assert.deepEqual([f[i].nums, f[i].min, f[i].max], [orig[i].nums, orig[i].min, orig[i].max], f[i].name);
  }
  // mesmo ranking por frequência que o COLOGA no concurso 2954 (empates resolvidos pelo nosso desempate)
  const H = R.slice(0, 2954), v60 = (ns: number[]) => ns.map((d) => H.slice(-60).filter((s) => s.includes(d)).length).sort((a, b) => a - b);
  for (const din of ['TOP60', 'DOW60'] as const) assert.deepEqual(v60(dezenasDinamicas(din, H)), v60(orig.find((x) => x.din === din)!.nums!), din);
});

// concursos 3095–3097 (CAIXA), que ainda não estão no resultados.json de teste
const R3097 = [...R, [33, 36, 44, 46, 47, 60], [28, 30, 36, 44, 53, 59], [8, 12, 33, 37, 39, 60]];

test('base de ACERTO recalibrada (13/12) reproduz as faixas do .clg no concurso 3098', () => {
  const orig = parseClg(clg2025), f = parseClg(clg2025);
  assert.equal(R3097.length, 3097);
  autoUpdate(f, R3097, base);
  for (let i = 0; i < f.length; i++) if (f[i].kind === 'ac') assert.deepEqual([f[i].min, f[i].max], [orig[i].min, orig[i].max], f[i].name);
});

test('grupo pequeno demais para reprovar não conta (ex.: L01 com 1 dezena no 3098)', () => {
  const f = parseClg(clg2025);
  autoUpdate(f, R3097, base, { linhasAuto: 0.975 });
  const l01 = f.find((x) => x.name === 'L01')!;
  assert.deepEqual([l01.nums, l01.min, l01.max, l01.semEfeito], [[36], 0, 1, true]);
  assert.equal(f.find((x) => x.name === 'L02')!.semEfeito, false);
  const C = compile(f, R3097);
  assert.equal(C.grp.length, f.filter((x) => (x.kind === 'grp' || x.kind === 'ult') && !x.semEfeito).length);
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
  for (const nome of ['L01', 'L02', 'L03', 'L04', 'CICLO', 'MEDIA ZERO']) assert.equal(l(nome).max, maxPorTamanho(l(nome).nums!.length, 0.975));
});

import { matrizCobertura, matrizRapida, confereCobertura, fechar } from '../src/engine/fechamento.ts';
import { montarBolao } from '../src/engine/bolao.ts';

test('fechamentos quina e quadra garantem o prometido', () => {
  for (const [v, t] of [[10, 5], [14, 5], [12, 4], [16, 4]] as const) {
    assert.ok(confereCobertura(matrizCobertura(v, 6, t), v, 6, t), `guloso ${v}/${t}`);
    assert.ok(confereCobertura(matrizRapida(v, 6, t), v, 6, t), `rápido ${v}/${t}`);
  }
});

test('fechamento com fixas: toda sena possível dentro das dezenas leva à garantia', () => {
  const fixas = [7, 33], vars = [1, 4, 9, 12, 18, 21, 25, 40, 44, 51, 58];
  const jogos = fechar('quina', fixas, vars);
  assert.ok(jogos.every((j) => fixas.every((f) => j.includes(f)) && j.length === 6));
  // todas as combinações de 4 variáveis + as 2 fixas precisam de um jogo com 5 acertos
  const todas = run(SEM_FILTROS, 0, fixas, vars).jogos;
  for (const s of todas) assert.ok(jogos.some((j) => j.filter((d) => s.includes(d)).length >= 5), s.join(' '));
});

test('bolão: fechamento e depois filtros', () => {
  const H = R.slice(0, 3071), f = parseClg(clg2025), C = compile(f, H);
  const vars = ['L1', 'L2', 'L3'].flatMap((d) => dezenasDinamicas(d as any, H)).slice(0, 18);
  const sena = montarBolao({ fixas: [], variaveis: vars, tipo: 'sena' }, C);
  const quina = montarBolao({ fixas: [], variaveis: vars, tipo: 'quina' }, C);
  assert.equal(sena.fechamento, Cnk(18, 6));
  assert.ok(quina.fechamento < sena.fechamento && quina.total <= quina.fechamento);
});
