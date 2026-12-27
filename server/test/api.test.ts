import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { carregarContexto } from '../src/api/contexto.ts';
import { Assinaturas } from '../src/auth/assinaturas.ts';
import { criarApi } from '../src/api/server.ts';
import { assinarToken } from '../src/auth/token.ts';
import { atualizar } from '../src/results/atualizar.ts';
import { deveBuscar } from '../src/results/agenda.ts';
import { esperando, aguardandoOficial } from '../src/results/estado.ts';
import { premioDe } from '../src/results/premio.ts';
import type { Fonte, Resultado } from '../src/results/types.ts';

const SEG = 'segredo-de-teste', HOOK = 'Bearer webhook-teste';
let srv: Server, base = '', ctx: Awaited<ReturnType<typeof carregarContexto>>;
const call = async (method: string, path: string, body?: unknown, auth?: string) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json() as any };
};
let premium = '', gratis = '';

before(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ntm-'));
  await cp(new URL('../data/', import.meta.url), dir, { recursive: true, filter: (s) => !s.includes('matrizes') });
  await writeFile(join(dir, 'convites.json'), JSON.stringify([{ codigo: 'teste', nome: 'Teste', premium: true, admin: true }, { codigo: 'GRATIS', nome: 'Grátis', premium: false }]));
  ctx = await carregarContexto(pathToFileURL(dir + '/'));
  srv = criarApi(() => ctx, new Assinaturas(join(dir, 'assinaturas.json')), { segredoToken: SEG, segredoWebhook: HOOK, limites: { porMinuto: 1e6, pesadosPorMinuto: 1e6, errosLogin: 1e6, errosLoginGeral: 1e6 } });
  await new Promise<void>((ok) => srv.listen(0, ok));
  base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  premium = 'Bearer ' + (await call('POST', '/v1/entrar', { codigo: 'TESTE' })).json.token;
  gratis = 'Bearer ' + (await call('POST', '/v1/entrar', { codigo: 'gratis' })).json.token;
});
after(() => srv.close());

test('saúde, último resultado e prêmio do 3094 (acumulou)', async () => {
  const s = await call('GET', '/v1/saude');
  assert.equal(s.json.ultimoConcurso, 3094);
  const p = await call('GET', '/v1/painel');
  assert.deepEqual(p.json.ultimo.dezenas, [1, 9, 17, 22, 28, 53]);
  assert.equal(p.json.premio.acumulou, true);
  assert.equal(p.json.premio.faixas[1].ganhadores, 98);
  assert.equal(p.json.premio.proximo.concurso, 3095);
});

test('painel: diz se o sorteio passa no filtro de cada medida, sem mandar faixa nem nome de filtro', async () => {
  const p = await call('GET', '/v1/painel');
  assert.deepEqual(p.json.noFiltro, { pares: true, soma: true, repetidas: true, primos: true, moldura: true });
  const texto = JSON.stringify(p.json);
  for (const f of ctx.filtros) if (f.kind !== 'other') assert.ok(!texto.includes(f.name) && !texto.includes(`"${ctx.codinomes[f.name]}"`));
  assert.ok(!/"(min|max|faixa)"/.test(texto));
});

test('resultado de um concurso antigo, sem estimativa do próximo', async () => {
  const r = await call('GET', '/v1/resultado?concurso=3093');
  assert.equal(r.json.concurso, 3093);
  assert.equal(r.json.premio.proximo, null);
  assert.equal((await call('GET', '/v1/resultado?concurso=99999')).status, 404);
});

test('código errado não entra; conta mostra o plano', async () => {
  assert.equal((await call('POST', '/v1/entrar', { codigo: 'NAOEXISTE' })).status, 401);
  assert.equal((await call('GET', '/v1/conta', undefined, premium)).json.premium, true);
  assert.equal((await call('GET', '/v1/conta', undefined, gratis)).json.premium, false);
  assert.equal((await call('GET', '/v1/admin/atualizacao', undefined, gratis)).status, 403);
  assert.equal((await call('GET', '/v1/admin/atualizacao')).status, 401);
  assert.ok(Array.isArray((await call('GET', '/v1/admin/atualizacao', undefined, premium)).json.esperando));
});

