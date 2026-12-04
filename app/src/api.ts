// Ponto único entre as telas e as contas. Versão de teste: tudo roda no aparelho (motor.ts, em Workers),
// com os mesmos módulos do servidor da Mega. Quando o servidor estiver no ar, só este arquivo muda.
import type { Dados, Funcoes } from './motor';
import MotorWorker from './motor.worker.ts?worker&inline';

export interface Resultado { concurso: number; data: string; dezenas: number[] }
export interface Dezena { dezena: number; total: number; recentes: number; atraso: number; seguidas: number; saiuNoUltimo: boolean; faltaNoCiclo: boolean; faltaNoCicloAusentes: boolean }
export interface Ciclo { numero: number; concursos: number; fechouAgora: boolean; faltam: number[] }
export interface Junta { dezenas: number[]; vezes: number; total: number }
export interface Juntas { janela: number; tamanhos: { k: number; nome: string; top: Junta[]; empatadas: number }[] }
export interface Painel { concurso: number; janela: number; dezenas: Dezena[]; ciclo: Ciclo; cicloAusentes: Ciclo; cicloInverso: { inicio: number; concursos: number; faltam: number[] }; repetidas: number | null; juntas?: Juntas }
export interface Perfil { pares: number; impares: number; soma: number; primos: number; moldura: number; centro: number }
export interface Atrasada { dezenas: number[]; atraso: number; recorde: number; vezes: number }
export interface Premio { concurso: number; data: string; acumulou: boolean; faixas: { acertos: number; ganhadores: number; premio: number }[]; locais: string[]; ordem: number[]; arrecadado: number; proximo: { concurso: number; data: string; estimativa: number; acumulado?: number; especial?: number; local?: string } | null }
export interface ResultadoCompleto extends Resultado { primeiro: number; ultimo: number; premio: Premio }
export interface Geral {
  concurso: number; data: string;
  premio?: Premio | null;
  ultimo: { dezenas: number[]; perfil: Perfil; repetidas: number | null; voltaram: number[] };
  comum: { pares: number; soma: [number, number]; primos: number; moldura: number; repetidas: number };
  ciclo: { numero: number; concursos: number; fechouAgora: boolean; faltam: { dezena: number; atraso: number }[]; media: number; ultimos: number[] };
  inverso: { inicio: number; concursos: number; faltam: number[] };
  dezenasAtrasadas: Atrasada[]; duplasAtrasadas: Atrasada[]; triosAtrasados: Atrasada[];
  quentes: { dezena: number; vezes: number }[]; frias: { dezena: number; vezes: number }[]; seguidas: { dezena: number; seguidas: number }[];
}
export interface RespostaPergunta { entendi: string; janela: number; itens: { dezenas: number[]; vezes: number; atraso: number; texto: string }[]; dezenas: number[]; avisos: string[]; exemplos: string[] }
export interface ResumoUso { hoje: string; dias: { dia: string; pessoas: number; comCodigo: number; aberturas: number }[]; abas: { aba: string; vezes: number }[]; pessoas7: number; pessoas30: number }
export interface Consulta { dezenas: number[]; concursos: number; vezes: number; esperado: number; ultimos: { janela: number; vezes: number }[]; atraso: number; maiorAtraso: number; intervaloMedio: number | null; ultimoConcurso: number | null }
export interface Filtro { id: string; nome: string; cobertura: number | null; janela: number; ultimoPassou: boolean | null; liberado: boolean }
export interface CorteFiltro { id: string; nome: string; descricao: string; reprovados: number; base: number }
export type Matriz = 'sena' | 'quina' | 'quadra';
export interface RespostaJogos { garantia?: number; matrizPura: number; filtrado: boolean; cortes?: CorteFiltro[]; cortesAmostra?: boolean; total: number; jogos: number[][]; truncado: boolean; matriz: string; premium: boolean; sorteados?: boolean }
export interface PedidoJogos { fixas: number[]; fora: number[]; tolerancia: number; matriz: Matriz; desligados: string[]; quantidade?: number; usarFiltros?: boolean }

