import { iguais, type Fonte, type Resultado } from './types.ts';

export interface Relatorio {
  adicionados: number[];
  /** concursos especiais (Mega da Virada) pulados: não entram no histórico nem são conferidos */
  especiais?: number[];
  /** concursos que não puderam ser confirmados (fonte fora do ar ou divergência) */
  pendentes: Array<{ concurso: number; motivo: string }>;
  ultimoOficial: number | null;
}

/**
 * Busca na fonte oficial os concursos que faltam e só aceita cada um se a conferência
 * bater. Para no primeiro concurso não confirmado, para nunca deixar buracos no histórico.
 *
 * Conferência: aceita uma ou várias fontes. Basta UMA confirmar (mesmas dezenas) e
 * NENHUMA divergir; fonte fora do ar ou ainda sem o concurso é pulada. Se alguma fonte
 * trouxer dezenas diferentes, o concurso fica pendente (melhor esperar do que gravar errado).
 */
export async function atualizar(hist: Resultado[], oficial: Fonte, conferencia: Fonte | Fonte[]): Promise<Relatorio> {
  const conf = Array.isArray(conferencia) ? conferencia : [conferencia];
  const rel: Relatorio = { adicionados: [], pendentes: [], ultimoOficial: null };
  let ultimo: Resultado;
  try { ultimo = await oficial.latest(); } catch (e) {
    rel.pendentes.push({ concurso: hist.length + 1, motivo: `fonte oficial indisponível: ${(e as Error).message}` });
    return rel;
  }
  rel.ultimoOficial = ultimo.concurso;
  for (let n = (hist.at(-1)?.concurso ?? 0) + 1; n <= ultimo.concurso; n++) {
    let a: Resultado;
    try { a = n === ultimo.concurso ? ultimo : await oficial.get(n); } catch (e) {
      rel.pendentes.push({ concurso: n, motivo: `fonte oficial: ${(e as Error).message}` }); break;
    }
    // concurso especial (Mega da Virada): o app só usa concursos regulares; pula sem conferir
    if (a.especial) { (rel.especiais ??= []).push(n); continue; }
    const confirmaram: string[] = [];
    const falhas: string[] = [];
    let divergencia = '';
    for (const f of conf) {
      let b: Resultado;
      try { b = await f.get(n); } catch (e) { falhas.push(`${f.nome}: ${(e as Error).message}`); continue; }
      if (iguais(a, b)) confirmaram.push(f.nome);
      else { divergencia = `divergência: ${oficial.nome} ${a.dezenas.join(' ')} x ${f.nome} ${b.dezenas.join(' ')}`; break; }
    }
    if (divergencia) { rel.pendentes.push({ concurso: n, motivo: divergencia }); break; }
    if (!confirmaram.length) {
      rel.pendentes.push({ concurso: n, motivo: `conferência indisponível: ${falhas.join(' | ')}` }); break;
    }
    hist.push(a); rel.adicionados.push(n);
  }
  return rel;
}
