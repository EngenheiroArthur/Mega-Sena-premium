// Quadro de resumo do "Faça seu jogo" (mesma tela do app da Lotofácil, com as regras da Mega):
// enquanto a pessoa marca as dezenas, mostra as principais estatísticas do grupo escolhido e do
// espelho (as ausentes), com destaque para os recordes e para a premiação que o grupo teria tido
// no histórico (sena, quina e quadra). Só dados públicos (resultados oficiais).
import { toMask, pc } from '../engine/bits.ts';
import { painel, PRIMOS, MOLDURA, N, K, type Hist } from './painel.ts';
import { concursoNa } from '../results/numeracao.ts';

export interface ItemResumo { rotulo: string; valor: string; nota?: string; recorde?: boolean; tom?: 'bom' | 'atencao' }
export interface PremioResumo { acertos: number; nome: string; vezes: number; ultimo: number | null }
export interface LadoResumo {
  titulo: string;
  dezenas: number[];
  /** sena, quina e quadra que o grupo teria feito (vazio quando o grupo não forma jogo) */
  premios: PremioResumo[];
  /** texto curto sobre a premiação (ou por que não há) */
  premiacao: string;
  itens: ItemResumo[];
}
export interface Resumo { concurso: number; janela: number; selecionadas: LadoResumo; ausentes: LadoResumo | null }

/** janela de "mais quente / mais fria" */
const JANELA = 50;
/** acima disso o fechamento completo faz sena em quase todo concurso: a premiação não ajuda a comparar */
const MAX_PREMIACAO = 24;
const FAIXAS = [[6, 'Sena'], [5, 'Quina'], [4, 'Quadra']] as const;
const TODAS = Array.from({ length: N }, (_, i) => i + 1);
const p2 = (n: number) => String(n).padStart(2, '0');
const lista = (ds: number[]) => ds.map(p2).join(' ');
const fmt = (n: number) => n.toLocaleString('pt-BR');
const num = (x: number, d = 1) => x.toLocaleString('pt-BR', { maximumFractionDigits: d });
const pct = (x: number) => `${(100 * x).toLocaleString('pt-BR', { maximumFractionDigits: x < 0.01 ? 2 : 1 })}%`;
const vez = (n: number) => `${fmt(n)} ${n === 1 ? 'vez' : 'vezes'}`;
const conc = (n: number) => `${fmt(n)} ${n === 1 ? 'concurso' : 'concursos'}`;
/** aviso quando o atraso atual está a 1 ou 2 concursos do recorde */
const perto = (atraso: number, recorde: number) => {
  const f = recorde - atraso;
  return atraso > 0 && f > 0 && f <= 2 && recorde >= 5 ? ` Falta${f > 1 ? 'm' : ''} ${f} para igualar o recorde.` : '';
};
const comb = (n: number, k: number) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };

/** estatística de uma dezena, dupla ou trio: vezes, atraso atual, recorde de atraso e posição em "mais vezes" */
interface Comb { ds: number[]; vezes: number; atraso: number; recorde: number; rank: number }

/** Todas as combinações de tamanho k que já saíram, varrendo os sorteios (chave = dezenas em base 61). */
function todas(hist: Hist, k: 1 | 2 | 3) {
  const H = hist.length, T = 61 ** k;
  const vezes = new Int32Array(T), ultimo = new Int32Array(T).fill(-1), maior = new Int32Array(T);
  for (let i = 0; i < H; i++) {
    const s = [...hist[i]].sort((a, b) => a - b);
    const marca = (ch: number) => { const g = i - ultimo[ch] - 1; if (g > maior[ch]) maior[ch] = g; ultimo[ch] = i; vezes[ch]++; };
    for (let a = 0; a < s.length; a++) {
      if (k === 1) { marca(s[a]); continue; }
      for (let b = a + 1; b < s.length; b++) {
        if (k === 2) { marca(s[a] * 61 + s[b]); continue; }
        for (let c = b + 1; c < s.length; c++) marca((s[a] * 61 + s[b]) * 61 + s[c]);
      }
    }
  }
  // posição em "mais vezes" entre todas as combinações possíveis (as que nunca saíram têm 0)
  const contagem = new Map<number, number>();
  for (let ch = 0; ch < T; ch++) if (vezes[ch]) contagem.set(vezes[ch], (contagem.get(vezes[ch]) ?? 0) + 1);
  const acima = new Map<number, number>();
  let soma = 0;
  for (const v of [...contagem.keys()].sort((a, b) => b - a)) { acima.set(v, soma); soma += contagem.get(v)!; }
  const chave = (ds: number[]) => ds.reduce((a, d) => a * 61 + d, 0);
  return {
    total: comb(N, k),
    get(ds: number[]): Comb {
      const ch = chave(ds), v = vezes[ch], u = ultimo[ch];
      const atraso = H - 1 - u;
      return { ds, vezes: v, atraso, recorde: Math.max(maior[ch], atraso), rank: v ? acima.get(v)! + 1 : soma + 1 };
    },
  };
}

