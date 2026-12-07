var CHAVE = 'mspCarrinho';
function mostrar() {
  chrome.storage.local.get(CHAVE, function (o) {
    var e = o[CHAVE], sit = document.getElementById('situacao'), ap = document.getElementById('apagar');
    if (!e || !e.jogos || !e.jogos.length) { sit.textContent = 'Nenhum jogo guardado agora.'; ap.hidden = true; return; }
    sit.textContent = e.jogos.length + ' jogos guardados. Já no carrinho: ' + e.proximo + ' de ' + e.jogos.length + '.';
    ap.hidden = false;
  });
}
document.getElementById('abrir').addEventListener('click', function () {
  chrome.tabs.create({ url: 'https://www.loteriasonline.caixa.gov.br/silce-web/#/mega-sena' });
});
document.getElementById('apagar').addEventListener('click', function () { chrome.storage.local.remove(CHAVE, mostrar); });
mostrar();
