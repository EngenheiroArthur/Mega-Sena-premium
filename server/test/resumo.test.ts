import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumir } from '../src/studies/resumo.ts';

// histórico pequeno e conhecido: concurso 1..4
const hist = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 7], [10, 20, 30, 40, 50, 60], [1, 2, 3, 4, 8, 9]];

test('premiação: sena, quina e quadra do melhor jogo, respeitando as fixas', () => {
  const r = resumir(hist, [], [1, 2, 3, 4, 5, 6]);
  const p = Object.fromEntries(r.selecionadas.premios.map((x) => [x.nome, x]));
  assert.equal(p.Sena.vezes, 1); assert.equal(p.Sena.ultimo, 1);
  assert.equal(p.Quina.vezes, 1); assert.equal(p.Quina.ultimo, 2);
  assert.equal(p.Quadra.vezes, 1); assert.equal(p.Quadra.ultimo, 4);
  // com a 60 como fixa, nenhum jogo do fechamento acerta 4 nos concursos 1, 2 e 4 sem a 60
  const f = resumir(hist, [60], [1, 2, 3, 4, 5, 6]);
  assert.equal(f.selecionadas.premios.find((x) => x.nome === 'Sena')!.vezes, 0);
  assert.equal(f.selecionadas.premios.find((x) => x.nome === 'Quina')!.vezes, 2);
});

test('menos de 6 dezenas: sem premiação, com espelho', () => {
  const r = resumir(hist, [], [1, 2]);
  assert.equal(r.selecionadas.premios.length, 0);
  assert.equal(r.ausentes!.dezenas.length, 58);
  assert.ok(r.selecionadas.itens.some((i) => i.rotulo === 'As 2 saíram todas juntas'));
});

test('nada marcado: sem espelho', () => {
  assert.equal(resumir(hist, [], []).ausentes, null);
});
