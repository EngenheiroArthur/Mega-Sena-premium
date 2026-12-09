// node src/api/main.ts  (variáveis: PORT, HOST, SEGREDO_TOKEN, SEGREDO_WEBHOOK, DADOS, PASTA_APP)
import { carregarContexto, type Contexto } from './contexto.ts';
import { Assinaturas } from '../auth/assinaturas.ts';
import { criarApi } from './server.ts';
import { juntas, geral } from '../studies/painel.ts';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import { deveBuscar } from '../results/agenda.ts';

const exigir = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`defina ${n}`); return v; };
// pathToFileURL lida com caminhos do Windows (C:\...) e do Linux
const dir = process.env.DADOS ? pathToFileURL(join(process.env.DADOS, '/')) : new URL('../../data/', import.meta.url);

let ctx: Contexto = await carregarContexto(dir);
// aquece a contagem de dezenas que saem juntas no histórico todo (leva ~1 s)
setTimeout(() => { const u = ctx.resultados.at(-1)!; juntas(ctx.hist, ctx.hist.length); geral(ctx.hist, u.concurso, u.data); }, 100);
const assinaturas = new Assinaturas(fileURLToPath(new URL('assinaturas.json', dir)));
await assinaturas.carregar();

// recarrega o histórico a cada 10 minutos (a rotina diária grava em resultados.json)
setInterval(async () => { try { ctx = await carregarContexto(dir); } catch (e) { console.error('recarga falhou', e); } }, 10 * 60 * 1000).unref();

// busca de resultados pelo calendário da CAIXA (data do próximo sorteio): a cada 15 min confere
// se o sorteio já aconteceu e o resultado ainda não entrou; se sim, roda a atualização.
// Desligar com BUSCA_PELA_AGENDA=0. As tarefas agendadas do Windows continuam como reserva.
let buscando = false;
async function buscarPelaAgenda() {
  if (buscando || process.env.BUSCA_PELA_AGENDA === '0') return;
  if (!deveBuscar(ctx.resultados.at(-1)!.concurso, ctx.premios.proximo)) return;
  buscando = true;
  const job = fileURLToPath(new URL('../jobs/update.ts', import.meta.url));
  const arq = fileURLToPath(new URL('resultados.json', dir));
  execFile(process.execPath, [job, arq], { timeout: 5 * 60 * 1000 }, async (_e, out, err) => {
    const linha = `${new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 16)} [agenda] ${(out || err || '').trim()}`;
    console.log(linha);
    try { await appendFile(fileURLToPath(new URL('../logs/atualizacao.log', dir)), linha + '\n'); } catch { /* sem pasta de logs */ }
    try { ctx = await carregarContexto(dir); } catch (e) { console.error('recarga falhou', e); }
    buscando = false;
  });
}
setInterval(() => { buscarPelaAgenda().catch((e) => { buscando = false; console.error('agenda falhou', e); }); }, 15 * 60 * 1000).unref();

const porta = Number(process.env.PORT ?? 8080);
// só aceita conexões do próprio computador (o link público chega pelo cloudflared, que roda nele).
// Assim ninguém da mesma rede Wi-Fi entra direto pela porta, pulando o Cloudflare e os limites.
const host = process.env.HOST ?? '127.0.0.1';
criarApi(() => ctx, assinaturas, { segredoToken: exigir('SEGREDO_TOKEN'), segredoWebhook: exigir('SEGREDO_WEBHOOK'), usarWorker: true, pastaApp: process.env.PASTA_APP, pastaMatrizes: fileURLToPath(new URL('matrizes/', dir)), arquivoUso: fileURLToPath(new URL('uso.json', dir)), arquivoEstado: fileURLToPath(new URL('estado-atualizacao.json', dir)) })
  .listen(porta, host, () => console.log(`API ouvindo em ${host}:${porta}, último concurso ${ctx.resultados.at(-1)!.concurso}`));