interface Base { n: number; um: ReturnType<typeof todas>; duplas: ReturnType<typeof todas>; trios: ReturnType<typeof todas>; seguidas: number[]; recSeguidas: number[]; lo: Uint32Array; hi: Uint32Array }
let cache: { h: Hist; base: Base } | null = null;
function base(hist: Hist): Base {
  if (cache && cache.h === hist && cache.base.n === hist.length) return cache.base;
  const H = hist.length, lo = new Uint32Array(H), hi = new Uint32Array(H);
  hist.forEach((s, i) => { const m = toMask(s); lo[i] = m.lo; hi[i] = m.hi; });
  const seguidas: number[] = [], recSeguidas: number[] = [];
  for (const d of TODAS) {
    let s = 0, rec = 0;
    for (let i = 0; i < H; i++) { if (hist[i].includes(d)) { s++; if (s > rec) rec = s; } else s = 0; }
    seguidas.push(s); recSeguidas.push(rec);
  }
  const b = { n: H, um: todas(hist, 1), duplas: todas(hist, 2), trios: todas(hist, 3), seguidas, recSeguidas, lo, hi };
  cache = { h: hist, base: b };
  return b;
}

/** todas as combinações de tamanho k dentro de um grupo de dezenas */
function combs(ds: number[], k: number): number[][] {
  const out: number[][] = [], c: number[] = [];
  const rec = (ini: number) => {
    if (c.length === k) { out.push(c.slice()); return; }
    for (let i = ini; i <= ds.length - (k - c.length); i++) { c.push(ds[i]); rec(i + 1); c.pop(); }
  };
  rec(0);
  return out;
}

