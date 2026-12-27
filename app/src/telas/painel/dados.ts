// O que o Painel mostra: o resumo do servidor (prêmio, último sorteio) e o histórico completo, que fica no
// aparelho e de onde saem ciclos, relógios e cascata. Confere sozinho se já saiu resultado novo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, historicoCompleto, type Geral, type Resultado } from '../../api';
import { ciclo, cicloInverso, type Hist } from '../../../../server/src/studies/painel.ts';
import { fechamentos } from '../../../../server/src/studies/ciclos.ts';
import { barrasCiclo, barrasInverso, leituras, ritmo } from '../../../../server/src/studies/raiox.ts';

export const LARGURA_PC = 1000;
/** Abaixo de 1000 px vale o arranjo do celular; daí para cima, o do computador. */
export function useComputador() {
  const mq = `(min-width:${LARGURA_PC}px)`;
  const [pc, setPc] = useState(() => matchMedia(mq).matches);
  useEffect(() => { const m = matchMedia(mq), ao = () => setPc(m.matches); m.addEventListener('change', ao); return () => m.removeEventListener('change', ao); }, [mq]);
  return pc;
}

/** Mega da Virada: a CAIXA sorteia em 31/12 ou 01/01 e o prêmio não acumula (sem sena, vai para a quina). */
export const ehVirada = (data?: string) => !!data && /^(31\/12|01\/01)\//.test(data);

export function calcular(sorteios: Resultado[]) {
  const hist: Hist = sorteios.map((r) => r.dezenas), n = hist.length;
  const c = ciclo(hist), a = ciclo(hist, true), inv = cicloInverso(hist), r = ritmo(hist);
  const atraso = (d: number) => r[d - 1].atraso;
  const fechou = (t: 'dezenas' | 'ausentes') => { const f = fechamentos(hist, t).at(-1); return f && f[0] === n - 1 ? f[1] : []; };
  return {
    hist, sorteios, ritmo: r, leituras: leituras(hist),
    ciclo: { ...c, barras: barrasCiclo(hist), fechou: fechou('dezenas'), faltam: c.faltam.map((dezena) => ({ dezena, atraso: atraso(dezena) })) },
    inverso: { barras: barrasInverso(hist), faltam: inv.faltam.map((dezena) => ({ dezena, atraso: atraso(dezena) })) },
    ausentes: { ...a, barras: barrasCiclo(hist, true), fechou: fechou('ausentes') },
  };
}
export type Contas = ReturnType<typeof calcular>;

const REVER = 5 * 60e3;
export function useDadosPainel() {
  const [g, setG] = useState<Geral | null>(null);
  const [sorteios, setSorteios] = useState<Resultado[] | null>(null);
  const [erro, setErro] = useState('');
  const pedido = useRef(0);
  useEffect(() => {
    let vivo = true;
    const buscar = async () => {
      const meu = ++pedido.current;
      try {
        const novo = await api.painel();
        if (!vivo || meu !== pedido.current) return;
        // só redesenha se algo mudou (resultado, prêmio ou o aviso de espera)
        setG((o) => (JSON.stringify(o) === JSON.stringify(novo) ? o : novo));
        const h = await historicoCompleto(novo.concurso);
        if (!vivo || meu !== pedido.current) return;
        if (h.length !== novo.concurso) throw new Error('Não consegui carregar o histórico completo. Tentando de novo em instantes.');
        setSorteios((o) => (o && o.length === h.length ? o : h.slice()));
        setErro('');
      } catch (e) { if (vivo && meu === pedido.current) setErro((e as Error).message); }
    };
    buscar();
    const t = setInterval(() => { if (document.visibilityState === 'visible') buscar(); }, REVER);
    const vis = () => { if (document.visibilityState === 'visible') buscar(); };
    document.addEventListener('visibilitychange', vis);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const contas = useMemo(() => (sorteios ? calcular(sorteios) : null), [sorteios]);
  // as contas e o resumo têm que falar do mesmo concurso
  return { g, contas: contas && g && contas.hist.length === g.concurso ? contas : null, erro };
}
