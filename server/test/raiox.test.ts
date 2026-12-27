import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cicloInverso, ciclo } from '../src/studies/painel.ts';
import { faltaInverso, fechamentos } from '../src/studies/ciclos.ts';
import { saidasHaPouco, andar, barrasCiclo, barrasInverso, jogosQueFicam, leituras, medir, montarTabela, REGULAVEIS, dentro, type Regulagem } from '../src/studies/raiox.ts';

const H = (JSON.parse(readFileSync(new URL('../data/resultados.json', import.meta.url), 'utf8')) as Array<{ dezenas: number[] }>).map((r) => r.dezenas);

test('faixas normais da Mega', () => {
  const l = leituras(H);
  assert.deepEqual(REGULAVEIS.map((m) => l[m].normal), [[2, 4], [155, 211], [1, 3], [1, 3], [2, 4]]);
  assert.deepEqual([l.sequencia.normal, l.baixas.normal], [[1, 2], [2, 4]]);
});

test('barras dos ciclos batem com as contas da Estatística', () => {
  const c = ciclo(H), b = barrasCiclo(H);
  assert.deepEqual(b.barras.map((x) => x.concursos), c.duracoes.slice(-9));
  assert.equal(b.hoje, c.fechouAgora ? 0 : c.concursos);
  const inv = barrasInverso(H, 1e9), f = fechamentos(H, 'inverso');
  // nos primeiros concursos ainda não havia 60 dezenas para trás
  const completos = f.filter(([i]) => { const u = new Set(H.slice(0, i).flat()); return u.size === 60; });
  assert.deepEqual(inv.barras.map((x) => x.concurso), completos.map(([i]) => i + 1));
  for (const x of inv.barras.slice(-30)) {
    const trecho = H.slice(x.concurso - x.concursos, x.concurso);
    assert.equal(new Set(trecho.flat()).size, 60);
    assert.ok(new Set(trecho.slice(0, -1).flat()).size < 60);
  }
  assert.equal(inv.hoje, cicloInverso(H).concursos);
  assert.ok(faltaInverso(H, H.length - 1).length > 0);
});

test('jogos que ficam: a tabela soma os 50.063.860 e bate com uma amostra de jogos', async () => {
  const perto = saidasHaPouco(H), t = await montarTabela(perto);
  assert.equal(t.total, 50063860);
  assert.equal(jogosQueFicam(t, {}), 50063860);
  const r: Regulagem = { soma: [170, 226], pares: [3, 5], recentes: [2, 3], primos: [0, 2] };
  let x = 7, ok = 0; const M = 200000;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < M; i++) { const s = new Set<number>(); while (s.size < 6) s.add(1 + Math.floor(rnd() * 60)); const j = [...s]; if (REGULAVEIS.every((m) => !r[m] || dentro(medir(j, m, perto), r[m]!))) ok++; }
  assert.ok(Math.abs(ok / M - jogosQueFicam(t, r) / t.total) < 0.005);
});

test('a regulagem anda sem sair do possível', () => {
  assert.deepEqual(andar([2, 4], 'pares', 1), [3, 5]);
  assert.deepEqual(andar([2, 4], 'pares', 99), [4, 6]);
  assert.deepEqual(andar([0, 1], 'recentes', -5), [0, 1]);
  assert.deepEqual(andar([155, 211], 'soma', 999), [232, 288]);
  assert.deepEqual(andar([155, 211], 'soma', -999), [78, 134]);
});
