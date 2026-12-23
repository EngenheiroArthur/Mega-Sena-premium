# LEIA PRIMEIRO – COMO RESTAURAR O MEGASENA PREMIUM (LotoVision)

Backup técnico montado em 17/12/2026 e **refeito em 23/12/2026** (Brasília), já com as atualizações de 21/12 (limites de consulta e Estatística com ciclos) e, à noite, com o **ícone e o nome novos: Mega-Vision** (nome no celular, no atalho, no topo do app, no Termo de Uso, na extensão do carrinho 1.0.1, no título da página, na tela Conta, no e-mail de suporte e no arquivo de jogos; "Lotérica Nova Tanabi" é o nome da lotérica e continua). Pasta: `Área de Trabalho\Mega-Sena- LotoVision` (OneDrive, aparece no PC House e no PC Arthur).

> **ATENÇÃO: esta pasta contém senhas e dados de acesso** (arquivo `SENHAS E ACESSOS.txt`, gerado no próprio PC House, e o código VIP abaixo). Não repasse a pasta nem o .zip a terceiros.

Este guia foi escrito para que **outro Claude (ou outra pessoa) consiga restabelecer tudo sozinho**, em qualquer chat novo, de qualquer usuário. No fim há um texto pronto para colar num chat novo.

---

## 1. Objetivo do projeto e regras do Antonio

**Lema:** app MegaSena Premium sempre atualizado e no ar para os clientes.

O MegaSena Premium é a versão Mega-Sena do app da Lotofácil (Nova Tanabi Premium), com a mesma metodologia: gerar jogos de 60 dezenas com filtros (formato Cologa `.clg`), fechamentos (sena, quina, quadra) com dezenas fixas, estatísticas, resultados oficiais, conferência de apostas e envio ao carrinho da CAIXA. Marca-mãe: **LotoVision** ("by Lotérica Nova Tanabi", slogan "Inteligência para quem sonha."), só como assinatura discreta.

Regras e decisões permanentes do Antonio:
- Após qualquer mudança, conferir que o app está apto para uso e que os resultados estão em dia.
- Sempre verificar se o link dos clientes mudou; se mudou, avisar o Antonio com o link novo.
- Este projeto é **só o app MegaSena Premium, sem bolão**. Não mexer na Lotofácil / Nova Tanabi Premium, na Quina, nem em outros projetos (Premium Car, iFood Premium etc.).
- **Nunca reiniciar o PC House sem avisar.** Fazer **backup antes de trocar o app**.
- Não mexer em `OneDrive\Sistema Lotofacil`, `Backup Apostas Lotofacil` nem pastas "NÃO EXCLUIR" de outros apps. Não alterar a configuração do Desktop Commander (pode ser de outro projeto).
- Todo script de qualquer app deve agir só nos processos da própria pasta (os da Mega filtram `MegaSenaPremium`).
- Resultados: 3 fontes (CAIXA obrigatória + 1 de 2 confirmando: loteriascaixa-api e api.guidi.dev.br). **Todos os concursos entram**, Mega da Virada tratada como normal (numeração da CAIXA é sequencial). A busca segue a data do próximo sorteio informada pela CAIXA.
- Grupos dinâmicos (recalculados a cada sorteio): Média Zero = dezenas com desvio 0 nos últimos 100; TOP/DOW 60 = 10 mais/menos sorteadas nos últimos 60 (desempate: vezes nos últimos 100, atraso, dezena); Último Concurso; Ciclo; Linhas L00 (4+ vezes nos últimos 10, descarte), L01=3, L02=2, L03=1, L04=0. Grupos ARTHUR, Q, Linhas, Colunas, Quadrantes têm dezenas fixas (só faixas mudam). Acertos 0–6 escalados pela base de 2.650 concursos.
- Critério oficial dos filtros (13/12): cada filtro deixa passar ≥95% dos resultados reais em 300 e 1.000 concursos. Hoje: **55 filtros** (14 no plano grátis). Detalhes em `07 - Arquivos do projeto\megasena\conferencia-95\final\`.
- Plano Premium só para quem entra com código de convite Premium (fechamento quina/quadra e sob medida). Apostas guardadas ficam só no aparelho do cliente; limite 1 aposta guardada no grátis e 5 no Premium.
- Vocabulário: o Antonio chama de "jogo" o arquivo guardado e de "apostas" as linhas; o app usa "aposta guardada" e "jogos".

## 2. Como as partes se conectam

```
 GitHub (privado) EngenheiroArthur/Mega-Sena-premium
        │  git (credencial salva no PC House)
        ▼
 PC HOUSE  C:\MegaSenaPremium ─────────────────────────────────────────────┐
   codigo\ (clone git, build do app)  →  app\ (site publicado)              │
   servidor\src (Node, porta 8788)  ←→  dados\ (resultados, convites, filtros)
   cloudflared Quick Tunnel  →  link https://<palavras>.trycloudflare.com  → CLIENTES (celular/PC)
   Tarefas agendadas: Servidor (ao ligar), Vigiar (10 min), Atualizar (ter/qui/sáb + 9h), Backup (10h)
        │ atualizar: CAIXA + loteriascaixa-api + api.guidi.dev.br
        │ backup diário e atalho → OneDrive
        ▼
 OneDrive (mesma conta nos 2 PCs)
   Área de Trabalho\Mega-Vision.lnk  e  Backup Nova Tanabi Premium Mega (Mega-Sena)\abrir-mega.html
        ▼
 PC ARTHUR  (estudos, planilhas, filtros Cologa, extensão do carrinho CAIXA)
   Extensão Chrome/Edge "carrinho Mega" → site loteriasonline.caixa.gov.br

 Claude (claude.ai) → Desktop Commander (devices House e Arthur) + app de teste (artifact privado)
