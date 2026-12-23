# Roda no PC House depois que a pasta 08 (PC Arthur) sincronizou: grava a lista SHA-256 e o .zip unico.
$desk = [Environment]::GetFolderPath('Desktop')
$B = Join-Path $desk 'Mega-Sena- LotoVision'
$nomeZip = 'Mega-Sena- LotoVision - BACKUP COMPLETO ' + (Get-Date -Format 'yyyy-MM-dd-HHmm') + '.zip'
$lista = Get-ChildItem $B -Recurse -File | Where-Object { $_.Name -notlike '*BACKUP COMPLETO*.zip' -and $_.Name -ne 'LISTA SHA-256 DE TODOS OS ARQUIVOS.txt' } | ForEach-Object {
  '{0}  {1}' -f (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.FullName.Substring($B.Length+1) }
$lista | Set-Content (Join-Path $B 'LISTA SHA-256 DE TODOS OS ARQUIVOS.txt') -Encoding UTF8
$stage = Join-Path $env:TEMP ('mega-zip-' + (Get-Date -Format 'yyyyMMddHHmmss'))
robocopy $B (Join-Path $stage 'Mega-Sena- LotoVision') /E /XF '*BACKUP COMPLETO*.zip' /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
$tz = Join-Path $env:TEMP $nomeZip
if (Test-Path $tz) { Remove-Item $tz -Force }
[IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $stage 'Mega-Sena- LotoVision'), $tz, [IO.Compression.CompressionLevel]::Optimal, $true)
Copy-Item $tz (Join-Path $B $nomeZip) -Force
Remove-Item $stage -Recurse -Force; Remove-Item $tz -Force
$z = Get-Item (Join-Path $B $nomeZip)
"zip: $($z.Length) bytes, $($lista.Count) arquivos, sha256 $((Get-FileHash $z.FullName -Algorithm SHA256).Hash.ToLower())"
# confere o zip: cada arquivo da lista precisa estar la dentro com o mesmo SHA-256
$dentro = @{}; $a = [IO.Compression.ZipFile]::OpenRead($z.FullName); $sha = [Security.Cryptography.SHA256]::Create()
foreach ($e in $a.Entries) { if ($e.Name) { $st = $e.Open(); $dentro[$e.FullName.Replace('/','\').Substring('Mega-Sena- LotoVision\'.Length)] = ([BitConverter]::ToString($sha.ComputeHash($st)) -replace '-','').ToLower(); $st.Close() } }
$a.Dispose()
$ruins = @($lista | Where-Object { $dentro[$_.Substring(66)] -ne $_.Substring(0,64) })
"conferencia do zip: $($lista.Count - $ruins.Count) iguais, $($ruins.Count) com problema"
$ruins | Select-Object -First 10
'FIM zip'
