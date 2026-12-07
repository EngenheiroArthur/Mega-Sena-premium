// Estado da atualização de resultados, para o aviso que só a administração vê no app.
// A rotina (jobs/update.ts) grava em dados/estado-atualizacao.json a cada rodada.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { agoraBrasilia } from './agenda.ts';

export interface Espera { concurso: number; motivo: string; /** desde quando (data e hora de Brasília, dd/mm/aaaa hh:mm) */ desde: string }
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
 * Lista do que está esperando: os pendentes da última rodada e, se o sorteio anunciado pela
 * CAIXA já passou (a partir das 22h do dia) e o resultado não entrou, esse concurso também.
 */
export function esperando(estado: EstadoAtualizacao | null, ultimoGravado: number, proximo: { concurso: number; data: string } | null | undefined, agora = agoraBrasilia()): Espera[] {
  const lista = (estado?.pendentes ?? []).filter((p) => p.concurso > ultimoGravado);
  if (proximo?.data && ultimoGravado < proximo.concurso && !lista.some((p) => p.concurso === proximo.concurso)) {
    const hoje = aaaammdd(agora.data), dia = aaaammdd(proximo.data);
    if (hoje > dia || (hoje === dia && agora.minuto >= 22 * 60))
      lista.push({ concurso: proximo.concurso, motivo: `a CAIXA ainda não publicou o resultado (sorteio de ${proximo.data})`, desde: `${proximo.data} 22:00` });
  }
  return lista;
}