```

## 3. Onde fica cada coisa

### PC House (servidor)
| O quê | Caminho |
|---|---|
| Raiz do app | `C:\MegaSenaPremium` |
| Site publicado (build) | `C:\MegaSenaPremium\app` (versão anterior em `app.bak-AAAAMMDD-HHMM`; guardar só a mais recente) |
| Servidor que roda de fato | `C:\MegaSenaPremium\servidor\src` (cópia; **não** roda de `codigo`) |
| Clone git / build | `C:\MegaSenaPremium\codigo` (código no ar = ramo `claude/project-thread-hrskip`, Mega-Vision) |
| Banco do app (arquivos) | `C:\MegaSenaPremium\dados` (resultados.json, premios.json, convites.json, filtros.clg, acertos-base.json, codinomes.json, plano-gratis.json, uso.json, estado-atualizacao.json, matrizes\) |
| Configuração / segredos | `C:\MegaSenaPremium\config.json` (porta 8788, ramo, segredoToken, segredoWebhook) |
| Link atual dos clientes | `C:\MegaSenaPremium\link.txt` |
| Logs | `C:\MegaSenaPremium\logs` (rotina.log, atualizacao.log, servidor.log, vigia.log, iniciar.log, tunel.log, backup.log) |
| Backups de filtros/código | `C:\MegaSenaPremium\backups` (os antigos de 06 a 11/12 foram eliminados em 23/12) |
| Backup diário dos dados | `OneDrive\Backup Nova Tanabi Premium Mega (Mega-Sena)\AAAA-MM-DD` (últimas 14) |
| Atalho | `OneDrive\Área de Trabalho\Mega-Vision.lnk` e `OneDrive\Backup Nova Tanabi Premium Mega (Mega-Sena)\abrir-mega.html` |
| Vizinhos (NÃO mexer) | `C:\NovaTanabiPremium` (Lotofácil, porta 8787), `C:\QuinaPremium` (porta 8789) |

### PC Arthur (estudos)
| O quê | Caminho |
|---|---|
| Pasta de trabalho | `OneDrive\Área de Trabalho\Mega-Sena- LotoVision\08 - PC Arthur - Documents MegaSena Premium` (fontes, dados, planilha de estudo, scripts; antes ficava em Documentos do PC Arthur) |
| Filtros Cologa | `OneDrive\Área de Trabalho\02 - LOTÉRICA NOVA TANABI\Jogos\mega 2025.clg` e `...\Historico de boloes\Dezembro\Mega Virada\mega 31-11.clg` |
| Planilhas | `OneDrive\A-Planilhas Acervo\Calculo acerto mega.xlsx` (base 2.650 concursos), `Cálculo Acerto MegaSena.xlsx` (antiga), `Resultado MegaSena.xlsx` (conferência), `arthur teste mega.xlsx` |
| Extensão do carrinho | `OneDrive\Área de Trabalho\Mega-Sena- LotoVision\11 - Extensão do carrinho`: pasta `extensao-carrinho-mega` (a que o Chrome dos 2 PCs carrega: **não mover nem apagar** sem recarregar em chrome://extensions) e o zip para os clientes |

### Nuvem / Claude
- Repositório: https://github.com/EngenheiroArthur/Mega-Sena-premium (privado, dono EngenheiroArthur).
- Projeto Claude "MegaSena Premium": pasta de arquivos `megasena/` (cópia em `07 - Arquivos do projeto`).
- App de teste (artifact privado): https://claude.ai/artifact/ECBdNyhS5R6B3f8WwX35he
- Prévias antigas (privadas): marca https://claude.ai/artifact/8bWGd13ssNPGG2SsPFyZaF e https://claude.ai/artifact/HckoztymYDwThkgcSMe8DZ; carrinho https://claude.ai/artifact/TDMRXnbZSKpDTP3b1KmjQQ

## 4. PCs envolvidos

| PC | Nome Windows | Usuário Windows | deviceId Desktop Commander | Papel |
|---|---|---|---|---|
| House | HOUSE | `Arthur hoppner` | `6a809c96-73a6-4924-8d32-b3517da6b4d5` (device "House") | Servidor 24h do app (Mega, Lotofácil, Quina). Desktop Commander **não é admin**; escrita direta em C:\MegaSenaPremium é negada, usar `start_process` com `powershell.exe`. Política de execução Restricted: rodar scripts com `-ExecutionPolicy Bypass`. |
| Arthur | ARTHUR | `WindowS` | `41e7b9ad-8157-4033-a38c-9663217ce396` (device "Arthur") | Estudos, planilhas, Cologa, teste da extensão. Pasta aprovada: `~/Documents`. |
| (antigo) | ARTHUR | – | `63219cff-5034-425f-97a9-c8af7b22e856` (offline desde nov/2026) | Ignorar. |

Os dois PCs usam a **mesma conta OneDrive** (Área de Trabalho sincronizada). Atalhos `.lnk` não sincronizam bem entre PCs; por isso existe o `abrir-mega.html`.

## 5. Tarefas agendadas (PC House)

| Tarefa | Quando | Executa | Conta |
|---|---|---|---|
| `MegaSenaPremium - Servidor` | Ao ligar o Windows (+1 min), sem login | `C:\MegaSenaPremium\iniciar.ps1` (node + cloudflared, grava link.txt) | S4U |
| `MegaSenaPremium - Vigiar servidor` | A cada 10 min | `C:\MegaSenaPremium\vigiar.ps1` (religa se cair, pede link novo, atualiza atalho) | S4U |
| `MegaSenaPremium - Atualizar resultados` | ter/qui/sáb 21h30, 22h30, 23h30 + todo dia 9h | `C:\MegaSenaPremium\atualizar.ps1` → `servidor\src\jobs\update.ts` | S4U |
| `MegaSenaPremium - Backup` | Todo dia 10h | `C:\MegaSenaPremium\backup.ps1` (dados → OneDrive) | Interativa |

Além disso o próprio servidor busca resultados a cada 15 min seguindo a data do próximo sorteio da CAIXA (dia do sorteio ≥20h30; atrasado 7h–24h).

Comando de todas: `powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "<script>"`.
**Reinstalar:** os XML exportados estão em `04 - Tarefas agendadas`. Num PowerShell **como administrador** no House: `.\reinstalar-tarefas.ps1` (registra as 4 a partir dos XML) – ou rode `C:\MegaSenaPremium\instalar.ps1` e depois `ligar-com-windows.ps1` (passa para S4U, ligar sem login).
**Reiniciar o servidor sem admin:** gravar `C:\MegaSenaPremium\logs\pedido-reiniciar-servidor.txt` e `Start-ScheduledTask 'MegaSenaPremium - Vigiar servidor'` (o link muda!).
**Buscar resultado na hora:** `Start-ScheduledTask 'MegaSenaPremium - Atualizar resultados'`.

## 6. Scripts (C:\MegaSenaPremium)

| Script | O que faz |
|---|---|
| `instalar.ps1` | Instalação do zero: pastas, clone git, npm install, build, tarefas agendadas. |
| `iniciar.ps1` | Sobe o servidor Node (porta 8788) e o cloudflared; grava link.txt, tunel.log, sinais iniciar-vivo.txt. |
| `vigiar.ps1` | A cada 10 min: confere servidor/túnel, religa, atende pedido-reiniciar-servidor.txt / pedido-novo-link.txt, chama atalho.ps1. |
| `atalho.ps1` | Atualiza o atalho "Mega-Vision" e o abrir-mega.html no OneDrive com o link atual. |
| `atualizar.ps1` | Roda `update.ts`: busca concursos novos (CAIXA + conferência) e grava em dados\resultados.json. |
| `backup.ps1` | Copia dados\ para o OneDrive (últimas 14 cópias). |
| `atualizar-codigo.ps1` | Puxa código do ramo do config.json e reconstrói. **Não usar sem revisar** (ramo do config está velho e o servidor\src tem arquivos do PR 5). |
| `verificar-versao.ps1` | Confere se o app servido é o build atual. |
| `ligar-com-windows.ps1` | Passa as tarefas para S4U (ligar sem login). Precisa admin. |
| `logs\publicar-app.ps1 -Ramo <ramo>` | Publica só o app, com backup antes, sem reiniciar servidor nem túnel (o link não muda). |
| `08 - PC Arthur...\baixar_resultados.ps1` / `copiar_fontes.ps1` | Baixa histórico; copia as fontes Cologa/planilhas. |

## 7. O app

### App dos clientes (produção)
- Roda no PC House: `http://127.0.0.1:8788` local; público pelo link trycloudflare em `link.txt`.
- **Link dos clientes em 23/12/2026:** https://souls-beth-msie-question.trycloudflare.com (muda a cada reinício do servidor; sempre ler link.txt).
- Saúde: `http://127.0.0.1:8788/v1/saude` → `{"ok":true,"ultimoConcurso":N}`. Filtros: `/v1/filtros` (55, 14 grátis).
- Código no ar: ramo `claude/project-thread-hrskip` (Mega-Vision, sobre o PR 13, que contém os PRs 5–12). Os limites novos de consulta (PR 12) já estão em `servidor\src`, mas só valem depois do próximo reinício do servidor. PRs 3 e 4 já juntados em `app-igual-lotofacil`.
- Acesso por código de convite (`dados\convites.json`, relido a cada 10 min). Convite "Antonio" é admin.
- Publicar só o app: backup de `app` → `app.bak-<data>`; em `codigo`: `git fetch origin <ramo>`; `git reset --hard FETCH_HEAD`; em `codigo\app`: `npm.cmd install` e `npm.cmd run build`; copiar `dist\assets` os ícones, `manifest.webmanifest` e por último `dist\index.html` para `C:\MegaSenaPremium\app` (manter assets antigos). Filtros: trocar `dados\filtros.clg`, `acertos-base.json`, `codinomes.json` (sem BOM; relidos em 10 min, sem reiniciar).

