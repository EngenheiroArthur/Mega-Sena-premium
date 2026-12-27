// Efeito "ACUMULOU": chuva de brilho e estouros em quatro cores, uma vez por concurso em cada aparelho.
// Não segura a tela: um toque encerra e já vale o toque.
import { useEffect, useRef, useState } from 'react';
import type { Premio } from '../../api';
import { acumulou } from './Premio';

const CHAVE = 'ntm-acumulou-visto', DURACAO = 4000;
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

interface Ponto { x: number; y: number; vx: number; vy: number; r: number; cor: string; nasce: number; vida: number; gira: number }
/** tudo que vai voar, sorteado uma vez; `t` em segundos */
function preparar(w: number, h: number): Ponto[] {
  const ps: Ponto[] = [], cor = () => CORES[Math.floor(Math.random() * CORES.length)], u = Math.min(w, h) / 400;
  const chuva = Math.min(170, Math.round((w * h) / 5200));
  for (let i = 0; i < chuva; i++) ps.push({ x: Math.random() * w, y: -20, vx: (Math.random() - 0.5) * 40, vy: h * (0.32 + Math.random() * 0.4), r: (1.6 + Math.random() * 2.6) * u, cor: cor(), nasce: Math.random() * 2.6, vida: 2.4, gira: Math.random() * 6 });
  const estouros = 9;
  for (let e = 0; e < estouros; e++) {
    const x = w * (0.12 + Math.random() * 0.76), y = h * (0.12 + Math.random() * 0.55), nasce = 0.15 + e * 0.32, c = CORES[e % CORES.length];
    for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, v = (110 + Math.random() * 130) * u; ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (1.8 + Math.random() * 1.8) * u, cor: Math.random() < 0.8 ? c : '#fff', nasce, vida: 1 + Math.random() * 0.5, gira: 0 }); }
  }
  return ps;
}

function Chuva({ valor, data, fim }: { valor: number; data: string; fim: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null), conta = useRef<HTMLSpanElement>(null), caixa = useRef<HTMLDivElement>(null);
  const acabar = useRef(fim); acabar.current = fim;
  useEffect(() => {
    const cv = tela.current!, ctx = cv.getContext('2d')!, w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const ps = preparar(w, h);
    let q = 0, ini = 0;
    const quadro = (agora: number) => {
      ini ||= agora;
      const ms = agora - ini, t = ms / 1000;
      if (ms >= DURACAO) { acabar.current(); return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const some = Math.min(1, (DURACAO - ms) / 500);
      for (const p of ps) {
        const i = t - p.nasce;
        if (i < 0 || i > p.vida) continue;
        const freio = p.gira ? i : (1 - Math.exp(-2.6 * i)) / 2.6, x = p.x + p.vx * freio, y = p.y + p.vy * freio + (p.gira ? 0 : 60 * i * i);
        const luz = (p.gira ? 0.55 + 0.45 * Math.sin(i * 9 + p.gira) : 1 - i / p.vida) * some;
        ctx.fillStyle = p.cor;
        ctx.globalAlpha = luz * 0.28; ctx.beginPath(); ctx.arc(x, y, p.r * 3, 0, 7); ctx.fill();
        ctx.globalAlpha = luz; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
      }
      const sobe = Math.min(1, Math.max(0, (ms - 350) / 1900)), v = valor * (1 - (1 - sobe) ** 3);
      if (conta.current) conta.current.textContent = `R$ ${(sobe === 1 ? valor : Math.floor(v / 1e4) * 1e4).toLocaleString('pt-BR')}`;
      if (caixa.current) caixa.current.style.opacity = String(some);
      q = requestAnimationFrame(quadro);
    };
    q = requestAnimationFrame(quadro);
    const toque = () => acabar.current();
    addEventListener('pointerdown', toque, true); addEventListener('keydown', toque, true); addEventListener('wheel', toque, { passive: true });
    return () => { cancelAnimationFrame(q); removeEventListener('pointerdown', toque, true); removeEventListener('keydown', toque, true); removeEventListener('wheel', toque); };
  }, [valor]);
  return (
    <div className="pn-chuva" role="status">
      <canvas ref={tela} aria-hidden="true" />
      <div className="pn-selo" ref={caixa}><b>ACUMULOU!</b><small>Próximo prêmio estimado</small><span ref={conta} aria-hidden="true">R$ 0</span><small>Sorteio em {data}</small></div>
    </div>
  );
}
