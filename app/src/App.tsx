import { AssinaturaRodape, CanaisCurtos } from './marca';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { escolha, marcadas, ouvir } from './escolha';
import { useFixarToque } from './comum';
import { Placar, Recado } from './toques';
import { api } from './api';
import { Painel } from './telas/Painel';
import { Pergunte } from './telas/Pergunte';
import { Resultado } from './telas/Resultado';
import { Estudos } from './telas/Estudos';
import { Filtros } from './telas/Filtros';
import { Jogos } from './telas/Jogos';
import { Conta } from './telas/Conta';
import { TermoAceite } from './telas/Termo';
import { AvisoAdmin } from './telas/AvisoAdmin';

type Aba = 'painel' | 'pergunte' | 'resultado' | 'estudos' | 'filtros' | 'jogos' | 'conta';
const ICONES: Record<Aba, string> = {
  painel: 'M3 13h4v8H3z M10 8h4v13h-4z M17 3h4v18h-4z',
  pergunte: 'M4 5h16v11H9l-5 4z M8 10h.01 M12 10h.01 M16 10h.01',
  resultado: 'M4 4h16v16H4z M8 8h2v2H8z M14 8h2v2h-2z M8 14h2v2H8z M14 14h2v2h-2z',
  estudos: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  filtros: 'M6 3h12l4 6-10 12L2 9z',
  jogos: 'M12 3v18 M3 12h18 M5 5l14 14 M19 5L5 19',
  conta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4 4-6 8-6s7 2 8 6',
};
const NOMES: Record<Aba, string> = { painel: 'Painel', pergunte: 'Pergunte', resultado: 'Conferir', estudos: 'Estatística', filtros: 'Filtros', jogos: 'Faça seu jogo', conta: 'Conta' };

