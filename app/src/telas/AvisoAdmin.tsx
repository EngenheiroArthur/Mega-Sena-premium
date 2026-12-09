import { useEffect, useState } from 'react';
import { api, temLogin, MODO_TESTE, type EstadoAtualizacao } from '../api';

/** Busca o estado da atualização de resultados, só para quem entrou com código de administração. */
export function useEstadoAtualizacao() {
  const [e, setE] = useState<EstadoAtualizacao | null>(null);
  useEffect(() => {
    if (MODO_TESTE || !temLogin()) return;
    let vivo = true;
    const checar = () => api.conta().then((c) => (c.admin ? api.atualizacao().then((x) => { if (vivo) setE(x); }) : undefined)).catch(() => {});
    checar();
    const t = setInterval(checar, 10 * 60e3);
    return () => { vivo = false; clearInterval(t); };
  }, []);
  return e;
}

/** Faixa vermelha no topo: só para a administração e só quando o resultado passou do horário do sorteio
 *  (22h30 no dia) sem entrar, ou quando a busca deu problema (fontes com dezenas diferentes). */
export function AvisoAdmin() {
  const e = useEstadoAtualizacao();
  const alertas = e?.esperando.filter((x) => x.alerta) ?? [];
  if (!alertas.length) return null;
  return (
    <div className="versao-nova aviso-admin" role="status">
      {alertas.map((x) => (
        <div key={x.concurso}><b>Resultado esperando · concurso {x.concurso}:</b> {x.motivo} <small>(desde {x.desde})</small></div>
      ))}
      <small>Só a administração vê este aviso. O app continua tentando sozinho.</small>
    </div>
  );
}

/** Cartão na Conta (administração): situação da atualização, mesmo quando está tudo certo. */
export function CartaoAtualizacao() {
  const e = useEstadoAtualizacao();
  if (!e) return null;
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Atualização de resultados <small>(só a administração vê)</small></h3>
      {e.esperando.length
        ? e.esperando.map((x) => <p key={x.concurso} className={x.alerta ? 'erro' : undefined}>Concurso {x.concurso} esperando: {x.motivo} (desde {x.desde}).{x.alerta ? '' : ' Ainda dentro do horário normal; o app continua tentando.'}</p>)
        : <p>Tudo em dia: último concurso no app é o {e.ultimoGravado}.</p>}
      <p className="aviso" style={{ marginBottom: 0 }}>
        {e.proximo ? `Próximo sorteio: concurso ${e.proximo.concurso}, em ${e.proximo.data}. ` : ''}
        {e.ultimaRodada ? `Última busca: ${e.ultimaRodada}.` : ''}
      </p>
    </div>
  );
}
