# Extensão "MegaSena Premium – Enviar ao carrinho"

Leva os jogos montados no app MegaSena Premium para o carrinho do site **Loterias Online da CAIXA** (Mega-Sena).
Funciona no **Chrome** e no **Edge** do computador. Não funciona no celular.

## Como funciona

1. No app (computador), depois de gerar os jogos, o jogador clica em **Enviar ao carrinho da CAIXA**.
2. O site `loteriasonline.caixa.gov.br` abre na página da Mega-Sena com os jogos no endereço.
   A extensão tira os jogos do endereço logo no início e guarda só neste navegador.
3. Aparece um quadro verde no canto da página. Se o jogador não estiver logado, ele clica em **Acessar minha conta**.
   Depois do login (e do aviso "Você tem mais de 18 anos?"), a extensão abre sozinha a página da Mega-Sena.
4. O jogador clica em **Colocar no carrinho**. Para cada jogo a extensão:
   limpa o volante, ajusta "Quantidade de números da aposta" (+/−), clica nas dezenas e clica em **Colocar no Carrinho**.
   Ela só passa para o próximo depois que o número do carrinho aumenta.
5. Se o site mostrar um aviso (aposta igual já no carrinho, limite de valor do dia, limite de apostas do carrinho),
   a extensão para e explica. O jogador responde no site e clica em **Continuar** ou **Pular este jogo**.
6. O jogador confere o carrinho e paga direto à CAIXA. O app não vende nem registra apostas.

Botões e dezenas usados (conferidos no site em 07/12/2026): dezenas `a#n01` … `a#n60`, `#limparvolante`,
`#aumentarnumero`, `#diminuirnumero`, `#colocarnocarrinho`, carrinho `#carrinho`, logado `#suaconta`, entrar `#btnLogin`.
Se a CAIXA mudar o site, é aqui (`conteudo.js`, objeto `SEL`) que se ajusta.

## Arquivos

| Arquivo | Para que serve |
| --- | --- |
| `manifest.json` | Ficha da extensão (Manifest V3). Só pede `storage` e só roda em loteriasonline.caixa.gov.br |
| `formato.js` | Lê e confere os jogos que vêm do app (6 a 20 dezenas de 01 a 60, sem repetir) |
| `conteudo.js` | Quadro verde e a marcação no volante |
| `popup.html/js` | Janelinha do ícone: quantos jogos estão guardados, abrir a Mega-Sena, apagar |
| `politica-de-privacidade.md` | Texto exigido pelas lojas |
| `teste/` | Teste automático com um site de imitação (`node teste/testar.mjs`, precisa do Playwright) |
| `empacotar.sh` | Gera `extensao-carrinho-mega.zip` para as lojas |

## Passo a passo para testar (sem loja)

1. Copie a pasta `extensao-carrinho-mega` para o computador (ex.: Documentos\MegaSena Premium\extensao-carrinho-mega).
2. No Chrome, digite na barra de endereço `chrome://extensions` (no Edge: `edge://extensions`) e aperte Enter.
3. Ligue a chave **Modo do desenvolvedor** (no Chrome fica no alto à direita; no Edge, na coluna da esquerda).
4. Clique em **Carregar sem compactação** e escolha a pasta `extensao-carrinho-mega`. Aparece "MegaSena Premium – Enviar ao carrinho".
5. Clique no ícone de quebra-cabeça da barra e no alfinete ao lado da extensão, para o ícone ficar sempre à vista.
6. Abra o app no computador, vá em **Faça seu jogo**, gere 2 ou 3 jogos e clique em **Enviar ao carrinho da CAIXA**.
7. No site da CAIXA, responda o aviso de idade, entre com a sua conta e veja se a página da Mega-Sena abre sozinha.
8. No quadro verde, clique em **Colocar no carrinho** e não mexa na página até terminar.
9. Abra o carrinho do site e confira se os jogos estão lá, com as dezenas certas. Para não pagar, remova os jogos do carrinho.

## Passo a passo para publicar nas lojas

Antes: aprovar o teste acima. As lojas pedem um endereço público para a política de privacidade
(pode ser uma página no site lotovision.com.br com o texto de `politica-de-privacidade.md`).

**Chrome Web Store**
1. Gere o arquivo: `sh empacotar.sh` (ou compacte em .zip os arquivos da tabela acima, sem a pasta `teste`).
2. Entre em https://chrome.google.com/webstore/devconsole com a conta Google da lotérica.
   Na primeira vez a Google cobra uma taxa única de cadastro de desenvolvedor (US$ 5); você mesmo paga.
3. Clique em **Novo item** e envie o .zip.
4. Preencha: descrição, categoria "Produtividade", idioma Português, ícone 128 (`icones/128.png`),
   pelo menos 1 imagem da tela 1280×800 e o endereço da política de privacidade.
5. Em "Práticas de privacidade" explique: permissão `storage` = guardar os jogos no navegador; site = loteriasonline.caixa.gov.br,
   para marcar o volante. Marque que não coleta dados do usuário.
6. Envie para revisão (costuma levar de alguns dias a algumas semanas). Quando aprovar, copie o endereço da extensão.

**Microsoft Edge Add-ons**
1. Entre em https://partner.microsoft.com/dashboard/microsoftedge com uma conta Microsoft (cadastro de desenvolvedor gratuito).
2. **Criar nova extensão**, envie o mesmo .zip e preencha os mesmos dados.
3. Envie para certificação. Quando aprovar, copie o endereço.

**Depois de aprovadas:** coloque os dois endereços em `app/src/telas/EnviarCaixa.tsx` (`EXTENSAO_CHROME` e `EXTENSAO_EDGE`).
O cartão do app passa a mostrar os links para instalar.