test('filtros: só codinome e cobertura, nunca o nome real', async () => {
  const f = (await call('GET', '/v1/filtros', undefined, gratis)).json;
  assert.equal(f.length, 55);
  const texto = JSON.stringify(f);
  for (const nome of ['ARTHUR', 'ACERTO', 'CICLO', 'TOP 60', 'LINHAS']) assert.ok(!texto.includes(nome), nome);
  assert.equal(f.filter((x: any) => x.liberado).length, 14);
});

test('jogos: sena com corte e quina reduzida, cortes com codinome', async () => {
  const fixas: number[] = [], fora = Array.from({ length: 60 }, (_, i) => i + 1).filter((d) => ![1, 5, 9, 12, 17, 22, 28, 33, 37, 41, 44, 50, 53, 58].includes(d));
  const s = await call('POST', '/v1/jogos', { fixas, fora, tolerancia: 1, matriz: 'sena' }, premium);
  assert.equal(s.status, 200, JSON.stringify(s.json));
  assert.equal(s.json.matrizPura, 3003);
  assert.ok(s.json.total > 0 && s.json.total < 3003);
  assert.ok(s.json.cortes.every((c: any) => c.id && c.nome && !/ARTHUR|ACERTO/.test(c.nome)));
  const q = await call('POST', '/v1/jogos', { fixas, fora, tolerancia: 1, matriz: 'quina', usarFiltros: false }, premium);
  assert.equal(q.status, 200, JSON.stringify(q.json));
  assert.equal(q.json.garantia, 5);
  assert.ok(q.json.matrizPura < 300);
  assert.equal((await call('POST', '/v1/jogos', { fixas, fora, matriz: 'quina' }, gratis)).status, 400);
  assert.equal((await call('POST', '/v1/jogos', { fixas, fora })).status, 401);
});

test('conferir, consulta e histórico com rateio', async () => {
  const c = await call('POST', '/v1/conferir', { jogos: [[1, 9, 17, 22, 28, 53], [1, 9, 17, 22, 30, 40, 50]] });
  assert.deepEqual(c.json.acertos, [6, 4]);
  assert.equal((await call('POST', '/v1/consulta', { dezenas: [10, 61] })).status, 400);
  const h = (await call('GET', '/v1/historico?ultimos=3')).json;
  assert.equal(h.length, 3);
  assert.equal(h[2].rateio[2], 98);
});

test('atualizar: só aceita o concurso quando as duas fontes batem', async () => {
  const r = (n: number, d: number[]): Resultado => ({ concurso: n, data: '06/12/2026', dezenas: d });
  const fonte = (nome: string, m: Record<number, Resultado>, ult: number): Fonte => ({ nome, latest: async () => m[ult], get: async (n) => m[n] });
  const hist = [r(1, [1, 2, 3, 4, 5, 6])];
  const rel = await atualizar(hist, fonte('caixa', { 2: r(2, [7, 8, 9, 10, 11, 12]), 3: r(3, [1, 2, 3, 4, 5, 7]) }, 3), fonte('f2', { 2: r(2, [7, 8, 9, 10, 11, 12]), 3: r(3, [1, 2, 3, 4, 5, 8]) }, 3));
  assert.deepEqual(rel.adicionados, [2]);
  assert.equal(rel.pendentes[0].concurso, 3);
});

