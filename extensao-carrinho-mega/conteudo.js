// MegaSena Premium – Enviar ao carrinho
// Roda só no site Loterias Online da CAIXA. Recebe os jogos que o app mandou no endereço,
// guarda neste navegador e, quando o jogador manda, marca cada jogo no volante da Mega-Sena
// clicando nas dezenas e usa o botão "Colocar no Carrinho" do próprio site.
// Nada é enviado para fora: a extensão não lê senha, não paga e não fala com outro servidor.
(function () {
  'use strict';
  if (window.__mspCarrinho) return;
  window.__mspCarrinho = true;

  var CHAVE = 'mspCarrinho';
  // Seletores conferidos no site em 07/12/2026 (MegaSenaView.html do Loterias Online)
  var SEL = {
    dezena: function (n) { return 'a#n' + (n < 10 ? '0' + n : '' + n); },
    marcadas: 'ul.escolhe-numero a.selected',
    limpar: '#limparvolante',
    mais: '#aumentarnumero',
    menos: '#diminuirnumero',
    colocar: '#colocarnocarrinho',
    carrinho: '#carrinho',
    logado: '#suaconta',
    acessar: '#btnLogin',
  };
  var PROBLEMAS = [
    { txt: 'aposta idêntica', msg: 'O site avisou que já existe uma aposta igual a este jogo no carrinho. Responda no aviso do site e depois clique em Continuar (ou Pular este jogo).' },
    { txt: 'valor máximo de apostas permitido diariamente', msg: 'O site avisou que este jogo passa do limite de valor por dia da sua conta. Responda no aviso do site; se não quiser passar do limite, clique em Parar.' },
    { txt: 'quantidade máxima de apostas já foi atingida', msg: 'O carrinho do site chegou ao limite de apostas. Pague este carrinho e depois clique em Continuar para mandar os próximos jogos.', limite: true },
    { txt: 'Sua aposta está incompleta', msg: 'O site disse que a aposta ficou incompleta. Clique em Continuar para tentar este jogo de novo.' },
    { txt: 'suspens', msg: 'O site avisou que sua conta está com apostas suspensas. Resolva no site da CAIXA.' },
  ];

  var estado = null; // { jogos: number[][], proximo, recebidoEm, irParaMega, colocados }
  var rodando = false, parar = false, aviso = '', pausa = null, minimizado = false;

  // 1) Ler os jogos do endereço antes de o site começar (o site não vê esse pedaço)
  var r = typeof MSP !== 'undefined' ? MSP.doEndereco(location.hash) : null;
  if (r) {
    try { history.replaceState(history.state, '', location.pathname + location.search + r.hashLimpo); } catch (e) { /* segue */ }
    if (r.jogos && r.jogos.length) {
      estado = { jogos: r.jogos, proximo: 0, colocados: 0, recebidoEm: Date.now(), irParaMega: true };
      salvar();
      aviso = r.jogos.length + (r.jogos.length === 1 ? ' jogo recebido' : ' jogos recebidos') + ' do app.';
    } else {
      aviso = 'O endereço trouxe jogos com defeito. Volte ao app e clique de novo em Enviar ao carrinho da CAIXA.';
    }
  }

  function salvar() { var o = {}; o[CHAVE] = estado; chrome.storage.local.set(o); }
  function apagar() { estado = null; pausa = null; chrome.storage.local.remove(CHAVE); desenhar(); }
  var esperar = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  var $ = function (s) { return document.querySelector(s); };
  var logado = function () { return !!$(SEL.logado); };
  var naMega = function () { return /^#\/mega-sena\/?(\?|$)/.test(location.hash) && !!$(SEL.dezena(1)) && !!$(SEL.colocar); };
  var restantes = function () { return estado ? estado.jogos.length - estado.proximo : 0; };
  function noCarrinho() { var c = $(SEL.carrinho); var n = c ? parseInt((c.textContent || '').replace(/\D+/g, ''), 10) : NaN; return isNaN(n) ? 0 : n; }
  function textoVisivel() { return document.body ? document.body.innerText || '' : ''; }
  function problemasNaTela() { var t = textoVisivel(); return PROBLEMAS.filter(function (p) { return t.indexOf(p.txt) >= 0; }); }
  function clicar(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); }
  function qtdNoSite() {
    var mais = $(SEL.mais); var caixa = mais && mais.closest('.input-mais-menos');
    var span = caixa && caixa.querySelector(':scope > span');
    var n = span ? parseInt(span.textContent, 10) : NaN; return isNaN(n) ? null : n;
  }

  // 2) Depois do login (ou do aviso de idade), levar direto para a página da Mega-Sena
  function irParaMega() { if (!/^#\/mega-sena/.test(location.hash)) location.hash = '#/mega-sena'; }
  function vigiarPagina() {
    if (!estado || !estado.irParaMega || restantes() <= 0) return;
    var h = location.hash;
    if (/^#\/mega-sena/.test(h)) { if (logado()) { estado.irParaMega = false; salvar(); } return; }
    if (/termos-de-uso|cadastr|ativar|senha|validar-cpf|lgpd/i.test(h)) return; // telas que o jogador precisa responder
    if (!document.body || !$(SEL.carrinho)) return; // site ainda carregando
    irParaMega();
  }

  // 3) Marcar um jogo e colocar no carrinho
  async function marcarJogo(nums) {
    clicar($(SEL.limpar)); await esperar(200);
    if (document.querySelectorAll(SEL.marcadas).length) { clicar($(SEL.limpar)); await esperar(300); }
    for (var t = 0; t < 30 && qtdNoSite() !== nums.length; t++) {
      var q = qtdNoSite(); if (q === null) throw new Error('Não achei a quantidade de números no volante do site.');
      clicar($(q < nums.length ? SEL.mais : SEL.menos)); await esperar(90);
    }
    if (qtdNoSite() !== nums.length) throw new Error('O site não aceitou jogo de ' + nums.length + ' números. Confira no site quantos números a Mega-Sena aceita hoje.');
    for (var i = 0; i < nums.length; i++) {
      var a = $(SEL.dezena(nums[i]));
      if (!a) throw new Error('Não achei a dezena ' + nums[i] + ' no volante do site.');
      if (!a.classList.contains('selected')) { clicar(a); await esperar(70); }
      if (!a.classList.contains('selected')) { clicar(a); await esperar(150); }
      if (!a.classList.contains('selected')) throw new Error('O site não marcou a dezena ' + nums[i] + '.');
    }
    var marcadas = document.querySelectorAll(SEL.marcadas).length;
    if (marcadas !== nums.length) throw new Error('O volante ficou com ' + marcadas + ' dezenas marcadas em vez de ' + nums.length + '.');
  }

  async function colocarUm() {
    var nums = estado.jogos[estado.proximo];
    await marcarJogo(nums);
    var antes = noCarrinho();
    var jaNaTela = problemasNaTela().map(function (p) { return p.txt; });
    clicar($(SEL.colocar));
    for (var t = 0; t < 100; t++) { // até 20 s
      await esperar(200);
      if (noCarrinho() > antes) return true;
      var novos = problemasNaTela().filter(function (p) { return jaNaTela.indexOf(p.txt) < 0; });
      if (novos.length) { pausa = { msg: novos[0].msg, antes: antes, limite: !!novos[0].limite }; return false; }
    }
    pausa = { msg: 'O site não confirmou este jogo no carrinho. Confira o carrinho e clique em Continuar para tentar de novo (ou Pular este jogo).', antes: antes };
    return false;
  }

  async function rodar() {
    if (rodando || !estado) return;
    if (!logado()) { aviso = 'Entre com sua conta primeiro (botão Acessar no alto da página).'; desenhar(); return; }
    if (!naMega()) { irParaMega(); aviso = 'Abrindo a página da Mega-Sena… clique em Colocar no carrinho de novo quando ela aparecer.'; desenhar(); return; }
    rodando = true; parar = false; pausa = null; aviso = ''; desenhar();
    try {
      while (!parar && estado && estado.proximo < estado.jogos.length) {
        var ok = await colocarUm();
        if (!ok) break;
        estado.proximo++; estado.colocados = (estado.colocados || 0) + 1; salvar(); desenhar();
        await esperar(350);
      }
      if (estado && estado.proximo >= estado.jogos.length) aviso = 'Pronto! Todos os jogos estão no carrinho. Abra o carrinho do site, confira e pague direto à CAIXA.';
      else if (parar) aviso = 'Parado. Clique em Colocar no carrinho para continuar de onde parou.';
    } catch (e) {
      pausa = { msg: (e && e.message) || 'Algo deu errado ao marcar o jogo.', antes: noCarrinho() };
    } finally { rodando = false; desenhar(); }
  }

  function continuar(pular) {
    if (!estado || !pausa) return;
    var avancou = pular || noCarrinho() > pausa.antes;
    if (avancou && estado.proximo < estado.jogos.length) { estado.proximo++; if (!pular) estado.colocados = (estado.colocados || 0) + 1; salvar(); }
    pausa = null; rodar();
  }

  // 4) Quadro na página
  var host, raiz;
  var CSS = ':host{all:initial}' +
    '.q{position:fixed;right:16px;bottom:16px;z-index:2147483646;width:320px;font:14px/1.4 system-ui,Segoe UI,Arial,sans-serif;color:#eafff2;background:#04170d;border:2px solid #1fa463;border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.45);padding:12px 14px}' +
    '.q.min{width:auto;padding:8px 12px;cursor:pointer}' +
    '.t{display:flex;align-items:center;gap:8px;font-weight:700;color:#f4c542;margin-bottom:6px}.t span{flex:1}' +
    '.x{background:none;border:0;color:#9fd8b6;font-size:18px;cursor:pointer;padding:0 2px}' +
    'p{margin:6px 0}.s{color:#9fd8b6;font-size:12px}.e{color:#ffd27a}' +
    '.b{display:block;width:100%;margin-top:8px;padding:10px;border:0;border-radius:8px;font:700 15px system-ui,Segoe UI,Arial,sans-serif;cursor:pointer;background:#f4c542;color:#1b1400}' +
    '.b.v{background:#1fa463;color:#fff}.b.c{background:#143a25;color:#eafff2;font-weight:600;font-size:13px;padding:7px}' +
    '.b:disabled{opacity:.55;cursor:default}' +
    '.bar{height:8px;background:#143a25;border-radius:4px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:#1fa463}' +
    '.j{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:#cfeedd}';

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function botao(txt, cls, fn, desligado) { var b = el('button', 'b ' + (cls || ''), txt); b.type = 'button'; b.disabled = !!desligado; b.addEventListener('click', fn); return b; }
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };

  function desenhar() {
    if (!document.body) return;
    if (!estado && !aviso) { if (host) host.remove(); host = null; return; }
    if (!host || !host.isConnected) {
      host = el('div'); host.id = 'msp-carrinho';
      raiz = host.attachShadow({ mode: 'open' });
      document.documentElement.appendChild(host);
    }
    raiz.innerHTML = '';
    var st = el('style'); st.textContent = CSS; raiz.appendChild(st);
    var q = el('div', 'q' + (minimizado ? ' min' : '')); raiz.appendChild(q);
    var total = estado ? estado.jogos.length : 0, feitos = estado ? estado.proximo : 0;
    if (minimizado) { q.textContent = '🛒 MegaSena Premium · ' + feitos + '/' + total; q.addEventListener('click', function () { minimizado = false; desenhar(); }); return; }
    var t = el('div', 't'); t.appendChild(el('span', null, '🛒 MegaSena Premium'));
    var xm = el('button', 'x', '–'); xm.title = 'Minimizar'; xm.addEventListener('click', function () { minimizado = true; desenhar(); }); t.appendChild(xm);
    q.appendChild(t);
    if (!estado) { q.appendChild(el('p', 'e', aviso)); var f = botao('Fechar', 'c', function () { aviso = ''; desenhar(); }); q.appendChild(f); return; }

    q.appendChild(el('p', null, total + (total === 1 ? ' jogo da Mega-Sena' : ' jogos da Mega-Sena') + ' vindos do app. Colocados no carrinho: ' + (estado.colocados || 0) + (feitos > (estado.colocados || 0) ? ' (pulados: ' + (feitos - (estado.colocados || 0)) + ')' : '') + '. Faltam: ' + (total - feitos) + '.'));
    var bar = el('div', 'bar'), i = el('i'); i.style.width = (total ? Math.round(100 * feitos / total) : 0) + '%'; bar.appendChild(i); q.appendChild(bar);
    if (feitos < total) q.appendChild(el('p', 'j', 'Próximo: ' + estado.jogos[feitos].map(p2).join(' ')));
    if (aviso) q.appendChild(el('p', aviso.indexOf('Pronto') === 0 ? null : 'e', aviso));
    if (pausa) q.appendChild(el('p', 'e', pausa.msg));

    if (rodando) {
      q.appendChild(el('p', 's', 'Marcando os jogos no volante… não mexa na página até terminar.'));
      q.appendChild(botao('Parar', 'c', function () { parar = true; aviso = 'Parando depois deste jogo…'; desenhar(); }));
    } else if (feitos >= total) {
      q.appendChild(botao('Abrir o carrinho', 'v', function () { var c = $(SEL.carrinho); if (c) clicar(c); }));
      q.appendChild(botao('Apagar estes jogos da extensão', 'c', apagar));
    } else if (pausa) {
      q.appendChild(botao('Continuar', '', function () { continuar(false); }));
      if (!pausa.limite) q.appendChild(botao('Pular este jogo', 'c', function () { continuar(true); }));
      q.appendChild(botao('Parar', 'c', function () { pausa = null; aviso = 'Parado. Clique em Colocar no carrinho para continuar de onde parou.'; desenhar(); }));
    } else if (!logado()) {
      q.appendChild(el('p', 's', 'Para colocar no carrinho, entre com a sua conta da CAIXA. Depois do login a extensão abre a página da Mega-Sena sozinha.'));
      q.appendChild(botao('Acessar minha conta', 'v', function () { var b = $(SEL.acessar); if (b) clicar(b); else aviso = 'Use o botão Acessar no alto da página.'; desenhar(); }, !$(SEL.acessar)));
    } else if (!naMega()) {
      q.appendChild(botao('Ir para a Mega-Sena', 'v', function () { irParaMega(); }));
    } else {
      q.appendChild(botao(feitos ? 'Continuar colocando no carrinho' : 'Colocar no carrinho', '', rodar));
      q.appendChild(el('p', 's', 'A extensão marca cada jogo no volante e usa o botão Colocar no Carrinho do site. Você confere e paga no carrinho da CAIXA.'));
    }
    if (!rodando && feitos < total) q.appendChild(botao('Apagar estes jogos', 'c', function () { if (confirmarApagar()) apagar(); }));
  }
  var pedindoApagar = 0;
  function confirmarApagar() { // dois cliques em até 4 s, sem janela do navegador
    var agora = Date.now();
    if (agora - pedindoApagar < 4000) return true;
    pedindoApagar = agora; aviso = 'Clique de novo em Apagar para confirmar.'; desenhar(); return false;
  }

  // começo: lê o que já estava guardado (de outra aba ou antes do login)
  function iniciar() {
    chrome.storage.local.get(CHAVE, function (o) {
      if (!estado && o && o[CHAVE] && o[CHAVE].jogos) estado = o[CHAVE];
      desenhar();
      var ultimo = '';
      setInterval(function () {
        vigiarPagina();
        var marca = [location.hash, logado(), naMega(), !!$(SEL.acessar)].join('|');
        if (marca !== ultimo && !rodando) { ultimo = marca; desenhar(); }
        if (host && !host.isConnected) desenhar();
      }, 700);
    });
    chrome.storage.onChanged.addListener(function (mud, area) {
      if (area !== 'local' || !mud[CHAVE] || rodando) return;
      estado = mud[CHAVE].newValue || null; desenhar();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