### Ícone e nome (Mega-Vision, 23/12/2026)
- Originais aprovados em `icones-originais\mega-vision` no código (inclui icone-1024.png). Usar como estão, sem redesenhar, recolorir nem esticar.
- App: `icone-192/512.png`, `icone-iphone-180.png`, `icone-android-512.png` (maskable), com `?v=2`. Ao trocar o desenho, aumentar esse número. Não mudar o `start_url`.
- Atalho: ícone `icone-mega-vision.ico` em `C:\MegaSenaPremium` e em `OneDrive\Backup Nova Tanabi Premium Mega (Mega-Sena)`. Ao trocar, usar outro nome de arquivo.

### App de teste (artifact)
- Link: https://claude.ai/artifact/ECBdNyhS5R6B3f8WwX35he — slug `6ad68886-e9d2-4b76-8a71-8d60f9c21275`, título antigo "Nova Tanabi Premium · Mega", versão `1796596757-648a`, contract `0.0.0`, privado (owner).
- Capabilities declaradas: **nenhuma** (`{}`). Banco (db): **não tem**; os dados ficam em `dados.json` dentro do próprio app.
- Republicar do zero: no zip `01 - Codigo do app\codigo-app-MegaSena.zip`, pasta `1-app-de-teste-publicado` = os 10 arquivos exatos; publicar todos com `publish_files` (novo artifact) ou recompilar com `npm run build:teste` na pasta `app` do código.

