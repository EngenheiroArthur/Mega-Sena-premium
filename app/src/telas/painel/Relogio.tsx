// Relógio do Raio-X: meia-lua de gomos. Verde = faixa mais comum; dourado = o que saiu (ou a média do período);
// branco = a regulagem do próximo jogo. O que saiu nunca muda; os botões só andam a regulagem.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { andar, type Faixa, type Regulavel } from '../../../../server/src/studies/raiox.ts';

const GOMOS = 21, R = 47, CX = 60, CY = 57;
const ARCO = `M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}`;
/** começo e fim do mostrador, em valores da medida (contagens: cada valor ocupa um pedaço igual) */
const ESCALA: Record<Regulavel, Faixa> = { pares: [0, 6], soma: [78, 288], repetidas: [0, 4], primos: [0, 6], moldura: [0, 6] };
const limitar = (x: number) => Math.max(0, Math.min(1, x));
function escala(m: Regulavel) {
  const [a, b] = ESCALA[m];
  return m === 'soma'
    ? { ponto: (v: number) => limitar((v - a) / (b - a)), faixa: ([x, y]: Faixa) => [limitar((x - a) / (b - a)), limitar((y - a) / (b - a))] }
    : { ponto: (v: number) => limitar((v - a + 0.5) / (b - a + 1)), faixa: ([x, y]: Faixa) => [limitar((x - a) / (b - a + 1)), limitar((y - a + 1) / (b - a + 1))] };
}
const Trecho = ({ de, ate, classe, mask }: { de: number; ate: number; classe: string; mask: string }) =>
  <path className={classe} d={ARCO} pathLength={100} mask={`url(#${mask})`} strokeDasharray={`${Math.max(0, ate - de) * 100} 200`} strokeDashoffset={-de * 100} />;

