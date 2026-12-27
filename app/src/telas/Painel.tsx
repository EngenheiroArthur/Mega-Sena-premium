// Painel: a tela que a pessoa abre todo dia. As informações são as mesmas no celular e no computador;
// só muda a arrumação (abaixo de 1000 px de largura, celular).
import { Aviso } from '../comum';
import type { Geral } from '../api';
import { Acumulou } from './painel/Acumulou';
import { Bilhete, Quadrinhos } from './painel/Bilhete';
import { CicloAusentes, CicloDezenas, CicloInverso } from './painel/Ciclos';
import { CombinacaoFaixa, CombinacaoTela } from './painel/Combinacao';
import { useComputador, useDadosPainel, type Contas } from './painel/dados';
import { AteOnde, BolaToque } from './painel/pecas';
import { Premio } from './painel/Premio';
import { Combo, Quadro, RitmoCelular } from './painel/Quadro';
import { RaioX } from './painel/RaioX';

const proximoDe = (g: Geral) => g.premio?.proximo?.concurso ?? g.concurso + 1;

export function Painel({ consulta, abrirConsulta }: { consulta: boolean; abrirConsulta: (a: boolean) => void }) {
  const { g, contas, erro } = useDadosPainel(), pc = useComputador();
  if (!g) return erro ? <p className="erro">{erro}</p> : <p className="aviso">Carregando o painel…</p>;
  const proximo = proximoDe(g);
  return (
    <>
      {pc ? <Computador g={g} c={contas} erro={erro} proximo={proximo} /> : <Celular g={g} c={contas} erro={erro} proximo={proximo} />}
      {pc && consulta && contas && <CombinacaoTela c={contas} proximo={proximo} fechar={() => abrirConsulta(false)} />}
      <Acumulou p={g.premio?.concurso === g.concurso ? g.premio : null} />
    </>
  );
}

interface Parte { g: Geral; c: Contas | null; erro: string; proximo: number }
const Esperando = ({ erro }: { erro: string }) => <p className={erro ? 'erro' : 'aviso'}>{erro || 'Carregando o histórico completo…'}</p>;

function Celular({ g, c, erro, proximo }: Parte) {
  return (
    <div className="pn pn-cel">
      <Premio g={g} />
      <section className="pn-quadro"><Bilhete g={g} />{c && <Quadrinhos g={g} c={c} />}</section>
      {!c ? <Esperando erro={erro} /> : (
        <>
          <CombinacaoFaixa c={c} />
          <CicloDezenas c={c} concurso={g.concurso} proximo={proximo} solto />
          <CicloInverso c={c} concurso={g.concurso} proximo={proximo} solto />
          <section className="pn-quadro pn-aus-cel"><CicloAusentes c={c} /></section>
          <section className="pn-quadro"><div className="pn-tit"><h2>Quentes, frias e em sequência</h2><AteOnde concurso={g.concurso} proximo={proximo} /></div><RitmoCelular c={c} /></section>
          <section className="pn-quadro">
            <div className="pn-tit"><h2>Mais atrasadas</h2><AteOnde concurso={g.concurso} proximo={proximo} /></div>
            <div className="pn-grupo"><h3>Dezenas <small>concursos sem sair</small></h3><div className="pn-grandes">{g.dezenasAtrasadas.map((a) => <span key={a.dezenas[0]} className={a.atraso >= a.recorde ? 'rec' : ''}><BolaToque d={a.dezenas[0]} /><b>{a.atraso}</b><small>{a.atraso >= a.recorde ? 'RECORDE' : `maior ${a.recorde}`}</small></span>)}</div></div>
            <div className="pn-grupo"><h3>Duplas</h3><div className="pn-dois">{g.duplasAtrasadas.slice(0, 4).map((a) => <Combo key={a.dezenas.join()} a={a} />)}</div></div>
            <div className="pn-grupo"><h3>Trios <small>os que já saíram 4 vezes ou mais</small></h3><div className="pn-dois">{g.triosAtrasados.slice(0, 4).map((a) => <Combo key={a.dezenas.join()} a={a} />)}</div></div>
          </section>
        </>
      )}
      <Aviso />
    </div>
  );
}

function Computador({ g, c, erro, proximo }: Parte) {
  return (
    <div className="pn pn-pc">
      <Premio g={g} pc />
      <section className="pn-quadro pn-area-bilhete"><Bilhete g={g} pc /></section>
      {!c ? <section className="pn-quadro pn-area-espera"><Esperando erro={erro} /></section> : (
        <>
          <RaioX g={g} c={c} />
          <div className="pn-ciclos">
            <div className="pn-ciclos-tit"><h2>Ciclos</h2><AteOnde concurso={g.concurso} proximo={proximo} /></div>
            <CicloDezenas c={c} concurso={g.concurso} proximo={proximo} />
            <CicloInverso c={c} concurso={g.concurso} proximo={proximo} />
            <CicloAusentes c={c} />
          </div>
          <Quadro c={c} proximo={proximo} />
        </>
      )}
      <Aviso />
    </div>
  );
}
