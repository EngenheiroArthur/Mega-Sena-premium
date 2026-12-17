# Monta a pasta "Mega-Sena- LotoVision" na Area de Trabalho (OneDrive) do PC House.
# So cria copias: nao apaga, nao move e nao altera nada que ja existe.
$ErrorActionPreference = 'Continue'
$log = Join-Path $env:TEMP 'mega-backup-montar.log'
function L($m){ $t="$(Get-Date -Format 'HH:mm:ss') $m"; Add-Content $log $t; Write-Output $t }
$desk = [Environment]::GetFolderPath('Desktop')
$B = Join-Path $desk 'Mega-Sena- LotoVision'
New-Item -ItemType Directory -Force -Path $B | Out-Null
L "pasta: $B"
# 1) baixar os arquivos do backup (ramo do GitHub) numa pasta temporaria
$url = (& git -C 'C:\MegaSenaPremium\codigo' remote get-url origin)
$tmp = Join-Path $env:TEMP ('mega-backup-' + (Get-Date -Format 'yyyyMMddHHmmss'))
& git clone --depth 1 --single-branch -b claude/project-thread-26rhqp $url $tmp 2>&1 | Out-Null
$src = Join-Path $tmp 'backup-tecnico'
if (-not (Test-Path $src)) { L 'ERRO: nao baixou o ramo do backup'; exit 1 }
Copy-Item (Join-Path $src 'LEIA PRIMEIRO - COMO RESTAURAR.md') $B -Force
$d1 = Join-Path $B '01 - Codigo do app'; New-Item -ItemType Directory -Force $d1 | Out-Null
Copy-Item (Join-Path $src 'codigo-app-MegaSena.zip') $d1 -Force
$d7 = Join-Path $B '07 - Arquivos do projeto'; New-Item -ItemType Directory -Force $d7 | Out-Null
Expand-Archive (Join-Path $src 'arquivos-do-projeto.zip') -DestinationPath $d7 -Force
$dS = Join-Path $B '09 - Scripts deste backup'; New-Item -ItemType Directory -Force $dS | Out-Null
Copy-Item (Join-Path $src 'scripts\*') $dS -Force
L 'arquivos do GitHub copiados'
# 2) servidor do House (sem node_modules e .git; nao segue atalhos de pasta)
$d2 = Join-Path $B '02 - Servidor PC House'
robocopy 'C:\MegaSenaPremium' (Join-Path $d2 'MegaSenaPremium') /E /XD node_modules .git dados /XJ /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null; L "robocopy MegaSenaPremium codigo $LASTEXITCODE"
robocopy 'C:\MegaSenaPremium-backups' (Join-Path $d2 'MegaSenaPremium-backups') /E /XD node_modules .git /XJ /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null; L "robocopy backups $LASTEXITCODE"
# 3) dados (banco do app)
robocopy 'C:\MegaSenaPremium\dados' (Join-Path $B '03 - Dados (banco do app)') /E /XJ /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null; L "robocopy dados $LASTEXITCODE"
# 4) tarefas agendadas
$d4 = Join-Path $B '04 - Tarefas agendadas'; New-Item -ItemType Directory -Force $d4 | Out-Null
Get-ScheduledTask | Where-Object TaskName -like 'MegaSenaPremium*' | ForEach-Object {
  $x = Export-ScheduledTask -TaskName $_.TaskName -TaskPath $_.TaskPath
  [IO.File]::WriteAllText((Join-Path $d4 ($_.TaskName + '.xml')), $x, [Text.Encoding]::Unicode)
}
@'
# Reinstala as 4 tarefas da Mega a partir dos XML desta pasta. Rodar no PowerShell COMO ADMINISTRADOR:
#   powershell -ExecutionPolicy Bypass -File .\reinstalar-tarefas.ps1
# As tarefas S4U (ligar sem login) pedem a senha do Windows do usuario que vai rodar (Arthur hoppner).
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$usuario = "$env:USERDOMAIN\$env:USERNAME"
Get-ChildItem $aqui -Filter 'MegaSenaPremium*.xml' | ForEach-Object {
  $nome = $_.BaseName
  if (Get-ScheduledTask -TaskName $nome -ErrorAction SilentlyContinue) { Write-Output "ja existe: $nome (nao mexi)"; return }
  Register-ScheduledTask -TaskName $nome -Xml (Get-Content $_.FullName -Raw) -User $usuario | Out-Null
  Write-Output "registrada: $nome"
}
Write-Output 'Depois rode C:\MegaSenaPremium\ligar-com-windows.ps1 (admin) para garantir o modo S4U (ligar sem login).'
'@ | Set-Content (Join-Path $d4 'reinstalar-tarefas.ps1') -Encoding UTF8
L 'tarefas exportadas'
# 5) atalhos
$d5 = Join-Path $B '05 - Atalhos'; New-Item -ItemType Directory -Force $d5 | Out-Null
Copy-Item (Join-Path $desk 'MegaSena Premium.lnk') $d5 -Force -EA SilentlyContinue
$odb = Join-Path $env:OneDrive 'Backup Nova Tanabi Premium Mega (Mega-Sena)'
Copy-Item (Join-Path $odb 'abrir-mega.html'), (Join-Path $odb 'icone-atalho.ico') $d5 -Force -EA SilentlyContinue
L 'atalhos copiados'
# 6) planilhas e fontes
$d6 = Join-Path $B '06 - Planilhas e fontes'; New-Item -ItemType Directory -Force $d6 | Out-Null
Get-ChildItem $env:OneDrive -File | Where-Object { $_.Name -match '(?i)mega' -and $_.Extension -match 'xls' } | Copy-Item -Destination $d6 -Force
$lot = Get-ChildItem $desk -Directory | Where-Object Name -like '02 - LOT*NOVA TANABI' | Select-Object -First 1
if ($lot) { Get-ChildItem $lot.FullName -Recurse -File -Filter 'mega*.clg' -EA SilentlyContinue | Where-Object { $_.Name -in 'mega 2025.clg','mega 31-11.clg' } | ForEach-Object { $dd = Join-Path $d6 ('Cologa - ' + $_.Directory.Name); New-Item -ItemType Directory -Force $dd | Out-Null; Copy-Item $_.FullName $dd -Force } }
$ext = Get-ChildItem $desk -Directory | Where-Object Name -like 'EXTENS*O MEGASENA' | Select-Object -First 1
if ($ext) { robocopy $ext.FullName (Join-Path $d6 $ext.Name) /E /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null }
L 'planilhas e fontes copiadas'
# 7) senhas e acessos (so neste PC/OneDrive)
$s = @()
$s += 'SENHAS E ACESSOS - MegaSena Premium (CONFIDENCIAL - nao repassar)'
$s += "Gerado em $(Get-Date -Format 'dd/MM/yyyy HH:mm') no PC $env:COMPUTERNAME"
$s += ''
$s += 'Codigo VIP clientes especiais: VIP-BBE66Q (Mega e Lotofacil; validoAte em dados\convites.json)'
$s += "Link atual dos clientes: $(Get-Content 'C:\MegaSenaPremium\link.txt' -Raw)"
$s += ''
$s += '=== C:\MegaSenaPremium\config.json ==='
$s += (Get-Content 'C:\MegaSenaPremium\config.json' -Raw)
$s += '=== C:\MegaSenaPremium\dados\convites.json (todos os codigos de convite) ==='
$s += (Get-Content 'C:\MegaSenaPremium\dados\convites.json' -Raw)
$s += ''
$s += 'GitHub: conta EngenheiroArthur (credencial salva no Gerenciador de Credenciais do Windows deste PC).'
$s += 'Desktop Commander: https://mcp.desktopcommander.app/ - devices House 6a809c96-73a6-4924-8d32-b3517da6b4d5 e Arthur 41e7b9ad-8157-4033-a38c-9663217ce396.'
$s -join "`r`n" | Set-Content (Join-Path $B 'SENHAS E ACESSOS.txt') -Encoding UTF8
L 'senhas gravadas'
# 8) conferencia SHA-256 do index.html
function H($p){ (Get-FileHash $p -Algorithm SHA256).Hash.ToLower() }
function HB($bytes){ $sha=[Security.Cryptography.SHA256]::Create(); ([BitConverter]::ToString($sha.ComputeHash($bytes)) -replace '-','').ToLower() }
$c = @('CONFERENCIA SHA-256 - ' + (Get-Date -Format 'dd/MM/yyyy HH:mm'), '')
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead((Join-Path $d1 'codigo-app-MegaSena.zip'))
$e = $z.Entries | Where-Object FullName -eq 'codigo-app-MegaSena/1-app-de-teste-publicado/index.html'
$ms = New-Object IO.MemoryStream; $st=$e.Open(); $st.CopyTo($ms); $st.Close(); $z.Dispose()
$hz = HB $ms.ToArray(); $ha = '47b20ee60ba78fd19ad79820f6141d5f64eeac2a009b3f6b79bdc1842c42c1b4'
$c += "App de teste (artifact ECBdNyhS5R6B3f8WwX35he, versao 1796596757-648a)"
$c += "  index.html publicado : $ha"
$c += "  index.html no zip    : $hz"
$c += "  resultado            : " + $(if ($hz -eq $ha) {'IDENTICO'} else {'DIFERENTE'})
$c += ''
$hl = H 'C:\MegaSenaPremium\app\index.html'
$hc = H (Join-Path $d2 'MegaSenaPremium\app\index.html')
try { $r = Invoke-WebRequest 'http://127.0.0.1:8788/' -UseBasicParsing -TimeoutSec 20; $hs = HB ([Text.Encoding]::UTF8.GetBytes($r.Content)) } catch { $hs = 'erro: ' + $_.Exception.Message }
$lk = (Get-Content 'C:\MegaSenaPremium\link.txt' -Raw).Trim()
try { $r2 = Invoke-WebRequest ($lk + '/') -UseBasicParsing -TimeoutSec 30; $hp = HB ([Text.Encoding]::UTF8.GetBytes($r2.Content)) } catch { $hp = 'erro: ' + $_.Exception.Message }
try { $sa = (Invoke-RestMethod 'http://127.0.0.1:8788/v1/saude' -TimeoutSec 20) | ConvertTo-Json -Compress } catch { $sa = 'erro' }
$c += 'App dos clientes (PC House)'
$c += "  C:\MegaSenaPremium\app\index.html      : $hl"
$c += "  copia no backup                        : $hc"
$c += "  servido em http://127.0.0.1:8788/      : $hs"
$c += "  servido no link $lk : $hp"
$c += "  saude: $sa"
$c += ''
$c -join "`r`n" | Set-Content (Join-Path $B 'CONFERENCIA SHA-256.txt') -Encoding UTF8
L 'conferencia gravada'
Remove-Item $tmp -Recurse -Force -EA SilentlyContinue
L 'FIM montar'
