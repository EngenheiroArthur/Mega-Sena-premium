// Numeração oficial dos concursos no histórico do app.
// O app guarda só os concursos REGULARES da Mega-Sena: concursos especiais (Mega da Virada,
// indicadorConcursoEspecial = 2 na API da CAIXA) ficam de fora das estatísticas. Por isso a
// posição no histórico (1, 2, 3...) não é igual ao número do concurso: esta tabela converte.
let numeros: readonly number[] | null = null;

/** Define a numeração do histórico carregado (número do concurso de cada posição). */
export function definirNumeracao(n: readonly number[] | null) { numeros = n; }

/** Número oficial do concurso na posição `pos` do histórico (1 = primeiro). */
export function concursoNa(pos: number): number { return numeros?.[pos - 1] ?? pos; }
