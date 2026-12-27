import { useEffect } from 'react';
export const p2 = (n: number) => String(n).padStart(2, '0');
export function Mini({ nums, on = [], fx = [], br = [] }: { nums: number[]; on?: number[]; fx?: number[]; br?: number[] }) {
  return <span className="mini">{nums.map((n) => <i key={n} className={fx.includes(n) ? 'fx' : br.includes(n) ? 'br' : on.includes(n) ? 'on' : ''}>{p2(n)}</i>)}</span>;
}
export const Aviso = () => <p className="aviso">Os estudos e filtros reduzem a quantidade de jogos; não mudam a chance de cada jogo, que é de 1 em 50.063.860 para a sena (6 acertos). App independente, não oficial da CAIXA. Jogue com responsabilidade, só maiores de 18 anos.</p>;
/** Mega-Sena: 60 dezenas no volante (6 linhas de 10), 6 por jogo */
export const N = 60, K = 6;
export const TODAS = Array.from({ length: N }, (_, i) => i + 1);
export const faixaPremio = (a: number) => (a === 6 ? 'Sena' : a === 5 ? 'Quina' : a === 4 ? 'Quadra' : `${a} ${a === 1 ? 'acerto' : 'acertos'}`);

/** Mantém parado na tela o botão que a pessoa tocou quando o conteúdo acima dele muda de altura
 *  (no celular o quadro "Saíram juntas?" cresce e encolhe a cada toque e a tela pulava para cima e para baixo).
 *  Vale por alguns segundos após o toque (a consulta ao servidor chega depois); se a pessoa rolar, solta. */
let ancora: { el: Element; top: number; ate: number } | null = null;
export const fixarToque = (el: Element) => { ancora = { el, top: el.getBoundingClientRect().top, ate: Date.now() + 5000 }; };
/** liga a vigia da âncora; usado uma vez, no App */
export function useFixarToque() {
  useEffect(() => {
    const ajustar = () => {
      const a = ancora;
      if (!a) return;
      if (Date.now() > a.ate || !a.el.isConnected) { ancora = null; return; }
      const d = a.el.getBoundingClientRect().top - a.top;
      if (Math.abs(d) > 0.5) window.scrollBy(0, d);
    };
    const soltar = () => { ancora = null; };
    const ro = new ResizeObserver(ajustar);
    ro.observe(document.body);
    window.addEventListener('touchmove', soltar, { passive: true });
    window.addEventListener('wheel', soltar, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener('touchmove', soltar); window.removeEventListener('wheel', soltar); };
  }, []);
}
