import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseClg, autoUpdate, chanceNoGrupo, type Filter } from '../src/filters/clg.ts';
import { regular, coberturaConjunta, faixaPorTamanho } from '../src/filters/regulagem.ts';
import { carregarContexto, lerRegulagem } from '../src/api/contexto.ts';

const dados = new URL('../data/', import.meta.url);
const ler = (f: string) => readFileSync(new URL(f, dados), 'utf8');
const hist: number[][] = JSON.parse(ler('resultados.json')).map((r: { dezenas: number[] }) => r.dezenas);
const base = JSON.parse(ler('acertos-base.json'));
const montar = (h: number[][]) => { const f = parseClg(ler('filtros.clg')).filter((x) => x.kind !== 'other'); autoUpdate(f, h, base, { linhasAuto: 0.975 }); return f; };
const momento = (f: Filter[]) => f.filter((x) => x.kind === 'ult' || x.din);

test('regulagem: grupos juntos nunca abaixo do piso e cada filtro com pelo menos 95%', () => {
  for (let fim = hist.length - 60; fim <= hist.length; fim += 5) {
    const f = montar(hist.slice(0, fim)), r = regular(f, { piso: 0.9 }), g = momento(f).filter((x) => x.nums?.length);
    assert.ok(r.cobertura >= 0.9);
    assert.equal(coberturaConjunta(g.map((x) => ({ nums: x.nums!, min: x.min, max: x.max }))), r.cobertura);
    for (const x of g) {
      let s = 0; for (let k = x.min; k <= x.max; k++) s += chanceNoGrupo(x.nums!.length, k);
      assert.ok(s >= 0.95 - 1e-9, `${x.name} ${s}`);
    }
  }
});

test('regulagem: a faixa acompanha o tamanho do grupo', () => {
  assert.deepEqual(faixaPorTamanho(2, 0.03), [0, 1]);
  assert.deepEqual(faixaPorTamanho(10, 0.03), [0, 3]);
  assert.deepEqual(faixaPorTamanho(60, 0.03), [6, 6]);
});

test('regulagem: só mexe nos grupos do momento', () => {
  const a = montar(hist), b = montar(hist);
  regular(b, { piso: 0.9 });
  b.forEach((x, i) => { if (x.kind !== 'ult' && !x.din) assert.deepEqual(x, a[i]); else assert.deepEqual(x.nums, a[i].nums); });
});

test('regulagem: desligada sem o arquivo, ligada com ele, mesma lista de filtros', async () => {
  assert.equal(lerRegulagem('{"ligada":false}'), null);
  assert.equal(lerRegulagem('{"ligada":true,"piso":9}'), null);
  assert.equal(lerRegulagem('lixo'), null);
  const pasta = mkdtempSync(join(tmpdir(), 'reg-'));
  try {
    for (const f of ['resultados.json', 'filtros.clg', 'acertos-base.json', 'plano-gratis.json']) cpSync(new URL(f, dados), join(pasta, f));
    const dir = pathToFileURL(join(pasta, '/'));
    const sem = await carregarContexto(dir);
    assert.deepEqual(sem.filtros.map((f) => [f.min, f.max]), parseEsperado(false));
    writeFileSync(join(pasta, 'regulagem.json'), '{"ligada":true,"piso":0.9}');
    const com = await carregarContexto(dir);
    assert.deepEqual(com.filtros.map((f) => [f.min, f.max]), parseEsperado(true));
    assert.deepEqual(com.publicos.map((p) => p.id), sem.publicos.map((p) => p.id));
  } finally { rmSync(pasta, { recursive: true }); }
});
function parseEsperado(ligada: boolean) {
  const f = parseClg(ler('filtros.clg')); autoUpdate(f, hist, base, { linhasAuto: 0.975 });
  if (ligada) regular(f, { piso: 0.9 });
  return f.map((x) => [x.min, x.max]);
}