test('atualizar: com três fontes basta uma conferência bater; divergência bloqueia', async () => {
  const r = (n: number, d: number[]): Resultado => ({ concurso: n, data: '06/12/2026', dezenas: d });
  const fonte = (nome: string, m: Record<number, Resultado>, ult: number): Fonte => ({ nome, latest: async () => m[ult], get: async (n) => { if (!m[n]) throw new Error('404'); return m[n]; } });
  const caixa = fonte('caixa', { 2: r(2, [7, 8, 9, 10, 11, 12]) }, 2);
  const atrasada = fonte('f2', {}, 1);
  const ok = fonte('f3', { 2: r(2, [7, 8, 9, 10, 11, 12]) }, 2);
  const errada = fonte('f3', { 2: r(2, [7, 8, 9, 10, 11, 13]) }, 2);
  const h1 = [r(1, [1, 2, 3, 4, 5, 6])];
  assert.deepEqual((await atualizar(h1, caixa, [atrasada, ok])).adicionados, [2]);
  const h2 = [r(1, [1, 2, 3, 4, 5, 6])];
  const rel2 = await atualizar(h2, caixa, [atrasada, errada]);
  assert.deepEqual(rel2.adicionados, []);
  assert.match(rel2.pendentes[0].motivo, /divergência/);
  const h3 = [r(1, [1, 2, 3, 4, 5, 6])];
  const rel3 = await atualizar(h3, caixa, [atrasada, fonte('f3', {}, 1)]);
  assert.match(rel3.pendentes[0].motivo, /indisponível/);
});

test('agenda: busca só depois do sorteio anunciado pela CAIXA', () => {
  const prox = { concurso: 3096, data: '08/12/2026' };
  const t = (data: string, h: number, m = 0) => ({ data, minuto: h * 60 + m });
  assert.equal(deveBuscar(3095, prox, t('07/12/2026', 21)), false); // véspera
  assert.equal(deveBuscar(3095, prox, t('08/12/2026', 20, 0)), false); // antes do sorteio
  assert.equal(deveBuscar(3095, prox, t('08/12/2026', 20, 30)), true);
  assert.equal(deveBuscar(3095, prox, t('09/12/2026', 9)), true); // fonte atrasada
  assert.equal(deveBuscar(3095, prox, t('09/12/2026', 0, 30)), true); // sorteio que passou da meia-noite
  assert.equal(deveBuscar(3096, prox, t('08/12/2026', 22)), false); // já gravado
  assert.equal(deveBuscar(3095, { concurso: 3096, data: '31/12/2026' }, t('08/01/2027', 10)), true); // virada de ano
  assert.equal(deveBuscar(3095, null, t('08/12/2026', 22)), false);
});

test('aviso da administração: o que está esperando e por quê', () => {
  const prox = { concurso: 3096, data: '08/12/2026' };
  const t = (data: string, h: number) => ({ data, minuto: h * 60 });
  assert.deepEqual(esperando(null, 3095, prox, t('08/12/2026', 22)), []); // antes do horário-limite (22h30)
  const e = esperando(null, 3095, prox, t('08/12/2026', 23));
  assert.equal(e[0].concurso, 3096);
  assert.equal(e[0].alerta, true);
  assert.match(e[0].motivo, /ainda não publicou/);
  const est = { ultimaRodada: '', ultimoGravado: 3095, ultimoOficial: 3096, pendentes: [{ concurso: 3096, motivo: 'conferência indisponível: f2 404', desde: '08/12/2026 21:30' }] };
  assert.equal(esperando(est, 3095, prox, t('08/12/2026', 21, )) [0].alerta, false); // aparece só na Conta
  const e2 = esperando(est, 3095, prox, t('08/12/2026', 23));
  assert.equal(e2.length, 1);
  assert.equal(e2[0].alerta, true);
  assert.match(e2[0].motivo, /conferência/);
  const div = { ...est, pendentes: [{ concurso: 3096, motivo: 'divergência: caixa 1 2 3 x f2 1 2 4', desde: '08/12/2026 21:00' }] };
  assert.equal(esperando(div, 3095, prox, t('08/12/2026', 21))[0].alerta, true); // problema: acende na hora
  assert.deepEqual(esperando(est, 3096, { concurso: 3097, data: '10/12/2026' }, t('09/12/2026', 9)), []);
});

