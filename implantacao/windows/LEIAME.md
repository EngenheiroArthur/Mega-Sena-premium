# Servidor da Mega no Windows (sem custo)

Mesmo esquema do app da Lotofácil: o servidor roda num computador no Brasil (a API da CAIXA só responde daqui) e o Cloudflare Quick Tunnel cria um link público grátis, sem conta. Fica em `C:\MegaSenaPremium`, porta 8788, separado do app da Lotofácil (`C:\NovaTanabiPremium`, porta 8787).

1. Monte o pacote (pasta com `servidor\` = server sem node_modules, `app\` = app/dist feito com `npm run build`, e estes .ps1) e rode `powershell -ExecutionPolicy Bypass -File instalar.ps1`.
2. Crie `C:\MegaSenaPremium\dados\convites.json`: `[{"codigo":"MEGA-XXXX","nome":"Fulano","premium":true}]`.
3. Rode `C:\MegaSenaPremium\iniciar.ps1`. O link aparece na tela e em `link.txt`.

- Reinicia sozinho quando o usuário entra no Windows; o link muda a cada reinício.
- Resultados e prêmios: terça, quinta e sábado às 21h30, 22h30 e 23h30, e todo dia às 9h (só aceita o concurso quando a CAIXA e a segunda fonte batem).
- Registros em `C:\MegaSenaPremium\logs`.

## Convivência com o app da Lotofácil

Os dois rodam no mesmo computador sem se tocar: pastas, portas, tarefas agendadas e links separados. Cada script só para os processos cuja linha de comando tem a própria pasta (`MegaSenaPremium` ou `NovaTanabiPremium`). A tarefa "MegaSenaPremium - Vigiar servidor" confere a cada 10 minutos se o servidor da Mega responde e, se não, liga de novo. As contas longas de matrizes rodam com prioridade baixa.
