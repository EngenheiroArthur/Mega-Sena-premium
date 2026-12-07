// Calendário de busca: usa a data do próximo sorteio que a própria CAIXA informa
// (premios.proximo, gravado a cada atualização), em vez de dias fixos da semana.
// Assim pega também sorteios em dias especiais (ex.: concurso 3095 no domingo 06/12/2026)
// e não fica procurando resultado antes de o sorteio acontecer.

/** A Mega sorteia às 20h (Brasília); o resultado costuma sair na API entre 20h30 e 22h. */
export const INICIO_BUSCA = 20 * 60 + 30;

/** data e minuto do dia no horário de Brasília */
export function agoraBrasilia(d = new Date()): { data: string; minuto: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  return { data: `${p.day}/${p.month}/${p.year}`, minuto: Number(p.hour) * 60 + Number(p.minute) };
}

const aaaammdd = (br: string) => br.split('/').reverse().join('');

/**
 * Deve buscar resultado agora?
 * - já temos o concurso anunciado como próximo → não;
 * - dia do sorteio → sim, a partir das 20h30;
 * - sorteio já passou e o resultado ainda não entrou (fonte atrasada ou sorteio que passou da meia-noite,
 *   como a Mega da Virada de 2025) → sim, a qualquer hora;
 * - antes do dia do sorteio → não.
 */
export function deveBuscar(ultimoGravado: number, proximo: { concurso: number; data: string } | null | undefined, agora = agoraBrasilia()): boolean {
  if (!proximo?.data || !/^\d{2}\/\d{2}\/\d{4}$/.test(proximo.data)) return false;
  if (ultimoGravado >= proximo.concurso) return false;
  const hoje = aaaammdd(agora.data), dia = aaaammdd(proximo.data);
  if (hoje < dia) return false;
  // 31/12 = Mega da Virada (concurso especial, fora do app): não procura; no dia seguinte a CAIXA já informa o próximo regular
  if (hoje === dia) return !proximo.data.startsWith('31/12') && agora.minuto >= INICIO_BUSCA;
  return true;
}
