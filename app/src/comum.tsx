export const p2 = (n: number) => String(n).padStart(2, '0');
export function Mini({ nums, on = [], fx = [] }: { nums: number[]; on?: number[]; fx?: number[] }) {
  return <span className="mini">{nums.map((n) => <i key={n} className={fx.includes(n) ? 'fx' : on.includes(n) ? 'on' : ''}>{p2(n)}</i>)}</span>;
}
export const Aviso = () => <p className="aviso">Os estudos e filtros reduzem a quantidade de jogos; não mudam a chance de cada jogo, que é de 1 em 50.063.860 para a sena (6 acertos). App independente, não oficial da CAIXA. Jogue com responsabilidade, só maiores de 18 anos.</p>;
/** Mega-Sena: 60 dezenas no volante (6 linhas de 10), 6 por jogo */
export const N = 60, K = 6;
export const TODAS = Array.from({ length: N }, (_, i) => i + 1);
export const faixaPremio = (a: number) => (a === 6 ? 'Sena' : a === 5 ? 'Quina' : a === 4 ? 'Quadra' : `${a} ${a === 1 ? 'acerto' : 'acertos'}`);
