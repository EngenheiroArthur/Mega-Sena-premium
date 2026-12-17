# RESTAURAR RAPIDO o MegaSena Premium a partir desta pasta de backup (PC novo ou PC House zerado).
# Rodar:  powershell -ExecutionPolicy Bypass -File ".\RESTAURAR-RAPIDO.ps1"
# Seguranca: se C:\MegaSenaPremium ja existir, o script PARA e nao mexe em nada.
$ErrorActionPreference = 'Stop'
$aqui  = Split-Path -Parent $MyInvocation.MyCommand.Path
$bk    = Split-Path -Parent $aqui
$R     = 'C:\MegaSenaPremium'
if (Test-Path $R) { Write-Output "Ja existe $R. Nada foi alterado. Se quiser restaurar mesmo assim, renomeie a pasta atual antes (ex.: MegaSenaPremium.antes-AAAAMMDD)."; exit 1 }
# 1) programas: usa os instalados; se faltarem, usa as copias desta pasta
$prog = Join-Path $aqui 'programas'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$prog;$env:Path"; Write-Output 'Node nao instalado: usando node.exe do backup (instale o Node 24 LTS de nodejs.org depois).' }
if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue) -and -not (Test-Path "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe")) { $env:Path = "$prog;$env:Path"; Write-Output 'cloudflared nao instalado: usando o do backup.' }
# 2) copiar app, servidor, scripts e dados
robocopy (Join-Path $bk '02 - Servidor PC House\MegaSenaPremium') $R /E /R:1 /W:1 /NP /NFL /NDL /NJH | Out-Null
robocopy (Join-Path $bk '03 - Dados (banco do app)') "$R\dados" /E /XF 'LEIA - COMO USAR ESTA PASTA DE DADOS.txt' /R:1 /W:1 /NP /NFL /NDL /NJH | Out-Null
if (Test-Path "$R\link.txt") { Rename-Item "$R\link.txt" 'link.txt.do-backup' }
Write-Output "Arquivos copiados para $R"
# 3) ligar servidor + link (mesmo script que a tarefa agendada usa)
Start-Process powershell.exe -ArgumentList '-NoProfile','-WindowStyle','Hidden','-ExecutionPolicy','Bypass','-File',"$R\iniciar.ps1" -WindowStyle Hidden
Write-Output 'Ligando o servidor e o link (ate 2 minutos)...'
for ($i=0; $i -lt 24; $i++) { Start-Sleep 5; if (Test-Path "$R\link.txt") { break } }
try { $s = Invoke-RestMethod 'http://127.0.0.1:8788/v1/saude' -TimeoutSec 10; Write-Output "Saude: ok=$($s.ok) ultimoConcurso=$($s.ultimoConcurso)" } catch { Write-Output 'Servidor ainda nao respondeu em http://127.0.0.1:8788/v1/saude - veja C:\MegaSenaPremium\logs' }
if (Test-Path "$R\link.txt") { Write-Output ("LINK NOVO DOS CLIENTES: " + (Get-Content "$R\link.txt" -Raw).Trim()) } else { Write-Output 'Link ainda nao saiu: veja C:\MegaSenaPremium\logs\tunel.log' }
Write-Output 'Proximos passos: (1) buscar concursos novos: powershell -ExecutionPolicy Bypass -File C:\MegaSenaPremium\atualizar.ps1'
Write-Output '                 (2) reinstalar as tarefas (admin): "04 - Tarefas agendadas\reinstalar-tarefas.ps1" - elas precisam do Node e do cloudflared INSTALADOS no PC.'
Write-Output '                 (3) avisar os clientes do link novo.'