function lado(hist: Hist, titulo: string, fixas: number[], variaveis: number[], ehEspelho: boolean): LadoResumo {
  const H = hist.length, b = base(hist), P = painel(hist, JANELA);
  const ds = [...fixas, ...variaveis].sort((x, y) => x - y), n = ds.length, F = fixas.length;
  const mG = toMask(ds), mF = toMask(fixas), mV = toMask(variaveis);
  const itens: ItemResumo[] = [];
  const dentro = (i: number) => pc(b.lo[i] & mG.lo) + pc(b.hi[i] & mG.hi);

  // --- premiação: o melhor jogo do fechamento completo deste grupo (respeitando as fixas), concurso a concurso ---
  const premios: PremioResumo[] = [];
  let premiacao = '';
  if (n >= K && n <= MAX_PREMIACAO) {
    const melhor = (i: number) => pc(b.lo[i] & mF.lo) + pc(b.hi[i] & mF.hi) + Math.min(K - F, pc(b.lo[i] & mV.lo) + pc(b.hi[i] & mV.hi));
    const vezes = new Int32Array(K + 1), ultimo = new Int32Array(K + 1).fill(-1);
    let premiados = 0, ultPremio = -1, jejumRec = 0;
    for (let i = 0; i < H; i++) {
      const x = melhor(i);
      vezes[x]++; ultimo[x] = i;
      if (x >= 4) { jejumRec = Math.max(jejumRec, i - ultPremio - 1); ultPremio = i; premiados++; }
    }
    const jejum = H - 1 - ultPremio;
    jejumRec = Math.max(jejumRec, jejum);
    for (const [a, nome] of FAIXAS) premios.push({ acertos: a, nome, vezes: vezes[a], ultimo: ultimo[a] >= 0 ? concursoNa(ultimo[a] + 1) : null });
    premiacao = n === K
      ? `Se você tivesse jogado estas 6 dezenas em todos os ${fmt(H)} concursos:`
      : `Se você tivesse jogado ${F ? `o fechamento completo destas ${n} dezenas (${F} ${F === 1 ? 'fixa' : 'fixas'})` : `estas ${n} dezenas (todos os jogos de 6 entre elas)`} em todos os ${fmt(H)} concursos, o melhor jogo teria feito:`;
    itens.push({ rotulo: 'Concursos com prêmio (quadra ou mais)', valor: `${fmt(premiados)} de ${fmt(H)} (${pct(premiados / H)})`, tom: premiados ? 'bom' : undefined });
    if (premiados) {
      itens.push({
        rotulo: 'Concursos seguidos sem prêmio, agora', valor: jejum ? conc(jejum) : `premiou no último (${concursoNa(ultPremio + 1)})`,
        nota: `O maior jejum de prêmio deste grupo foi de ${conc(jejumRec)}.${perto(jejum, jejumRec)}`,
        recorde: jejum > 0 && jejum >= jejumRec, tom: jejum > 0 && (jejum >= jejumRec || perto(jejum, jejumRec)) ? 'atencao' : undefined,
      });
    }
    if (vezes[6]) itens.push({ rotulo: 'Já fez a sena', valor: vez(vezes[6]), nota: `Última vez: concurso ${concursoNa(ultimo[6] + 1)}.`, recorde: true, tom: 'bom' });
    else if (vezes[5]) itens.push({ rotulo: 'Maior prêmio no histórico', valor: 'quina', nota: `${vez(vezes[5])}, a última no concurso ${concursoNa(ultimo[5] + 1)}.`, tom: 'bom' });
  } else if (n > MAX_PREMIACAO) {
    premiacao = `Com ${n} dezenas o fechamento completo faria sena em quase todo concurso, então a premiação não ajuda a comparar. Veja como elas se comportam.`;
  } else if (n > 0) {
    premiacao = ehEspelho
      ? `As ${n} ausentes não formam um jogo (precisa de 6). Veja como elas se comportam.`
      : 'Escolha pelo menos 6 dezenas para ver a premiação que este grupo teria tido no histórico.';
  }

  if (!n) return { titulo, dezenas: [], premios, premiacao: ehEspelho ? 'Nenhuma dezena ausente: as 60 estão marcadas.' : 'Marque dezenas no volante para ver o resumo.', itens };

  // --- o grupo nos sorteios ---
  let soma = 0, maxD = 0, minD = K;
  for (let i = 0; i < H; i++) { const x = dentro(i); soma += x; if (x > maxD) maxD = x; if (x < minD) minD = x; }
  const media = soma / H, esperado = (K * n) / N, agora = dentro(H - 1);
  let desde = -1; // último concurso anterior com resultado tão extremo quanto o de agora
  const alto = agora >= media;
  for (let i = H - 2; i >= 0; i--) if (alto ? dentro(i) >= agora : dentro(i) <= agora) { desde = i + 1; break; }
  const extremo = n < N && (agora === maxD || agora === minD) && minD !== maxD && (agora > 0 || n >= 30);
  itens.push({
    rotulo: `Saíram no último concurso (${H})`, valor: `${agora} de ${Math.min(K, n)}`,
    nota: extremo ? `${alto ? 'Maior' : 'Menor'} quantidade de todo o histórico${desde > 0 ? ` (igual ao concurso ${desde})` : ''}.`
      : desde > 0 && H - desde > 20 ? `${alto ? 'Tantas' : 'Tão poucas'} assim não saíam desde o concurso ${desde}.` : undefined,
    recorde: extremo || (desde > 0 && H - desde > 50),
  });
  const ult10: number[] = []; for (let i = Math.max(0, H - 10); i < H; i++) ult10.push(dentro(i));
  itens.push({
    rotulo: 'Sorteadas do grupo por concurso', valor: `${num(media, 2)} em média`,
    nota: `Pelo acaso seria ${num(esperado, 2)}. Últimos 10: ${ult10.join(' · ')}.`,
    tom: media - esperado > 0.03 ? 'bom' : media - esperado < -0.03 ? 'atencao' : undefined,
  });

  // todas juntas (grupos de 2 a 6)
  if (n >= 2 && n <= K) {
    let c: Comb;
    if (n === 2) c = b.duplas.get(ds);
    else if (n === 3) c = b.trios.get(ds);
    else {
      let vezes = 0, ultimo = -1, maior = 0;
      for (let i = 0; i < H; i++) if ((b.lo[i] & mG.lo) === mG.lo && (b.hi[i] & mG.hi) === mG.hi) { maior = Math.max(maior, i - ultimo - 1); ultimo = i; vezes++; }
      c = { ds, vezes, atraso: H - 1 - ultimo, recorde: Math.max(maior, H - 1 - ultimo), rank: 0 };
    }
    if (c.vezes) itens.push({
      rotulo: `As ${n} saíram todas juntas`, valor: vez(c.vezes),
      nota: `Atraso agora: ${conc(c.atraso)} (recorde ${fmt(c.recorde)}).${perto(c.atraso, c.recorde)}`,
      recorde: c.atraso > 0 && c.atraso >= c.recorde, tom: c.atraso > 0 && c.atraso >= c.recorde ? 'atencao' : undefined,
    });
    else itens.push({ rotulo: `As ${n} saíram todas juntas`, valor: 'nunca aconteceu' });
  }

  // --- dezenas ---
  const dz = (d: number) => b.um.get([d]);
  const porAtraso = [...ds].sort((x, y) => dz(y).atraso - dz(x).atraso || x - y);
  const top = porAtraso[0], T = dz(top);
  const noRecorde = ds.filter((d) => dz(d).atraso > 0 && dz(d).atraso >= dz(d).recorde);
  itens.push({
    rotulo: 'Mais atrasada', valor: T.atraso ? `${p2(top)} · ${conc(T.atraso)}` : 'todas saíram no último',
    nota: T.atraso ? `O recorde de atraso da ${p2(top)} é ${fmt(T.recorde)}.${perto(T.atraso, T.recorde)}` : undefined,
    tom: T.atraso < T.recorde && perto(T.atraso, T.recorde) ? 'atencao' : undefined,
    recorde: T.atraso > 0 && T.atraso >= T.recorde,
  });
  if (noRecorde.length && !(noRecorde.length === 1 && noRecorde[0] === top))
    itens.push({ rotulo: 'No recorde de atraso', valor: lista(noRecorde), nota: noRecorde.map((d) => `${p2(d)}: ${dz(d).atraso}`).join(' · '), recorde: true });
  const pertoRec = ds.filter((d) => d !== top && perto(dz(d).atraso, dz(d).recorde));
  if (pertoRec.length) itens.push({ rotulo: 'Perto do recorde de atraso', valor: lista(pertoRec), nota: pertoRec.map((d) => `${p2(d)}: ${dz(d).atraso} de ${dz(d).recorde}`).join(' · '), tom: 'atencao', recorde: true });
  const rec = (d: number) => P.dezenas[d - 1].recentes;
  if (n >= 2) {
    const quentes = [...ds].sort((x, y) => rec(y) - rec(x) || x - y), frias = [...ds].sort((x, y) => rec(x) - rec(y) || x - y);
    itens.push({ rotulo: `Mais quente (últimos ${JANELA})`, valor: `${p2(quentes[0])} · saiu ${rec(quentes[0])} de ${JANELA}` });
    itens.push({ rotulo: `Mais fria (últimos ${JANELA})`, valor: `${p2(frias[0])} · saiu ${rec(frias[0])} de ${JANELA}` });
  }
  const seg = [...ds].sort((x, y) => b.seguidas[y - 1] - b.seguidas[x - 1] || x - y)[0];
  if (b.seguidas[seg - 1] >= 2) {
    const s = b.seguidas[seg - 1], r = b.recSeguidas[seg - 1];
    itens.push({ rotulo: 'Saindo seguida', valor: `${p2(seg)} · ${conc(s)}`, nota: `O recorde dela é ${fmt(r)} seguidos.`, recorde: s >= r });
  }
  if (n >= 2) {
    const mais = [...ds].sort((x, y) => dz(y).vezes - dz(x).vezes || x - y)[0], menos = [...ds].sort((x, y) => dz(x).vezes - dz(y).vezes || x - y)[0];
    itens.push({
      rotulo: 'Mais e menos sorteada na história', valor: `${p2(mais)} (${fmt(dz(mais).vezes)}) · ${p2(menos)} (${fmt(dz(menos).vezes)})`,
      recorde: dz(mais).rank === 1 || dz(menos).rank >= N,
      nota: dz(mais).rank === 1 ? `A ${p2(mais)} é a dezena que mais saiu entre as 60.` : dz(menos).rank >= N ? `A ${p2(menos)} é a dezena que menos saiu entre as 60.` : undefined,
    });
  }

  // --- duplas e trios dentro do grupo ---
  const juntas = (k: 2 | 3, nome: string) => {
    const mapa = k === 2 ? b.duplas : b.trios;
    const cs = combs(ds, k).map((c) => mapa.get(c));
    if (!cs.length) return;
    const mv = cs.reduce((a, x) => (x.vezes > a.vezes ? x : a));
    if (mv.vezes) itens.push({
      rotulo: `${nome} que mais saiu junto`, valor: `${lista(mv.ds)} · ${vez(mv.vezes)}`,
      nota: mv.rank === 1 ? `É ${k === 2 ? 'a dupla' : 'o trio'} que mais saiu em toda a história (entre ${k === 2 ? 'as' : 'os'} ${fmt(mapa.total)}).`
        : `${fmt(mv.rank)}${k === 2 ? 'ª dupla' : 'º trio'} que mais saiu, entre ${k === 2 ? 'as' : 'os'} ${fmt(mapa.total)} possíveis.`, recorde: mv.rank === 1,
    });
    // atraso só faz sentido para combinações que saem com alguma frequência: na Mega um trio sai em média
    // menos de 2 vezes em toda a história, então só entram trios que já saíram 4 vezes ou mais (como no painel)
    const saiu = cs.filter((x) => x.vezes >= (k === 3 ? 4 : 1));
    if (!saiu.length) return;
    const at = saiu.reduce((a, x) => (x.atraso > a.atraso ? x : a));
    if (at.atraso > 0) itens.push({
      rotulo: `${nome} mais atrasad${k === 2 ? 'a' : 'o'}`, valor: `${lista(at.ds)} · ${conc(at.atraso)}`,
      nota: `Recorde de atraso ${k === 2 ? 'desta dupla' : 'deste trio'}: ${fmt(at.recorde)}.${perto(at.atraso, at.recorde)}`, recorde: at.atraso >= at.recorde,
      tom: at.atraso < at.recorde && perto(at.atraso, at.recorde) ? 'atencao' : undefined,
    });
    const quebrando = saiu.filter((x) => x.atraso > 0 && x.atraso >= x.recorde && x !== at).sort((a, c) => c.atraso - a.atraso);
    if (quebrando.length) itens.push({
      rotulo: `Outr${k === 2 ? 'as duplas' : 'os trios'} no recorde de atraso`, valor: fmt(quebrando.length), recorde: true,
      nota: quebrando.slice(0, 4).map((x) => `${lista(x.ds)} (${x.atraso})`).join(' · ') + (quebrando.length > 4 ? ' …' : ''),
    });
  };
  if (n >= 2) juntas(2, 'Dupla');
  if (n >= 3) juntas(3, 'Trio');

  // --- ciclo ---
  if (!P.ciclo.fechouAgora && P.ciclo.faltam.length) {
    const no = P.ciclo.faltam.filter((d) => ds.includes(d));
    itens.push({ rotulo: `Faltam sair no ciclo ${P.ciclo.numero}`, valor: `${no.length} de ${P.ciclo.faltam.length} estão no grupo`, nota: no.length ? lista(no) : undefined, tom: no.length ? 'bom' : undefined });
  }

  // --- perfil ---
  const pares = ds.filter((d) => d % 2 === 0).length;
  itens.push({
    rotulo: 'Perfil', valor: `${pares} pares · ${n - pares} ímpares · ${ds.filter((d) => PRIMOS.has(d)).length} primos`,
    nota: `Moldura ${ds.filter((d) => MOLDURA.has(d)).length} · miolo ${ds.filter((d) => !MOLDURA.has(d)).length} · soma ${ds.reduce((s, d) => s + d, 0)}`,
  });

  // recordes primeiro, mantendo a ordem de importância
  return { titulo, dezenas: ds, premios, premiacao, itens: [...itens.filter((i) => i.recorde), ...itens.filter((i) => !i.recorde)] };
}

export function resumir(hist: Hist, fixas: number[], variaveis: number[]): Resumo {
  const esc = new Set([...fixas, ...variaveis]);
  const fora = TODAS.filter((d) => !esc.has(d));
  return {
    concurso: concursoNa(hist.length), janela: JANELA,
    selecionadas: lado(hist, 'Dezenas escolhidas', fixas, variaveis, false),
    ausentes: esc.size ? lado(hist, 'Espelho: as ausentes', [], fora, true) : null,
  };
}