### Conferência feita neste backup
Veja `CONFERENCIA SHA-256.txt` (index.html do zip × artifact publicado, e index.html do House × o que o servidor entrega).

## 8. Senhas e dados de acesso
- **Código VIP clientes especiais:** `VIP-BBE66Q` (vale na Mega e na Lotofácil; renovado em 10/12 até 09/01/2027 23h59 — campo `validoAte` em `dados\convites.json`).
- `SENHAS E ACESSOS.txt` (nesta pasta, gerado no House): conteúdo de `config.json` (segredoToken, segredoWebhook) e de `convites.json` (todos os códigos). Se o config.json se perder, basta gerar outro: todos entram de novo com o código.
- GitHub: conta EngenheiroArthur (credencial salva no Gerenciador de Credenciais do Windows do House). Desktop Commander: https://mcp.desktopcommander.app/ (mesma conta claude.ai do Antonio).
- Nenhuma senha de Windows, CAIXA ou banco foi guardada aqui (e não deve ser).

## 9. Uso no dia a dia
1. Clientes abrem o link (ou o atalho "Mega-Vision") e entram com o código de convite.
2. Resultados entram sozinhos após cada sorteio (ter/qui/sáb ~21h; confira `/v1/saude`). Se a CAIXA atrasar, a busca continua de hora em hora até 24h e às 9h.
3. Se o PC House reiniciar ou faltar luz: ligar o PC (não liga sozinho); a Mega sobe sem login em ~1 min, **mas o link muda** e só chega ao OneDrive/atalho depois de fazer login no House. Ler `link.txt` e avisar os clientes.
4. Para renovar convite: editar `validoAte` em `dados\convites.json` (backup `.bak-AAAAMMDDHHMM` antes).
5. Vigília da Mega da Virada 2026: conferir 31/12 23h45 e 01/01/2027 9h30.
6. Pendentes: link fixo (domínio próprio + Cloudflare Tunnel nomeado), BIOS "Restore on AC power loss", bloquear reinício automático do Windows Update (precisa admin); publicar extensão nas lojas Chrome/Edge.

