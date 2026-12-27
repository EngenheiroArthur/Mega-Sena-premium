// Quatro toques: a dezena que se marca em qualquer tela, os totais no alto e o botão Limpar.
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { fixarToque, p2 } from './comum';
import { desfazerLimpar, limpar, quantas, tocar, useCartao, useEstado, usePodeDesfazer, useRecado, type Estado } from './escolha';

export const CLASSE: Record<Estado, string> = { 0: '', 1: 't-fixa', 2: 't-var', 3: 't-exc' };
const NOME: Record<Estado, string> = { 0: 'normal', 1: 'fixa', 2: 'variável', 3: 'excluída' };

/** Dezena que aceita os quatro toques. `como="i"` mantém a peça que a tela já desenhava (bolinhas e casas). */
export function Dezena({ d, className = '', como: T = 'i', livre, title, children }: { d: number; className?: string; como?: 'i' | 'button' | 'div'; livre?: boolean; title?: string; children?: ReactNode }) {
  const e = useEstado(d);
  const tecla = (ev: KeyboardEvent) => { if (T !== 'button' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tocar(d, livre); } };
  return (
    <T className={`tq ${className} ${CLASSE[e]}`} role={T === 'button' ? undefined : 'button'} tabIndex={0} title={title} aria-pressed={e !== 0} aria-label={`${p2(d)}: ${NOME[e]}`}
      onKeyDown={tecla} onClick={(ev: { currentTarget: Element }) => { fixarToque(ev.currentTarget); tocar(d, livre); }}>{children ?? p2(d)}</T>
  );
}

/** Fila de dezenas pequenas que aceitam toque (o mesmo desenho do Mini). */
export const MiniToque = ({ nums, on = false }: { nums: readonly number[]; on?: boolean }) => <span className="mini mini-toque">{nums.map((d) => <Dezena key={d} d={d} className={on ? 'on' : ''} />)}</span>;

/** "Limpar", que logo depois do uso vira "Desfazer o Limpar". */
export function BotaoLimpar({ className = 'btn alt', curto }: { className?: string; curto?: boolean }) {
  const c = useCartao(), desfazer = usePodeDesfazer();
  if (desfazer) return <button type="button" className={`${className} desfazer`} aria-label="Desfazer o Limpar" onClick={desfazerLimpar}>{curto ? '↩ Desfazer' : '↩ Desfazer o Limpar'}</button>;
  return <button type="button" className={className} disabled={!c.some(Boolean)} onClick={limpar}>Limpar</button>;
}

/** Totais da escolha: ficam sempre no alto; o toque abre o Faça seu jogo. */
export function Placar({ abrir }: { abrir: () => void }) {
  const c = useCartao();
  const itens = ([[2, 'variável', 'variáveis'], [1, 'fixa', 'fixas'], [3, 'excluída', 'excluídas']] as const).map(([e, um, varios]) => ({ e, n: quantas(c, e), um, varios }));
  return (
    <div className="placar">
      <button type="button" className="placar-abre" onClick={abrir} aria-label={`${itens.map((x) => `${x.n} ${x.n === 1 ? x.um : x.varios}`).join(', ')}. Abrir o Faça seu jogo`}>
        {itens.map((x) => <span key={x.e} className={x.n ? '' : 'zero'}><i className={`amostra ${CLASSE[x.e]}`}>{x.n}</i><small>{x.n === 1 ? x.um : x.varios}</small></span>)}
      </button>
      <BotaoLimpar className="placar-limpar" />
    </div>
  );
}

/** Como funciona, com as quatro caras da dezena. */
export const LegendaToques = () => (
  <div className="legenda-toques">
    {([[2, '1 toque', 'variável'], [1, '2 toques', 'fixa'], [3, '3 toques', 'excluída'], [0, '4 toques', 'normal']] as const).map(([e, t, nome]) => <span key={e}><i className={`amostra ${CLASSE[e]}`}>12</i><span><b>{nome}</b><small>{t}</small></span></span>)}
  </div>
);

/** Recado curto por cima da tela; some sozinho. */
export function Recado() {
  const r = useRecado();
  const [visto, setVisto] = useState(r.n);
  useEffect(() => { if (r.n === visto) return; const t = setTimeout(() => setVisto(r.n), 4500); return () => clearTimeout(t); }, [r, visto]);
  return <div className="recado" role="status" aria-live="polite">{r.n !== visto && r.texto && <span key={r.n}>{r.texto}</span>}</div>;
}
