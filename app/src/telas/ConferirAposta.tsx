// Conferir: confere os jogos (de uma aposta guardada ou recém-gerada) com o resultado oficial de um concurso,
// e, para quem tem pressa, com 6 dezenas digitadas (conferência não oficial, só na tela, nada é gravado).
import { useEffect, useMemo, useState } from 'react';
import { api, type Sorteio } from '../api';
import { custo, mascara, pc, reais } from '../aposta';
import { Mini, faixaPremio, p2 } from '../comum';

export interface Conferencia { jogos: number; acertos: number[]; faixas: Record<4 | 5 | 6, number>; melhor: number; melhorJogo: number[] | null }

/** conta quantas dezenas de cada jogo estão no resultado */
export function conferirJogos(jogos: number[][], resultado: number[]): Conferencia {
  const [rl, rh] = mascara(resultado);
  const faixas = { 4: 0, 5: 0, 6: 0 } as Record<4 | 5 | 6, number>;
  let melhor = -1, melhorJogo: number[] | null = null;
  const acertos = jogos.map((j) => {
    const [l, h] = mascara(j);
    const a = pc(l & rl) + pc(h & rh);
    if (a >= 4 && a <= 6) faixas[a as 4 | 5 | 6]++;
    if (a > melhor) { melhor = a; melhorJogo = j; }
    return a;
  });
  return { jogos: jogos.length, acertos, faixas, melhor: Math.max(0, melhor), melhorJogo };
}

