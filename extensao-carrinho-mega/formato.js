// Formato dos jogos que o app MegaSena Premium manda no endereço do site da CAIXA.
// O app abre: https://www.loteriasonline.caixa.gov.br/silce-web/#/mega-sena?mspjogos=1.<jogos>
// <jogos> = cada jogo com as dezenas em 2 algarismos coladas (010203040506), jogos separados por "-".
// Este arquivo é igual ao usado nos testes (teste/testar.mjs).
var MSP = (function () {
  var MIN = 6, MAX = 20, LIMITE_JOGOS = 20000;
  function lerJogos(texto) {
    if (typeof texto !== 'string') return null;
    var m = /^1\.([0-9-]{12,})$/.exec(texto.trim());
    if (!m) return null;
    var partes = m[1].split('-');
    if (partes.length > LIMITE_JOGOS) return null;
    var jogos = [];
    for (var i = 0; i < partes.length; i++) {
      var p = partes[i];
      if (p.length % 2 !== 0) return null;
      var nums = [];
      for (var k = 0; k < p.length; k += 2) nums.push(parseInt(p.slice(k, k + 2), 10));
      if (nums.length < MIN || nums.length > MAX) return null;
      var vistos = {};
      for (var j = 0; j < nums.length; j++) {
        var n = nums[j];
        if (!(n >= 1 && n <= 60) || vistos[n]) return null;
        vistos[n] = true;
      }
      nums.sort(function (a, b) { return a - b; });
      jogos.push(nums);
    }
    return jogos;
  }
  /** Tira os jogos do endereço (#/mega-sena?mspjogos=...). Devolve {jogos, hashLimpo} ou null. */
  function doEndereco(hash) {
    var i = hash.indexOf('mspjogos=');
    if (i < 0) return null;
    var valor = hash.slice(i + 9).split('&')[0];
    try { valor = decodeURIComponent(valor); } catch (e) { return { jogos: null, hashLimpo: '#/mega-sena' }; }
    return { jogos: lerJogos(valor), hashLimpo: '#/mega-sena' };
  }
  return { lerJogos: lerJogos, doEndereco: doEndereco, MIN: MIN, MAX: MAX };
})();
if (typeof module !== 'undefined') module.exports = MSP;