## 10. Conteúdo desta pasta
| Pasta | Conteúdo |
|---|---|
| `LEIA PRIMEIRO - COMO RESTAURAR.md` | Este guia |
| `SENHAS E ACESSOS.txt` | Segredos e convites (confidencial) |
| `CONFERENCIA SHA-256.txt` | Conferência do index.html e lista SHA-256 de todos os arquivos |
| `01 - Codigo do app` | `codigo-app-MegaSena.zip`: app de teste publicado (10 arquivos), repositório git completo (bundle com todos os ramos), código-fonte da versão no ar, capabilities.json, db-export.json, COMO-COMPILAR.txt |
| `02 - Servidor PC House` | Cópia de C:\MegaSenaPremium (scripts, config, link, app, servidor\src, logs, backups, codigo sem node_modules/.git) (sem os `app.bak` antigos) |
| `03 - Dados (banco do app)` | Cópia de C:\MegaSenaPremium\dados (inclui matrizes) + `LEIA - COMO USAR ESTA PASTA DE DADOS.txt` |
| `04 - Tarefas agendadas` | XML das 4 tarefas + reinstalar-tarefas.ps1 |
| `05 - Atalhos` | Mega-Vision.lnk, abrir-mega.html, ícone |
| `06 - Planilhas e fontes` | Planilhas do OneDrive, filtros Cologa da Mega |
| `07 - Arquivos do projeto` | Pasta `megasena/` do projeto Claude (PDFs da conferência 95%, entregas, extensão, proposta LotoVision, estatística com ciclos, scripts de cálculo) |
| `08 - PC Arthur - Documents MegaSena Premium` | Pasta de estudos que ficava em Documentos do PC Arthur (agora mora aqui) |
| `10 - Programas e restauracao rapida` | node.exe (v24.23.0) e cloudflared.exe (2026.11.2), únicos programas de que o app depende; `RESTAURAR-RAPIDO.ps1` (copia para C:\MegaSenaPremium só se ela não existir, liga servidor e link e mostra o link novo); `LEIA - PROGRAMAS NECESSARIOS.txt` |
| `11 - Extensão do carrinho` | Extensão que o Chrome carrega (`extensao-carrinho-mega`) e `extensao-carrinho-mega.zip` para os clientes. No zip completo de 23/12 19h46 ela ainda está na pasta 06 |
| `Mega-Sena- LotoVision - BACKUP COMPLETO <data-hora>.zip` | Tudo acima num arquivo só; vale o mais recente. O anterior só é apagado com autorização por escrito do Antonio |

