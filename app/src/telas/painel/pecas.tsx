// Peças pequenas do Painel: bolinha, cabeçalho de quadro, texto que se ajusta e medida de tamanho.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { p2 } from '../../comum';
import { Dezena } from '../../toques';

export const n1 = (x: number) => x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmt = (x: number) => x.toLocaleString('pt-BR');
export const nomeTam = (k: number) => ({ 1: 'Dezena', 2: 'Dupla', 3: 'Trio', 4: 'Quadra', 5: 'Quina', 6: 'Sena' } as Record<number, string>)[k] ?? `${k} dezenas`;
export const Bola = ({ d, tipo = '' }: { d: number; tipo?: string }) => <i className={`pn-bola ${tipo}`}>{p2(d)}</i>;
/** bolinha que aceita os quatro toques */
export const BolaToque = ({ d, tipo = '' }: { d: number; tipo?: string }) => <Dezena d={d} className={`pn-bola ${tipo}`} />;
export const Bolas = ({ ds, tipo }: { ds: readonly number[]; tipo?: string }) => <span className="pn-bolas">{ds.map((d) => <Bola key={d} d={d} tipo={tipo} />)}</span>;
export const Recorde = () => <span className="pn-recorde">RECORDE</span>;

/** Até qual concurso vão os dados e qual é o próximo sorteio. */
export const AteOnde = ({ concurso, proximo }: { concurso: number; proximo: number }) => <span className="pn-ate">até o concurso <b>{concurso}</b> · próximo sorteio: <b>{proximo}</b></span>;

/** Texto de uma linha só que diminui a letra até caber (o prêmio de R$ 1 bilhão, letra aumentada do celular). */
export function Cabe({ children, className = '' }: { children: ReactNode; className?: string }) {
  const fora = useRef<HTMLDivElement>(null), dentro = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const ajustar = () => {
      const f = fora.current, d = dentro.current;
      if (!f || !d) return;
      d.style.fontSize = '';
      const cabe = f.clientWidth, tem = d.scrollWidth;
      if (tem > cabe && cabe > 0) d.style.fontSize = `${(cabe / tem) * 0.98}em`;
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    if (fora.current) ro.observe(fora.current);
    document.fonts?.ready.then(ajustar);
    return () => ro.disconnect();
  }, [children]);
  return <div ref={fora} className={`pn-cabe ${className}`}><span ref={dentro}>{children}</span></div>;
}

export function useTamanho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [t, setT] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setT((o) => (o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight }));
    medir();
    const ro = new ResizeObserver(medir); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, t] as const;
}

export function Abas<T extends string | number>({ itens, atual, mudar, rotulo, className = '' }: { itens: readonly (readonly [T, string])[]; atual: T; mudar: (t: T) => void; rotulo: string; className?: string }) {
  return <div className={`pn-abas ${className}`} role="group" aria-label={rotulo}>{itens.map(([id, nome]) => <button key={id} aria-pressed={atual === id} onClick={() => mudar(id)}>{nome}</button>)}</div>;
}
