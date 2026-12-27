// Efeito "ACUMULOU": chuva de brilho e estouros em quatro cores, uma vez por concurso em cada aparelho.
// Prêmio estimado de R$ 100 milhões ou mais ganha a versão forte: raios dourados, fitas e um final maior.
// Não segura a tela: um toque encerra e já vale o toque.
import { useEffect, useRef, useState } from 'react';
import type { Premio } from '../../api';
import { acumulou } from './Premio';

const CHAVE = 'ntm-acumulou-visto', DURACAO = 4000, DURACAO_FORTE = 6500;
/** a partir daqui o prêmio pede a versão forte */
const FORTE = 100e6;
const CORES = ['#ffd23f', '#b44cff', '#ff5fb7', '#6fd3ff'];
const visto = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } };
const marcar = (n: number) => { try { localStorage.setItem(CHAVE, String(n)); } catch { /* sem armazenamento: aparece de novo na próxima vez */ } };

export function Acumulou({ p }: { p?: Premio | null }) {
  const [no, setNo] = useState(false);
  const concurso = p?.concurso ?? 0, deve = acumulou(p) && !!p?.proximo?.estimativa;
  useEffect(() => {
    if (!deve || visto() >= concurso) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { marcar(concurso); return; }
    // espera a abertura e o Termo de Uso saírem da frente
    const t = setInterval(() => {
      if (document.querySelector('.termo-fundo') || document.visibilityState !== 'visible') return;
      clearInterval(t); marcar(concurso); setNo(true);
    }, 300);
    return () => clearInterval(t);
  }, [deve, concurso]);
  return no && p?.proximo ? <Chuva valor={p.proximo.estimativa} data={p.proximo.data} fim={() => setNo(false)} /> : null;
}

interface Ponto { x: number; y: number; vx: number; vy: number; r: number; cor: string; nasce: number; vida: number; gira: number; fita?: boolean }
/** quando o contador do prêmio chega ao valor (em segundos): começo e tempo subindo */
const CONTA = { normal: [0.35, 1.9], forte: [0.6, 2.8] };
/** tudo que vai voar, sorteado uma vez; `t` em segundos */
function preparar(w: number, h: number, forte: boolean): Ponto[] {
  const ps: Ponto[] = [], cor = () => CORES[Math.floor(Math.random() * CORES.length)], u = Math.min(w, h) / 400;
  const chuva = Math.min(170, Math.round((w * h) / 5200));
  for (let i = 0; i < chuva; i++) ps.push({ x: Math.random() * w, y: -20, vx: (Math.random() - 0.5) * 40, vy: h * (0.32 + Math.random() * 0.4), r: (1.6 + Math.random() * 2.6) * u, cor: cor(), nasce: Math.random() * 2.6, vida: 2.4, gira: Math.random() * 6 });
  const estouros = forte ? 14 : 9;
  for (let e = 0; e < estouros; e++) {
    const x = w * (0.12 + Math.random() * 0.76), y = h * (0.12 + Math.random() * 0.55), nasce = 0.15 + e * 0.32, c = CORES[e % CORES.length];
    for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, v = (110 + Math.random() * 130) * u; ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (1.8 + Math.random() * 1.8) * u, cor: Math.random() < 0.8 ? c : '#fff', nasce, vida: 1 + Math.random() * 0.5, gira: 0 }); }
  }
  if (forte) {
    // fitas douradas durante todo o efeito e um grande estouro quando o contador para no valor
    const fitas = Math.min(120, Math.round((w * h) / 7000)), fim = CONTA.forte[0] + CONTA.forte[1];
    for (let i = 0; i < fitas; i++) ps.push({ x: Math.random() * w, y: -20, vx: (Math.random() - 0.5) * 70, vy: h * (0.26 + Math.random() * 0.3), r: (3 + Math.random() * 3) * u, cor: ['#ffd23f', '#fff1b0', '#ffb300'][i % 3], nasce: Math.random() * 5, vida: 3.6, gira: 1 + Math.random() * 6, fita: true });
    for (let e = 0; e < 5; e++) for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2, v = (190 + Math.random() * 230) * u;
      ps.push({ x: w * (0.1 + e * 0.2), y: h * (e % 2 ? 0.24 : 0.7), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (2 + Math.random() * 2.4) * u, cor: Math.random() < 0.6 ? '#ffd23f' : CORES[e % CORES.length], nasce: fim + e * 0.09, vida: 1.5 + Math.random() * 0.7, gira: 0 });
    }
  }
  return ps;
}

