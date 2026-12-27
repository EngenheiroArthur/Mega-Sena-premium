// Ciclos no mesmo desenho no celular e no computador: título, barras dos últimos 9 e as dezenas embaixo.
import { p2, TODAS } from '../../comum';
import type { BarrasCiclo } from '../../../../server/src/studies/raiox.ts';
import type { Contas } from './dados';
import { Dezena } from '../../toques';
import { AteOnde, BolaToque, n1 } from './pecas';

/** até quantas dezenas faltando cabem em bolinhas com o atraso; acima disso, o mini volante mostra todas */
const MAX_BOLAS = 12;

function Barras({ b, fechouAgora }: { b: BarrasCiclo; fechouAgora: boolean }) {
  // aberto: 8 fechados + o de hoje; fechado no último concurso: 9 fechados, o de hoje é o último
  const itens = fechouAgora ? b.barras.map((x, i, l) => ({ ...x, hoje: i === l.length - 1 }))
    : [...b.barras.slice(-8).map((x) => ({ ...x, hoje: false })), { concurso: 0, concursos: b.hoje, hoje: true }];
  const topo = Math.max(b.media, ...itens.map((x) => x.concursos)) || 1;
  return (
    <div className="pn-barras">
      <div className="pn-barras-num">{itens.map((x) => <span key={x.concurso} className={x.hoje ? 'hoje' : ''}>{x.concursos}</span>)}</div>
      <div className="pn-barras-area">
        {itens.map((x) => <div key={x.concurso} className={x.hoje ? 'hoje' : ''}><i style={{ height: `${(x.concursos / topo) * 100}%` }} /></div>)}
        <span className="pn-media" style={{ bottom: `${(b.media / topo) * 100}%` }} />
      </div>
      <div className="pn-barras-pe">{itens.map((x) => <span key={x.concurso} className={x.hoje ? 'hoje' : ''}>{x.hoje ? 'hoje' : x.concurso}</span>)}</div>
    </div>
  );
}

const Faltam = ({ n }: { n: number }) => <b className="pn-faltam">{n === 1 ? 'Falta 1' : `Faltam ${n}`}</b>;
const BolasFaltam = ({ f }: { f: { dezena: number; atraso: number }[] }) => <div className="pn-faltam-bolas">{f.map((x) => <span key={x.dezena}><BolaToque d={x.dezena} /><small>{x.atraso} sem sair</small></span>)}</div>;

/** Muitas dezenas faltando (ciclo novo): as 60 no formato do volante, acesas as que faltam. Tamanho sempre igual. */
function MiniVolante({ faltam }: { faltam: number[] }) {
  return <div className="pn-mini-volante" role="group" aria-label={`Faltam: ${faltam.map(p2).join(', ')}`}>{TODAS.map((d) => <Dezena key={d} d={d} className={faltam.includes(d) ? 'acesa' : ''} />)}</div>;
}

function Topo({ titulo, b, concurso, proximo, solto }: { titulo: string; b: BarrasCiclo; concurso: number; proximo: number; solto?: boolean }) {
  return (
    <header>
      <h2>{titulo}</h2>
      {solto && <AteOnde concurso={concurso} proximo={proximo} />}
      <span className="pn-ciclo-leg"><i className="pn-traco" /> média {n1(b.media)} · maior {b.maior}</span>
    </header>
  );
}

export function CicloDezenas({ c, concurso, proximo, solto }: { c: Contas; concurso: number; proximo: number; solto?: boolean }) {
  const { ciclo } = c, faltam = ciclo.faltam;
  return (
    <section className={`pn-ciclo ${ciclo.fechouAgora ? 'fechou' : ''}`}>
      <Topo titulo={`Ciclo das dezenas nº ${ciclo.numero}`} b={ciclo.barras} concurso={concurso} proximo={proximo} solto={solto} />
      <Barras b={ciclo.barras} fechouAgora={ciclo.fechouAgora} />
      <div className="pn-ciclo-pe">
        {ciclo.fechouAgora ? (
          <>
            <div className="pn-fechado">CICLO {ciclo.numero} FECHADO</div>
            <div className="pn-fechou-com"><span>{ciclo.fechou.length === 1 ? 'Fechou com a dezena' : 'Fechou com as dezenas'}</span>{ciclo.fechou.map((d) => <Dezena key={d} d={d} className="fechou-roxa" />)}</div>
            <p className="pn-ciclo-nota">Saíram as 60 em {ciclo.concursos} concursos. O ciclo {ciclo.numero + 1} começa no concurso {proximo}.</p>
          </>
        ) : faltam.length <= MAX_BOLAS ? <><Faltam n={faltam.length} /><BolasFaltam f={faltam} /></>
          : <><div className="pn-faltam-lin"><Faltam n={faltam.length} /><small>acesas: ainda não saíram neste ciclo</small></div><MiniVolante faltam={faltam.map((x) => x.dezena)} /></>}
      </div>
    </section>
  );
}

export function CicloInverso({ c, concurso, proximo, solto }: { c: Contas; concurso: number; proximo: number; solto?: boolean }) {
  const { barras: b, faltam } = c.inverso;
  return (
    <section className={`pn-ciclo inverso ${b.fechouAgora ? 'fechou' : ''}`}>
      <Topo titulo="Ciclo inverso" b={b} concurso={concurso} proximo={proximo} solto={solto} />
      <Barras b={b} fechouAgora={b.fechouAgora} />
      <div className="pn-ciclo-pe pn-inverso-pe">
        {b.fechouAgora && <div className="pn-fechou-com"><span>{b.fechou.length === 1 ? 'Fechou com a dezena' : 'Fechou com as dezenas'}</span>{b.fechou.map((d) => <Dezena key={d} d={d} className="fechou-roxa" />)}</div>}
        <div className="pn-faltam-lin"><Faltam n={faltam.length} /><BolasFaltam f={faltam} /></div>
      </div>
    </section>
  );
}

/** Ciclo das ausentes numa linha: na Mega ele fecha em 2 ou 3 concursos e as barras quase não dizem nada. */
export function CicloAusentes({ c }: { c: Contas }) {
  const { ausentes: a } = c;
  return (
    <p className="pn-ausentes">
      <b>Ciclo das ausentes {a.numero}:</b>{' '}
      {a.fechouAgora ? <>fechou com {a.fechou.map((d) => <BolaToque key={d} d={d} tipo="fechou-roxa" />)}</> : <>{a.faltam.length === 1 ? 'falta' : 'faltam'} {a.faltam.map((d) => <BolaToque key={d} d={d} />)}</>}{' '}
      <span>média {n1(a.barras.media)} · maior {a.barras.maior}</span>
    </p>
  );
}