export interface Sorteio { concurso: number; data: string; dezenas: number[]; rateio?: number[] }
export interface Info { rotulo: string; valor: string; nota?: string; tom?: 'bom' | 'atencao' }
export interface Analise { concurso: number; dezenas: number; total: number; grupos: { titulo: string; itens: Info[] }[] }

/** versão de teste: Premium liberado, sem login */
export const MODO_TESTE = true;
export const definirToken = (_t: string | null) => {};
export const temLogin = () => true;

type Fn = keyof Funcoes | 'iniciar';
let dados: Promise<Dados> | null = null;
const carregarDados = () => (dados ??= fetch('dados.json').then((r) => { if (!r.ok) throw new Error('Não consegui carregar os resultados.'); return r.json(); }));

/** Um Worker (ou, sem Worker, o próprio motor na página). Dois deles: um para gerar jogos, outro para o resto. */
function canal() {
  let pronto: Promise<(fn: Fn, args: unknown[]) => Promise<unknown>> | null = null;
  const abrir = async () => {
    const d = await carregarDados();
    try {
      const w: Worker = new MotorWorker();
      let seq = 0;
      const espera = new Map<number, { ok: (v: unknown) => void; nao: (e: Error) => void }>();
      w.onmessage = (e) => { const p = espera.get(e.data.id); if (!p) return; espera.delete(e.data.id); if (e.data.ok) p.ok(e.data.r); else p.nao(new Error(e.data.erro)); };
      const chamar = (fn: Fn, args: unknown[]) => new Promise<unknown>((ok, nao) => { const id = ++seq; espera.set(id, { ok, nao }); w.postMessage({ id, fn, args }); });
      await Promise.race([chamar('iniciar', [d]), new Promise((_, nao) => { w.onerror = () => nao(new Error('worker')); })]);
      return chamar;
    } catch {
      const m = await import('./motor');
      m.iniciar(d);
      return async (fn: Fn, args: unknown[]) => { await new Promise((ok) => setTimeout(ok, 20)); return (m.funcoes[fn as keyof Funcoes] as (...a: unknown[]) => unknown)(...args); };
    }
  };
  return <T,>(fn: Fn, ...args: unknown[]) => { pronto ??= abrir(); return pronto.then((c) => c(fn, args) as Promise<T>); };
}
const leve = canal(), pesado = canal();

export const api = {
  analise: (fixas: number[], variaveis: number[]) => leve<Analise>('analise', fixas, variaveis),
  ultimo: () => leve<Resultado>('ultimo'),
  resultado: (concurso?: number) => leve<ResultadoCompleto>('resultado', concurso),
  painel: () => leve<Geral>('painel'),
  pergunta: (texto: string) => leve<RespostaPergunta>('pergunta', texto),
  uso: (_visitante: string, _aba: string) => Promise.resolve({ ok: true }),
  resumoUso: () => Promise.reject<ResumoUso>(new Error('só no servidor')),
  historico: (ultimos: number) => leve<Sorteio[]>('historico', ultimos),
  consulta: (dezenas: number[]) => leve<Consulta>('consulta', dezenas),
  estudos: (janela: number | 'todos' = 50) => leve<Painel>('estudos', janela),
  filtros: () => pesado<Filtro[]>('filtros'),
  entrar: (_codigo: string) => Promise.resolve({ token: 'teste', nome: 'Teste', premium: true }),
  conta: () => Promise.resolve({ id: 'teste', premium: true } as { id: string; premium: boolean; validoAte?: string; expirou?: boolean; admin?: boolean }),
  jogos: (p: PedidoJogos) => pesado<RespostaJogos>('jogos', p),
  conferir: (jogos: number[][], concurso?: number) => leve<{ concurso: number; resultado: number[]; acertos: number[] }>('conferir', jogos, concurso),
};
