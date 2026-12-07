# MegaSena Premium · Estudos para Mega-Sena

App de estudos e geração de jogos da Mega-Sena da Lotérica Nova Tanabi, na mesma metodologia do Nova Tanabi Premium (Lotofácil).

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `server/` | Motor de filtros (60 dezenas), leitura do .clg do COLOGA, filtros automáticos, backtest e dados. |
| `extensao-carrinho-mega/` | Extensão do Chrome/Edge que coloca no carrinho do Loterias Online da CAIXA os jogos enviados pelo app (ver LEIAME da pasta). |

## Regras do produto

- Nunca prometer ganho. Filtros reduzem jogos, não mudam a chance de cada jogo (1 em 50.063.860).
- A lógica dos filtros fica no servidor; o assinante vê só o nome codificado e a margem de cobertura.
- Sem marca "Mega-Sena"/"CAIXA" no nome ou ícone; o app não é oficial.
| `planilha/` | Gerador da planilha de estudo (Cálculo Acerto, filtros, backtest, resultados, dezenas). |

## Como rodar

```
cd server
npm install
npm test                         # 9 testes, incluindo os 4.520 jogos da Mega da Virada do COLOGA
node src/jobs/estudo.ts 500 0.95 # backtest dos últimos 500 concursos e faixas sugeridas (≈7 min)
cd .. && python3 planilha/gerar_planilha.py
```

## Fechamentos

| Tipo | Garantia (se as 6 sorteadas estiverem nas dezenas escolhidas) | Como é feito |
| --- | --- | --- |
| Sena | 6 acertos | todas as combinações (gerador filtra no caminho) |
| Quina | 5 acertos | matriz reduzida (guloso até ~26 dezenas, versão rápida acima) |
| Quadra | 4 acertos | matriz reduzida |

Com fixas, a matriz cobre só as variáveis (jogos de 6 − fixas, garantia − fixas). As matrizes dependem só da quantidade de dezenas e ficam em cache (`npm run matrizes` pré-calcula de 20 a 50 dezenas). Depois do fechamento entram os filtros (`src/engine/bolao.ts`).

Exemplo (concurso 3094, base = saíram nos últimos 10 sem a linha zero, 39 dezenas): quina 55.369 jogos → 3.288 com os filtros; quadra 2.425 → 151.

## Filtros automáticos (conferidos contra os .clg do COLOGA)

| Filtro | Regra |
| --- | --- |
| ÚLTIMO CONCURSO | dezenas do concurso anterior |
| L01, L02, L03, L04 | saíram exatamente 3, 2, 1 e 0 vezes nos últimos 10 concursos (método da folha do Antonio) |
| Faixa automática das linhas e do CICLO (opcional) | `autoUpdate(..., { linhasAuto: 0.975 })`: 1–3 dezenas 0–1, 4–7 0–2, 8–14 0–3, 15–22 0–4, 23–33 0–5 (chance de cada quantidade, hipergeométrica) |
| L00 (opcional) | linha zero: saíram 4 ou mais vezes nos últimos 10, raramente voltam |
| MÉDIA ZERO | saíram exatamente 10 vezes nos últimos 100 (a média) |
| CICLO | ainda não saíram no ciclo atual |
| TOP 60 / DOW 60 | 10 mais e 10 menos sorteadas nos últimos 60 (empate: vezes nos últimos 100, depois atraso, depois dezena). Recalculados a cada sorteio |
| ACERTO 0 a 6 | faixa da base (`data/acertos-base.json`, planilha "Calculo acerto mega") escalada para o concurso alvo |

## Versão de teste (web)

`web/` é uma página única com o mesmo motor rodando no navegador (`motor.js`, gerado de `web/motor-entry.ts` com esbuild) e os dados em `dados.json`. Serve para testar enquanto o servidor e o app definitivos não ficam prontos.

```
cd web && npx esbuild@0.24.0 motor-entry.ts --bundle --format=iife --global-name=Motor --target=es2020 --outfile=motor.js
```