/** celular: barra de baixo (o resto fica em "Mais"); computador: menu à esquerda */
const BARRA: Aba[] = ['painel', 'estudos', 'jogos', 'resultado'], MAIS: Aba[] = ['filtros', 'pergunte', 'conta'];
const LATERAL: Aba[] = ['painel', 'estudos', 'jogos', 'filtros', 'resultado', 'pergunte', 'conta'];
const Icone = ({ d, grosso }: { d: string; grosso?: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={grosso ? 3.5 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

// identificador aleatório do aparelho, só para contar pessoas (não tem nome nem dado pessoal)
const visitante = (() => {
  try {
    let v = localStorage.getItem('ntm-visitante');
    if (!v) { v = crypto.randomUUID(); localStorage.setItem('ntm-visitante', v); }
    return v;
  } catch { return null; }
})();

// versão nova no ar: compara o arquivo do app carregado com o que o servidor entrega agora
const meuJs = (document.querySelector('script[type="module"][src*="assets/index-"]') as HTMLScriptElement | null)?.src.split('/').pop() ?? '';
async function temVersaoNova() {
  if (!meuJs) return false;
  try {
    const html = await (await fetch('./', { cache: 'no-store' })).text();
    const js = /assets\/(index-[^"']+\.js)/.exec(html)?.[1];
    return !!js && js !== meuJs;
  } catch { return false; }
}

export function App() {
  const [aba, setAba] = useState<Aba>(() => (location.hash.slice(1) as Aba) || 'painel');
  const [premium, setPremium] = useState(false);
  useEffect(() => { if (location.hash.slice(1) !== aba) location.hash = aba; window.scrollTo(0, 0); }, [aba]);
  useEffect(() => { if (visitante) api.uso(visitante, aba).catch(() => {}); }, [aba]);
  useEffect(() => {
    const ao = () => { const h = location.hash.slice(1) as Aba; if (h in NOMES) setAba(h); };
    addEventListener('hashchange', ao); return () => removeEventListener('hashchange', ao);
  }, []);
  useEffect(() => { api.conta().then((c) => setPremium(c.premium)).catch(() => setPremium(false)); }, []);
  // confere a cada 5 minutos e ao voltar para o app se há versão nova publicada
  const [nova, setNova] = useState(false);
  useEffect(() => {
    const checar = () => { temVersaoNova().then((n) => n && setNova(true)); };
    checar();
    const t = setInterval(checar, 5 * 60e3);
    const vis = () => { if (document.visibilityState === 'visible') checar(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, []);
  // trocar de menu já descarta o que estava na tela: se há versão nova, aproveita e carrega ela
  const irPara = (a: Aba) => { if (nova) { location.hash = a; location.reload(); } else setAba(a); };
  useFixarToque();
  const [consulta, setConsulta] = useState(false);
  const [mais, setMais] = useState(false);
  const marcadasN = useSyncExternalStore(ouvir, () => marcadas(escolha().cartao).length);
  const ir = (a: Aba) => { setMais(false); setConsulta(false); irPara(a); };
  const abrirConsulta = () => { if (aba === 'painel') setConsulta((c) => !c); else { setConsulta(true); setAba('painel'); } };
  const item = (a: Aba, nome = NOMES[a]) => (
    <button key={a} className={a === 'jogos' ? 'destaque' : undefined} aria-current={aba === a ? 'page' : undefined} onClick={() => ir(a)}>
      <Icone d={ICONES[a]} /><span>{nome}</span>{a === 'jogos' && marcadasN > 0 && <b className="conta" aria-label={`${marcadasN} dezenas marcadas`}>{marcadasN}</b>}
    </button>
  );
  const noMais = MAIS.includes(aba);
  return (
    <>
      <header className="top">
        <img src="icone-192.png?v=2" alt="" /><b>Mega-Vision</b>{premium && <span className="badge">PREMIUM</span>}
        <span>Estudos para Mega-Sena</span>
        <Placar abrir={() => ir('jogos')} />
      </header>
      {/* celular: barra de baixo */}
      <nav className="nav" aria-label="Seções">
        {BARRA.map((a) => item(a, a === 'jogos' ? 'Seu jogo' : NOMES[a]))}
        <button aria-expanded={mais} aria-current={noMais ? 'page' : undefined} onClick={() => setMais((m) => !m)}><Icone d="M5 12h.01 M12 12h.01 M19 12h.01" grosso /><span>Mais</span></button>
      </nav>
      {mais && <div className="mais-fundo" onClick={() => setMais(false)}><div className="mais" role="menu" onClick={(e) => e.stopPropagation()}>{MAIS.map((a) => item(a))}</div></div>}
      {/* computador: menu à esquerda */}
      <aside className="lateral">
        <div className="lateral-marca"><img src="icone-192.png?v=2" alt="" /><span><b>Mega-Vision</b><small>by Lotérica Nova Tanabi</small></span></div>
        {premium && <span className="lateral-selo">PREMIUM</span>}
        <Placar abrir={() => ir('jogos')} />
        <nav aria-label="Menu">{LATERAL.map((a) => item(a))}</nav>
        <button className="lateral-consulta" aria-expanded={consulta && aba === 'painel'} onClick={abrirConsulta}><b>Minha combinação ainda está atrasada?</b><span>{consulta && aba === 'painel' ? 'Fechar a consulta' : 'Consulte aqui'}</span></button>
        <div className="lateral-pe">
          <div className="lateral-logo"><img src="marca/lotovision-logo.png" alt="LotoVision by Lotérica Nova Tanabi" /></div>
          <i>Inteligência para quem sonha.</i>
          <CanaisCurtos />
          <small>18+ · Jogue com responsabilidade.<br />Estatísticas não preveem sorteios.</small>
        </div>
      </aside>
      <AvisoAdmin />
      {nova && <div className="versao-nova" role="status">Há uma versão nova do app. <button className="link" onClick={() => location.reload()}>Atualizar agora</button></div>}
      <main className={aba === 'jogos' ? 'largo' : aba === 'painel' ? 'painel' : undefined}>
        {aba === 'painel' && <Painel consulta={consulta} abrirConsulta={setConsulta} />}
        {aba === 'pergunte' && <Pergunte />}
        {aba === 'resultado' && <Resultado premium={premium} />}
        {aba === 'estudos' && <Estudos premium={premium} irConta={() => setAba('conta')} irJogos={() => irPara('jogos')} />}
        {aba === 'filtros' && <Filtros premium={premium} irConta={() => setAba('conta')} />}
        {aba === 'jogos' && <Jogos premium={premium} irConta={() => setAba('conta')} />}
        {aba === 'conta' && <Conta premium={premium} />}
        <AssinaturaRodape />
      </main>
      <Recado />
      <TermoAceite />
    </>
  );
}