export function Relogio({ m, nome, valor, texto, normal, passos, mudar, foraDoPadrao, etiqueta, linha, ativo, escolher }: {
  m: Regulavel; nome: string; valor: number; texto: string; normal: Faixa; passos: number | null; mudar: (p: number | null) => void;
  foraDoPadrao: boolean; etiqueta: string; linha: string; ativo: boolean; escolher: () => void;
}) {
  const id = useId().replace(/:/g, '');
  const e = escala(m), v = e.ponto(valor);
  const gomo = Math.min(GOMOS - 1, Math.floor(v * GOMOS));
  // posição mostrada (com fração) da regulagem: persegue o alvo sem pular
  const [pos, setPos] = useState(passos ?? 0);
  const mov = useRef({ pos: passos ?? 0, alvo: passos ?? 0, dir: 0, desde: 0, quadro: 0, antes: 0, dito: passos });
  const limites = useCallback((p: number) => andar(normal, m, p)[0] - normal[0], [normal, m]);
  const aviso = useRef(mudar); aviso.current = mudar;

  const quadro = useCallback((t: number) => {
    const o = mov.current, dt = Math.min(0.05, (t - (o.antes || t)) / 1000);
    o.antes = t;
    const preso = o.dir ? (t - o.desde) / 1000 : 0;
    if (o.dir && preso > 0.35) {
      // segurando: anda liso e acelera
      const s = preso - 0.35, vel = m === 'soma' ? Math.min(95, 9 + 34 * s) : Math.min(5, 1.8 + 1.3 * s);
      o.pos += o.dir * vel * dt;
      const min = limites(-1e6), max = limites(1e6);
      o.pos = Math.max(min, Math.min(max, o.pos));
      o.alvo = limites(Math.round(o.pos));
    } else {
      const falta = o.alvo - o.pos;
      o.pos = Math.abs(falta) < 0.01 ? o.alvo : o.pos + falta * Math.min(1, dt * 14);
    }
    if (o.dito !== null && o.alvo !== o.dito) { o.dito = o.alvo; aviso.current(o.alvo); }
    setPos(o.pos);
    if (o.dir || o.pos !== o.alvo) o.quadro = requestAnimationFrame(quadro); else { o.quadro = 0; o.antes = 0; }
  }, [limites, m]);
  const ligar = useCallback(() => { const o = mov.current; if (!o.quadro) { o.antes = 0; o.quadro = requestAnimationFrame(quadro); } }, [quadro]);
  useEffect(() => () => cancelAnimationFrame(mov.current.quadro), []);
  // "Voltar tudo" ou o × mudam a regulagem por fora do relógio
  useEffect(() => { const o = mov.current; if (passos !== o.dito) { o.dito = passos; o.alvo = passos ?? 0; o.dir = 0; if (passos === null) { o.pos = 0; setPos(0); } else ligar(); } }, [passos, ligar]);

  const passo = (dir: number) => { const o = mov.current; escolher(); o.alvo = limites(o.alvo + dir); o.dito = o.alvo; aviso.current(o.alvo); ligar(); };
  const soltar = () => { mov.current.dir = 0; };
  const botao = (dir: number, sinal: string, fala: string) => (
    <button type="button" aria-label={`${nome}: ${fala}`}
      onPointerDown={(ev) => { if (ev.button) return; ev.currentTarget.setPointerCapture(ev.pointerId); passo(dir); const o = mov.current; o.dir = dir; o.desde = performance.now(); ligar(); }}
      onPointerUp={soltar} onPointerCancel={soltar} onLostPointerCapture={soltar} onContextMenu={(ev) => ev.preventDefault()}
      onClick={(ev) => { if (ev.detail === 0) passo(dir); }}>{sinal}</button>
  );

  const nl = e.faixa(normal), regulado = passos !== null;
  const rl = e.faixa([normal[0] + pos, normal[1] + pos]), meio = (rl[0] + rl[1]) / 2;
  const jogo = regulado ? andar(normal, m, passos) : null;
  const giro = (t: number) => `rotate(${t * 180 - 90} ${CX} ${CY})`;
  return (
    <div className={`pn-relogio ${ativo ? 'ativo' : ''} ${foraDoPadrao ? 'fora' : ''}`}>
      <button type="button" className="pn-relogio-ver" onClick={escolher} aria-pressed={ativo} aria-label={`${nome}: ${texto}, ${etiqueta}. Ver no gráfico`}>
        <span className="pn-relogio-nome">{nome}</span>
        <svg viewBox="0 0 120 62" aria-hidden="true">
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="62">
            <path d={ARCO} pathLength={GOMOS * 10} fill="none" stroke="#fff" strokeWidth="13" strokeDasharray="7.8 2.2" strokeDashoffset="-1.1" />
          </mask>
          <g fill="none" strokeWidth="11">
            <Trecho de={0} ate={1} classe="g-fundo" mask={id} />
            <g className="g-normal"><Trecho de={nl[0]} ate={nl[1]} classe="" mask={id} /></g>
            {regulado && <g className="g-jogo"><Trecho de={rl[0]} ate={rl[1]} classe="" mask={id} /></g>}
            <g className="g-saiu"><Trecho de={gomo / GOMOS} ate={(gomo + 1) / GOMOS} classe="" mask={id} /></g>
          </g>
          {regulado && <path className="s-jogo" d={`M${CX - 5} 0.5h10l-5 7z`} transform={giro(meio)} />}
          <path className="s-saiu" d={`M${CX} 17l5 8.5h-10z`} transform={giro((gomo + 0.5) / GOMOS)} />
        </svg>
        <b className="pn-relogio-valor">{texto}</b>
        <small className="pn-ponta a">{ESCALA[m][0]}</small><small className="pn-ponta b">{ESCALA[m][1]}{m === 'repetidas' && '+'}</small>
        <em>{etiqueta}</em>
        <small className="pn-relogio-normal">normal: {m === 'repetidas' ? `${normal[0]} ou ${normal[1]}` : `${normal[0]} a ${normal[1]}`}</small>
      </button>
      <div className="pn-relogio-linha">{jogo ? <>jogo: <b>{jogo[0]} a {jogo[1]}</b><button type="button" aria-label={`Tirar a regulagem de ${nome}`} onClick={() => mudar(null)}>×</button></> : linha}</div>
      <div className="pn-relogio-bot">{botao(-1, '−', 'menos')}{botao(1, '+', 'mais')}</div>
    </div>
  );
}