test('aviso dos clientes no Painel: só com resultado atrasado', () => {
  const prox = { concurso: 3096, data: '08/12/2026' };
  assert.equal(aguardandoOficial(3095, prox, { data: '08/12/2026', minuto: 21 * 60 }), null);
  assert.deepEqual(aguardandoOficial(3095, prox, { data: '08/12/2026', minuto: 22 * 60 + 30 }), prox);
  assert.deepEqual(aguardandoOficial(3095, prox, { data: '09/12/2026', minuto: 8 * 60 }), prox);
  assert.equal(aguardandoOficial(3096, prox, { data: '09/12/2026', minuto: 8 * 60 }), null);
});

test('atualizar: "último" da CAIXA atrasado, mas o concurso seguinte já existe', async () => {
  const r = (n: number, d: number[]): Resultado => ({ concurso: n, data: '08/12/2026', dezenas: d });
  const m: Record<number, Resultado> = { 2: r(2, [1, 2, 3, 4, 5, 7]), 3: r(3, [1, 2, 3, 4, 5, 8]) };
  const caixa: Fonte = { nome: 'caixa', latest: async () => m[2], get: async (n) => { if (!m[n]) throw new Error('404'); return m[n]; } };
  const hist = [r(1, [1, 2, 3, 4, 5, 6])];
  const rel = await atualizar(hist, caixa, [caixa]);
  assert.deepEqual(rel.adicionados, [2, 3]);
  assert.equal(rel.ultimoOficial, 3);
});

test('prêmio a partir da resposta da CAIXA', () => {
  const p = premioDe({ numero: 3094, dataApuracao: '03/12/2026', acumulado: true, dezenasSorteadasOrdemSorteio: ['53', '09'], valorArrecadado: 65006334,
    listaRateioPremio: [{ faixa: 1, descricaoFaixa: '6 acertos', numeroDeGanhadores: 0, valorPremio: 0 }, { faixa: 2, descricaoFaixa: '5 acertos', numeroDeGanhadores: 98, valorPremio: 20333.05 }, { faixa: 3, descricaoFaixa: '4 acertos', numeroDeGanhadores: 5748, valorPremio: 495.23 }],
    numeroConcursoProximo: 3095, dataProximoConcurso: '06/12/2026', valorEstimadoProximoConcurso: 130000000, valorAcumuladoConcursoEspecial: 173139886.81 });
  assert.equal(p.acumulou, true);
  assert.deepEqual(p.faixas.map((f) => f.acertos), [6, 5, 4]);
  assert.deepEqual(p.ordem, [53, 9]);
  assert.equal(p.proximo?.especial, 173139886.81);
});

test('limites por aparelho: consulta de combinação não entra no limite das pesadas', async () => {
  const s2 = criarApi(() => ctx, new Assinaturas(join(tmpdir(), `lim-${Date.now()}.json`)), { segredoToken: SEG, segredoWebhook: HOOK, limites: { porMinuto: 6, pesadosPorMinuto: 2 } });
  await new Promise<void>((ok) => s2.listen(0, ok));
  const b = `http://127.0.0.1:${(s2.address() as AddressInfo).port}`;
  const ir = (m: string, p: string, body?: unknown) => fetch(b + p, { method: m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  try {
    assert.equal((await ir('GET', '/v1/estudos')).status, 200);
    assert.equal((await ir('GET', '/v1/estudos')).status, 200);
    const r = await ir('GET', '/v1/estudos');
    assert.equal(r.status, 429);
    assert.equal(r.headers.get('retry-after'), '60');
    // consulta de combinação é leve: continua respondendo depois do limite das pesadas
    assert.equal((await ir('POST', '/v1/consulta', { dezenas: [1, 2] })).status, 200);
    assert.equal((await ir('POST', '/v1/consulta', { dezenas: [1, 3] })).status, 200);
    // mas conta no limite geral (6 por minuto)
    assert.equal((await ir('GET', '/v1/saude')).status, 200);
    assert.equal((await ir('GET', '/v1/saude')).status, 429);
  } finally { s2.close(); }
});