/** "dd/mm/aaaa" -> aaaammdd, para comparar datas */
const diaNum = (d: string) => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(d); return m ? Number(m[3] + m[2] + m[1]) : 0; };
const diaIso = (iso: string) => { const d = new Date(iso); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

function Faixas({ c }: { c: Conferencia }) {
  return <div className="sim-faixas">{([6, 5, 4] as const).map((a) => <div key={a} className={c.faixas[a] ? 'destaque' : ''}><b>{c.faixas[a].toLocaleString('pt-BR')}</b><small>{faixaPremio(a)} ({a} acertos)</small></div>)}</div>;
}
function Melhor({ c, resultado }: { c: Conferencia; resultado: number[] }) {
  if (!c.melhorJogo) return null;
  return <p className="row">Melhor jogo: <Mini nums={c.melhorJogo} on={resultado} /> <b>{c.melhor} {c.melhor === 1 ? 'acerto' : 'acertos'}{c.melhor >= 4 ? ` (${faixaPremio(c.melhor)})` : ''}</b></p>;
}

export function ConferirAposta({ jogos, quando }: { jogos: number[][]; quando?: string }) {
  const [hist, setHist] = useState<Sorteio[] | null>(null);
  const [erro, setErro] = useState('');
  const [concurso, setConcurso] = useState<number | null>(null);
  useEffect(() => {
    api.historico(30).then((h) => {
      setHist(h);
      // aposta guardada: o primeiro concurso sorteado no dia em que foi guardada ou depois; senão, o último
      const desde = quando ? diaIso(quando) : 0;
      const alvo = desde ? h.find((s) => diaNum(s.data) >= desde) : undefined;
      setConcurso((alvo ?? h[h.length - 1])?.concurso ?? null);
    }).catch((e) => setErro((e as Error).message));
  }, [quando]);
  const s = hist?.find((x) => x.concurso === concurso) ?? null;
  const c = useMemo(() => (s ? conferirJogos(jogos, s.dezenas) : null), [jogos, s]);
  const ultimo = hist?.[hist.length - 1];
  // aposta guardada depois do último sorteio que já está no app: o resultado do concurso dela ainda não chegou
  const esperando = !!(quando && ultimo && diaNum(ultimo.data) < diaIso(quando));
  // rateio = [ganhadores 6, valor 6, ganhadores 5, valor 5, ganhadores 4, valor 4]
  const valor = (a: 4 | 5 | 6) => s?.rateio?.[(6 - a) * 2 + 1] ?? 0;
  const semValor = c && s ? ([6, 5, 4] as const).filter((a) => c.faixas[a] > 0 && !valor(a)) : [];
  const premios = c ? ([6, 5, 4] as const).reduce((t, a) => t + c.faixas[a] * valor(a), 0) : 0;
  const gasto = custo(jogos.length);
  const idx = hist && concurso ? hist.findIndex((x) => x.concurso === concurso) : -1;
  return (
    <div className="conferir-aposta">
      <h3>✅ Conferir com o resultado oficial</h3>
      {erro && <p className="erro">{erro}</p>}
      {!hist && !erro && <p className="aviso">Buscando os resultados…</p>}
      {esperando && <p className="alerta">O resultado do sorteio desta aposta ainda não chegou ao app. Ele entra automaticamente depois do sorteio, assim que a CAIXA divulgar. Enquanto isso, use a conferência rápida abaixo.</p>}
      {hist && s && c && <>
        <div className="row">
          <button className="btn alt peq" aria-label="Concurso anterior" disabled={idx <= 0} onClick={() => setConcurso(hist[idx - 1].concurso)}>‹</button>
          <b>Concurso {s.concurso}</b><span className="aviso">{s.data}</span>
          <button className="btn alt peq" aria-label="Próximo concurso" disabled={idx >= hist.length - 1} onClick={() => setConcurso(hist[idx + 1].concurso)}>›</button>
          <Mini nums={s.dezenas} on={s.dezenas} />
        </div>
        <p className="aviso">Seus {c.jogos.toLocaleString('pt-BR')} {c.jogos === 1 ? 'jogo conferido' : 'jogos conferidos'} com o concurso {s.concurso}:</p>
        <Faixas c={c} />
        <Melhor c={c} resultado={s.dezenas} />
        <table className="premio-faixas conferir-contas"><tbody>
          <tr><td>Prêmios</td><td><b>{reais(premios)}</b></td></tr>
          <tr><td>Gasto ({c.jogos.toLocaleString('pt-BR')} × {reais(custo(1))})</td><td>{reais(gasto)}</td></tr>
          <tr><td>Saldo</td><td><b style={{ color: premios - gasto >= 0 ? 'var(--g)' : undefined }}>{premios - gasto >= 0 ? '' : '− '}{reais(Math.abs(premios - gasto))}</b></td></tr>
        </tbody></table>
        {semValor.length > 0 && <p className="alerta">{semValor.map(faixaPremio).join(' e ')}: o valor deste concurso não está no app (ninguém tinha acertado ou a CAIXA ainda não divulgou o rateio). Confira o prêmio no site da CAIXA ou numa lotérica.</p>}
        <small className="aviso">Valores pelo rateio divulgado pela CAIXA para cada acerto. Jogos com mais de 6 dezenas contam como um jogo de 6. Confira sempre o resultado oficial na CAIXA.</small>
      </>}
      <ConferenciaRapida jogos={jogos} />
    </div>
  );
}

/** Para os ansiosos: digita as 6 dezenas e confere. Fica só na tela: nada vai para o servidor nem é guardado. */
function ConferenciaRapida({ jogos }: { jogos: number[][] }) {
  const [texto, setTexto] = useState('');
  const ds = [...new Set((texto.match(/\d+/g) ?? []).map(Number).filter((n) => n >= 1 && n <= 60))].sort((a, b) => a - b);
  const pronto = ds.length === 6;
  const c = useMemo(() => (pronto ? conferirJogos(jogos, ds) : null), [jogos, pronto, ds.join()]);
  return (
    <details className="conferencia-rapida">
      <summary>⚡ Tem pressa? Digite as 6 dezenas sorteadas</summary>
      <div className="row">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="numeric" placeholder="ex.: 05 12 23 34 45 56" aria-label="As 6 dezenas sorteadas" maxLength={40} />
        {texto && <button className="link" onClick={() => setTexto('')}>Limpar</button>}
      </div>
      {!pronto && texto.trim() && <small className="aviso">{ds.length > 6 ? `Digite só 6 dezenas (há ${ds.length}).` : `Faltam ${6 - ds.length} ${6 - ds.length === 1 ? 'dezena' : 'dezenas'}: ${ds.map(p2).join(' ')}`}</small>}
      {c && <div className="nao-oficial">
        <b>Conferência não oficial</b>
        <p className="aviso">Com as dezenas {ds.map(p2).join(' ')} que você digitou. Esta conta é feita só no seu aparelho: nada é gravado nem enviado, e não mostra valores de prêmio. Vale o resultado oficial da CAIXA.</p>
        <Faixas c={c} />
        <Melhor c={c} resultado={ds} />
      </div>}
    </details>
  );
}
