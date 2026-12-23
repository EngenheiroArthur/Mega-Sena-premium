# Parte final do script 1 (senhas e conferencia SHA-256), separada para poder rodar sozinha.
$ErrorActionPreference = 'Continue'
$log = Join-Path $env:TEMP 'mega-backup-montar.log'
function L($m){ $t="$(Get-Date -Format 'HH:mm:ss') $m"; Add-Content $log $t; Write-Output $t }
$desk = [Environment]::GetFolderPath('Desktop')
$B = Join-Path $desk 'Mega-Sena- LotoVision'
$d1 = Join-Path $B '01 - Codigo do app'
$d2 = Join-Path $B '02 - Servidor PC House'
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
function HashArq($p){ (Get-FileHash $p -Algorithm SHA256).Hash.ToLower() }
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
$hl = HashArq 'C:\MegaSenaPremium\app\index.html'
$hc = HashArq (Join-Path $d2 'MegaSenaPremium\app\index.html')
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
L 'FIM 1b'