/** raios dourados girando devagar atrás do selo, e o clarão quando o contador chega ao valor */
function raios(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, some: number) {
  const n = 14, r = Math.hypot(w, h) / 2, entra = Math.min(1, t / 0.8), fim = CONTA.forte[0] + CONTA.forte[1];
  const luz = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r);
  luz.addColorStop(0, 'rgba(255,214,80,.5)'); luz.addColorStop(0.55, 'rgba(255,190,40,.16)'); luz.addColorStop(1, 'rgba(255,180,30,0)');
  ctx.globalAlpha = entra * some; ctx.fillStyle = luz; ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + t * 0.22; ctx.moveTo(w / 2, h / 2); ctx.arc(w / 2, h / 2, r, a, a + Math.PI / n); ctx.closePath(); }
  ctx.fill();
  const c = t - fim;
  if (c > 0 && c < 0.5) { ctx.globalAlpha = 0.32 * (1 - c / 0.5); ctx.fillStyle = '#ffe9a3'; ctx.fillRect(0, 0, w, h); }
}

function Chuva({ valor, data, fim }: { valor: number; data: string; fim: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null), conta = useRef<HTMLSpanElement>(null), caixa = useRef<HTMLDivElement>(null);
  const acabar = useRef(fim); acabar.current = fim;
  const forte = valor >= FORTE;
  useEffect(() => {
    const cv = tela.current!, ctx = cv.getContext('2d')!, w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const ps = preparar(w, h, forte), duracao = forte ? DURACAO_FORTE : DURACAO, [comeca, leva] = forte ? CONTA.forte : CONTA.normal;
    let q = 0, ini = 0;
    const quadro = (agora: number) => {
      ini ||= agora;
      const ms = agora - ini, t = ms / 1000;
      if (ms >= duracao) { acabar.current(); return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const some = Math.min(1, (duracao - ms) / 500);
      if (forte) raios(ctx, w, h, t, some);
      for (const p of ps) {
        const i = t - p.nasce;
        if (i < 0 || i > p.vida) continue;
        const freio = p.gira ? i : (1 - Math.exp(-2.6 * i)) / 2.6, x = p.x + p.vx * freio, y = p.y + p.vy * freio + (p.gira ? 0 : 60 * i * i);
        const luz = (p.gira ? 0.55 + 0.45 * Math.sin(i * 9 + p.gira) : 1 - i / p.vida) * some;
        ctx.fillStyle = p.cor;
        if (p.fita) {
          // a fita vira no ar: a largura abre e fecha
          ctx.globalAlpha = 0.9 * some; ctx.save(); ctx.translate(x + Math.sin(i * 2 + p.gira) * 14, y); ctx.rotate(p.gira + i * 1.6);
          ctx.fillRect(-p.r * Math.abs(Math.cos(i * 4 + p.gira)), -p.r * 1.7, p.r * 2 * Math.abs(Math.cos(i * 4 + p.gira)), p.r * 3.4); ctx.restore();
          continue;
        }
        ctx.globalAlpha = luz * 0.28; ctx.beginPath(); ctx.arc(x, y, p.r * 3, 0, 7); ctx.fill();
        ctx.globalAlpha = luz; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
      }
      const sobe = Math.min(1, Math.max(0, (t - comeca) / leva)), v = valor * (1 - (1 - sobe) ** 3);
      if (conta.current) conta.current.textContent = `R$ ${(sobe === 1 ? valor : Math.floor(v / 1e4) * 1e4).toLocaleString('pt-BR')}`;
      if (caixa.current) caixa.current.style.opacity = String(some);
      q = requestAnimationFrame(quadro);
    };
    q = requestAnimationFrame(quadro);
    const toque = () => acabar.current();
    addEventListener('pointerdown', toque, true); addEventListener('keydown', toque, true); addEventListener('wheel', toque, { passive: true });
    return () => { cancelAnimationFrame(q); removeEventListener('pointerdown', toque, true); removeEventListener('keydown', toque, true); removeEventListener('wheel', toque); };
  }, [valor, forte]);
  return (
    <div className={`pn-chuva ${forte ? 'forte' : ''}`} role="status">
      <canvas ref={tela} aria-hidden="true" />
      <div className="pn-selo" ref={caixa}><b>ACUMULOU!</b><small>Próximo prêmio estimado</small><span ref={conta} aria-hidden="true">R$ 0</span><small>Sorteio em {data}</small></div>
    </div>
  );
}
