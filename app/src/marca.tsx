// Assinatura institucional LotoVision (proposta). Só visual: não muda dados nem funções.
const CANAIS = [
  { nome: 'Portal', sub: 'lotovision.com.br', url: 'https://lotovision.com.br', d: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20' },
  { nome: 'Instagram', sub: '@lotovision.ia', url: 'https://www.instagram.com/lotovision.ia/', d: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M17.5 6.5h.01' },
  { nome: 'Facebook', sub: 'LotoVision', url: 'https://www.facebook.com/share/1VL1keRCio/?mibextid=wwXIfr', d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z' },
  { nome: 'YouTube', sub: '@lotovisionIA', url: 'https://www.youtube.com/@lotovisionIA', d: 'M22.5 6.4a2.8 2.8 0 0 0-2-2C18.7 4 12 4 12 4s-6.7 0-8.5.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 5.6a2.8 2.8 0 0 0 2 2c1.8.4 8.5.4 8.5.4s6.7 0 8.5-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-5.6zM10 15.5v-7l6 3.5z' },
];
const Icone = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export function Canais() {
  return <div className="lv-canais">{CANAIS.map((c) => <a key={c.nome} href={c.url} target="_blank" rel="noopener" aria-label={`${c.nome} LotoVision`}><Icone d={c.d} /><span><b>{c.nome}</b><small>{c.sub}</small></span></a>)}</div>;
}

export function CanaisCurtos() {
  return <div className="lv-curtos">{CANAIS.map((c) => <a key={c.nome} href={c.url} target="_blank" rel="noopener" aria-label={`${c.nome} LotoVision`}><Icone d={c.d} /></a>)}</div>;
}

export function CartaoLotoVision() {
  return (
    <div className="card lv-cartao">
      <div className="lv-faixa"><img src="marca/lotovision-logo.png" alt="LotoVision by Lotérica Nova Tanabi" /></div>
      <p className="lv-slogan">Inteligência para quem sonha.</p>
      <p className="aviso" style={{ marginTop: 0 }}>O Mega-Vision faz parte da família LotoVision, by Lotérica Nova Tanabi. Acompanhe nossos canais:</p>
      <Canais />
    </div>
  );
}

export function AssinaturaRodape() {
  return (
    <footer className="lv-rodape">
      <img src="marca/lotovision-simbolo.png" alt="" />
      <div><b>LotoVision</b> <span>· by Lotérica Nova Tanabi</span><br /><i>Inteligência para quem sonha.</i></div>
    </footer>
  );
}