## 11. Restaurar do zero (PC novo)
**Atalho:** `10 - Programas e restauracao rapida\RESTAURAR-RAPIDO.ps1` faz os passos 1–3 e 5 sozinho (sem Git/npm; usa o app já compilado). Depois só falta reinstalar as tarefas (passo 4) e instalar Node e cloudflared de forma definitiva.

1. Instalar Node.js 22+ (LTS), Git e cloudflared (`winget install Cloudflare.cloudflared`); entrar no GitHub (EngenheiroArthur) e no OneDrive.
2. Copiar `02 - Servidor PC House\MegaSenaPremium` para `C:\MegaSenaPremium` e `03 - Dados (banco do app)` para `C:\MegaSenaPremium\dados`.
3. Em `C:\MegaSenaPremium\codigo`: `git clone <bundle ou GitHub> .` e `git checkout claude/project-thread-hrskip`; em `codigo\app`: `npm.cmd install`, `npm.cmd run build`; copiar `dist\*` para `C:\MegaSenaPremium\app`. Em `C:\MegaSenaPremium\servidor`: `npm.cmd install` se houver dependências.
4. PowerShell como administrador: `04 - Tarefas agendadas\reinstalar-tarefas.ps1` (ou `instalar.ps1` + `ligar-com-windows.ps1`).
5. `Start-ScheduledTask 'MegaSenaPremium - Servidor'`; em 1–2 min conferir `http://127.0.0.1:8788/v1/saude` e o link em `link.txt`; avisar o Antonio do link novo.
6. Conferir que o último concurso bate com o da CAIXA. Se não, `Start-ScheduledTask 'MegaSenaPremium - Atualizar resultados'`.

---

## 12. Texto pronto para colar num chat novo

```
Sou o Antonio (GitHub EngenheiroArthur). Preciso restabelecer o meu projeto MegaSena Premium (marca LotoVision).
Anexei/apontei a pasta "Mega-Sena- LotoVision" (Área de Trabalho do OneDrive) com o arquivo
"LEIA PRIMEIRO - COMO RESTAURAR.md". Leia o guia inteiro antes de qualquer ação e siga as minhas regras dele:
só o app MegaSena Premium (sem bolão), não mexer na Lotofácil/Nova Tanabi, Quina ou outros projetos,
nunca reiniciar o PC House sem me avisar, backup antes de trocar o app, e depois de qualquer mudança conferir
que o app está no ar, com resultados em dia, e me avisar se o link dos clientes mudou.
Os PCs são acessados pelo Desktop Commander (devices "House" e "Arthur"); o código está no GitHub
EngenheiroArthur/Mega-Sena-premium (e no bundle dentro de "01 - Codigo do app").
Primeiro me diga o que está funcionando e o que falta, antes de alterar qualquer coisa.
```
