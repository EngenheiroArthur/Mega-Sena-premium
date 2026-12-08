// Estado da atualização de resultados, para o aviso que só a administração vê no app.
// A rotina (jobs/update.ts) grava em dados/estado-atualizacao.json a cada rodada.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { agoraBrasilia } from './agenda.ts';

export interface Espera { concurso: number; motivo: string; /** desde quando (data e hora de Brasília, dd/mm/aaaa hh:mm) */ desde: string; /** acende a faixa vermelha (passou do horário ou deu problema de verdade) */ alerta?: boolean }

/** Horário-limite no dia do sorteio: a Mega sorteia às 20h e o resultado costuma estar nas fontes até 21h30. */
export const LIMITE_ALERTA = 22 * 60 + 30;
export interface EstadoAtualizacao { ultimaRodada: string; ultimoGravado: number; ultimoOficial: number | null; pendentes: Espera[] }

const agoraTexto = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');

export async function lerEstado(arq: string): Promise<EstadoAtualizacao | null> {
  try { return JSON.parse(await readFile(arq, 'utf8')); } catch { return null; }
}

/** grava o resultado de uma rodada; um concurso que continua esperando mantém o "desde" da primeira vez */
export async function gravarEstado(arq: string, ultimoGravado: number, ultimoOficial: number | null, pendentes: Array<{ concurso: number; motivo: string }>) {
  const antes = await lerEstado(arq);
  const estado: EstadoAtualizacao = {
    ultimaRodada: agoraTexto(), ultimoGravado, ultimoOficial,
    pendentes: pendentes.map((p) => ({ ...p, desde: antes?.pendentes.find((x) => x.concurso === p.concurso)?.desde ?? agoraTexto() })),
  };
  await writeFile(arq + '.tmp', JSON.stringify(estado, null, 2)); await rename(arq + '.tmp', arq);
}

const aaaammdd = (br: string) => br.split('/').reverse().join('');

/**
 * Aviso para os clientes no Painel: só quando o resultado está atrasado (passou do horário-limite
 * do sorteio anunciado pela CAIXA e ainda não entrou). Não diz o motivo, só que o app aguarda o oficial.
 */
export function aguardandoOficial(ultimoGravado: number, proximo: { concurso: number; data: string } | null | undefined, agora = agoraBrasilia()): { concurso: number; data: string } | null {
  if (!proximo?.data || ultimoGravado >= proximo.concurso) return null;
  const hoje = aaaammdd(agora.data), dia = aaaammdd(proximo.data);
  return hoje > dia || (hoje === dia && agora.minuto >= LIMITE_ALERTA) ? { concurso: proximo.concurso, data: proximo.data } : null;
}

/**
 * Lista do que está esperando: os pendentes da última rodada e, se o sorteio anunciado pela
 * CAIXA já passou (a partir das 22h do dia) e o resultado não entrou, esse concurso também.
 */
export function esperando(estado: EstadoAtualizacao | null, ultimoGravado: number, proximo: { concurso: number; data: string } | null | undefined, agora = agoraBrasilia()): Espera[] {
  const hoje = aaaammdd(agora.data);
  // passou do horário-limite do sorteio anunciado (no dia, depois das 22h30; ou já é outro dia)
  const passou = !!proximo?.data && (hoje > aaaammdd(proximo.data) || (hoje === aaaammdd(proximo.data) && agora.minuto >= LIMITE_ALERTA));
  const lista: Espera[] = (estado?.pendentes ?? []).filter((p) => p.concurso > ultimoGravado).map((p) => ({
    ...p,
    // divergência entre fontes é problema na hora; concurso mais antigo que o anunciado já está atrasado;
    // o do dia só acende depois do horário-limite (fonte de conferência atrasada alguns minutos é normal)
    alerta: /divergência/.test(p.motivo) || !proximo || p.concurso < proximo.concurso || passou,
  }));
  if (proximo?.data && ultimoGravado < proximo.concurso && passou && !lista.some((p) => p.concurso === proximo.concurso))
    lista.push({ concurso: proximo.concurso, motivo: `a CAIXA ainda não publicou o resultado (sorteio de ${proximo.data})`, desde: `${proximo.data} 22:30`, alerta: true });
  return lista;
}
