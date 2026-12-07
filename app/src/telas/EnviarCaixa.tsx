// Apostar pela internet: o botão abre o site Loterias Online da CAIXA já com os jogos no endereço.
// A extensão "MegaSena Premium – Enviar ao carrinho" (pasta extensao-carrinho-mega do repositório)
// lê os jogos, guarda no navegador e, depois do login do jogador, marca cada um no volante da Mega-Sena
// e usa o botão "Colocar no Carrinho" do site. O jogador confere e paga direto à CAIXA.
// Só no computador: o app da CAIXA no celular é fechado e o Chrome do celular não aceita extensões.

/** Endereços da extensão nas lojas. Preencher depois de publicada (vazio = ainda em teste). */
export const EXTENSAO_CHROME = '';
export const EXTENSAO_EDGE = '';

const SITE = 'https://www.loteriasonline.caixa.gov.br/silce-web/#/mega-sena';
const p2 = (n: number) => String(n).padStart(2, '0');

/** Mesmo formato lido pela extensão (formato.js): 1.<jogo>-<jogo>..., dezenas em 2 algarismos coladas. */
export function enderecoCarrinho(jogos: number[][]): string {
  const cod = '1.' + jogos.map((j) => [...j].sort((a, b) => a - b).map(p2).join('')).join('-');
  return `${SITE}?mspjogos=${cod}`;
}

/** Computador com mouse, fora do app instalado no celular. */
export function noComputador(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return false;
  const ua = navigator.userAgent;
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua)) return false;
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return false; // iPad que se apresenta como Mac
  return typeof matchMedia !== 'function' || matchMedia('(pointer: fine)').matches;
}

export function EnviarCaixa({ jogos }: { jogos: number[][] }) {
  const pc = noComputador();
  const n = jogos.length;
  const grandes = jogos.filter((j) => j.length > 20 || j.length < 6).length;
  if (!pc) {
    return (
      <div className="card">
        <b>Apostar pela internet</b>
        <p className="aviso" style={{ marginTop: 4 }}>O envio dos jogos ao carrinho da CAIXA funciona só no <b>computador</b> (Chrome ou Edge). No celular não dá: o app da CAIXA é fechado e o Chrome do celular não aceita extensões.</p>
        <p className="aviso">Aqui no celular, use <b>Copiar os jogos</b> ou <b>Baixar jogos (.txt)</b>, ou leve os volantes impressos à lotérica.</p>
      </div>
    );
  }
  const temLoja = EXTENSAO_CHROME || EXTENSAO_EDGE;
  return (
    <div className="card">
      <b>🛒 Enviar ao carrinho da CAIXA</b>
      <ol className="aviso" style={{ marginTop: 6, paddingLeft: 18 }}>
        <li>Instale uma vez a extensão <b>MegaSena Premium – Enviar ao carrinho</b> no Chrome ou no Edge{temLoja ? ':' : ' (ainda em teste: peça o arquivo à Lotérica Nova Tanabi).'}
          {EXTENSAO_CHROME && <> <a href={EXTENSAO_CHROME} target="_blank" rel="noopener">Chrome</a></>}
          {EXTENSAO_EDGE && <> · <a href={EXTENSAO_EDGE} target="_blank" rel="noopener">Edge</a></>}
        </li>
        <li>Clique no botão abaixo. O site Loterias Online da CAIXA abre já com os seus {n.toLocaleString('pt-BR')} {n === 1 ? 'jogo' : 'jogos'}.</li>
        <li>Entre com a sua conta da CAIXA. A página da Mega-Sena abre sozinha e aparece um quadro verde: clique em <b>Colocar no carrinho</b>.</li>
        <li>Confira o carrinho e pague direto no site da CAIXA.</li>
      </ol>
      {n > 100 && <p className="aviso">O site da CAIXA tem limite de apostas por carrinho e de valor por dia. Quando chegar no limite, a extensão para e avisa: pague o carrinho e clique em Continuar para mandar o resto.</p>}
      {grandes > 0 && <p className="erro">{grandes} {grandes === 1 ? 'jogo tem' : 'jogos têm'} quantidade de dezenas que o site não aceita (de 6 a 20).</p>}
      <div className="row" style={{ marginTop: 8 }}>
        {n && !grandes
          ? <a className="btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} href={enderecoCarrinho(jogos)} target="_blank" rel="noopener">Enviar ao carrinho da CAIXA</a>
          : <button className="btn" disabled>Enviar ao carrinho da CAIXA</button>}
      </div>
      <p className="aviso">O app não vende nem registra apostas: ele só prepara os jogos. A aposta vale depois de paga no site oficial da CAIXA.</p>
    </div>
  );
}
