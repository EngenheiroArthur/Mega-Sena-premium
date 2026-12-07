// Teste da extensão com um site falso que imita o volante da Mega-Sena do Loterias Online.
// Uso: node teste/testar.mjs   (precisa do Playwright com Chromium)
import { createRequire as _cr } from 'node:module';
const { chromium } = _cr(import.meta.url)('playwright');
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const aqui = dirname(fileURLToPath(import.meta.url)), ext = join(aqui, '..');
const MSP = createRequire(import.meta.url)(join(ext, 'formato.js'));
const falso = readFileSync(join(aqui, 'site-falso.html'), 'utf8');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) falhas++; };

// formato
ok(MSP.lerJogos('1.010203040506')?.length === 1, 'formato: 1 jogo de 6');
ok(MSP.lerJogos('1.010203040506-0708091011121314151617') ?.[1].length === 11, 'formato: jogo de 11');
ok(MSP.lerJogos('1.010203040561') === null, 'formato: recusa 61');
ok(MSP.lerJogos('1.010203040505') === null, 'formato: recusa repetida');
ok(MSP.lerJogos('1.0102030405') === null, 'formato: recusa 5 dezenas');
// endereço gerado pelo app (EnviarCaixa.tsx) com 7 jogos de verdade
ok(MSP.doEndereco('#/mega-sena?mspjogos=1.031117223553-031122283541-031122283553-031128354153-031722283541-031722283553-031722284153').jogos.length === 7, 'formato: endereço gerado pelo app');

const jogos = [[1, 2, 3, 4, 5, 6], [10, 20, 30, 40, 50, 60, 7], [5, 9, 13, 22, 31, 44, 45, 51, 58, 60, 12, 17, 26, 33, 41], [8, 16, 24, 32, 48, 56], [1, 2, 3, 4, 5, 6]];
const cod = '1.' + jogos.map((j) => j.map((n) => String(n).padStart(2, '0')).join('')).join('-');
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'ext-')), {
  channel: 'chromium', headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
await ctx.route('https://www.loteriasonline.caixa.gov.br/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: falso }));
const p = await ctx.newPage();
const painel = () => p.evaluate(() => { const h = document.getElementById('msp-carrinho'); return h ? 'existe' : 'nao'; });
// texto do quadro: o shadow root é fechado, então lemos pelo Playwright (atravessa shadow)
const texto = async () => (await p.locator('#msp-carrinho .q').innerText().catch(() => ''));
await p.goto('https://www.loteriasonline.caixa.gov.br/silce-web/#/mega-sena?mspjogos=' + encodeURIComponent(cod));
await p.waitForTimeout(1200);
ok(!p.url().includes('mspjogos'), 'jogos saem do endereço: ' + p.url());
ok(/5 jogos da Mega-Sena/.test(await texto()), 'quadro mostra 5 jogos');
ok(/Acessar minha conta/.test(await texto()), 'pede login');
await p.locator('#msp-carrinho .q button', { hasText: 'Acessar minha conta' }).click();
await p.waitForTimeout(2500);
ok(/#\/mega-sena/.test(p.url()) && p.url().includes('logado=1'), 'depois do login foi direto para a Mega-Sena: ' + p.url());
await p.locator('#msp-carrinho .q button', { hasText: /^Colocar no carrinho$/ }).click();
await p.waitForFunction(() => window.__cart && window.__cart.length >= 4, null, { timeout: 30000 });
await p.waitForTimeout(3500);
const cart = await p.evaluate(() => window.__cart);
ok(cart.length === 4, '4 jogos no carrinho antes do repetido: ' + JSON.stringify(cart));
ok(cart[2] === [...jogos[2]].sort((a, b) => a - b).join(','), 'jogo de 15 dezenas certo');
ok(/aposta igual/.test(await texto()), 'parou no aviso de aposta idêntica');
await p.locator('#msp-carrinho .q button', { hasText: 'Pular este jogo' }).click();
await p.waitForTimeout(1500);
ok(/Pronto!/.test(await texto()) && /Colocados no carrinho: 4 \(pulados: 1\)\. Faltam: 0/.test(await texto()), 'terminou: ' + (await texto()).replace(/\n/g, ' | '));
// o jogo de 7 dezenas depois do de 6, e o de 6 depois do de 15: a quantidade desce sozinha
await ctx.close();
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo');
process.exit(falhas ? 1 : 0);
