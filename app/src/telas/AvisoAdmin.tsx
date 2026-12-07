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

/** Faixa no topo do app: aparece só para a administração e só quando há resultado esperando. */
export function AvisoAdmin() {
  const e = useEstadoAtualizacao();
  if (!e?.esperando.length) return null;
  return (
    <div className="versao-nova aviso-admin" role="status">
      {e.esperando.map((x) => (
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
        ? e.esperando.map((x) => <p key={x.concurso} className="erro">Concurso {x.concurso} esperando: {x.motivo} (desde {x.desde}).</p>)
        : <p>Tudo em dia: último concurso no app é o {e.ultimoGravado}.</p>}
      <p className="aviso" style={{ marginBottom: 0 }}>
        {e.proximo ? `Próximo sorteio: concurso ${e.proximo.concurso}, em ${e.proximo.data}. ` : ''}
        {e.ultimaRodada ? `Última busca: ${e.ultimaRodada}.` : ''}
      </p>
    </div>
  );
}
