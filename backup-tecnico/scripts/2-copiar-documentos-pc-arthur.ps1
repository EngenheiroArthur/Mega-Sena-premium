# Roda no PC Arthur: copia Documents\MegaSena Premium para a pasta do backup na Area de Trabalho (OneDrive).
# So copia; nao altera a origem.
$desk = [Environment]::GetFolderPath('Desktop')
$dest = Join-Path $desk 'Mega-Sena- LotoVision\08 - PC Arthur - Documents MegaSena Premium'
if (Test-Path (Join-Path $env:USERPROFILE 'Documents\MegaSena Premium')) { robocopy (Join-Path $env:USERPROFILE 'Documents\MegaSena Premium') $dest /E /XD node_modules .git /XJ /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null }
"robocopy $LASTEXITCODE"
# Planilhas e fontes (06): planilhas da Mega no OneDrive, filtros Cologa da Mega e a pasta EXTENSAO MEGASENA
$d6 = Join-Path $desk 'Mega-Sena- LotoVision\06 - Planilhas e fontes'
New-Item -ItemType Directory -Force $d6 | Out-Null
Get-ChildItem $env:OneDrive, (Join-Path $env:OneDrive 'A-Planilhas Acervo') -File | Where-Object { $_.Name -match '(?i)mega' -and $_.Extension -match 'xls' } | Copy-Item -Destination $d6 -Force
$lot = Get-ChildItem $desk -Directory | Where-Object Name -like '02 - LOT*NOVA TANABI' | Select-Object -First 1
if ($lot) {
  $j = Join-Path $lot.FullName 'Jogos\mega 2025.clg'; if (Test-Path $j) { $dd = Join-Path $d6 'Cologa - Jogos'; New-Item -ItemType Directory -Force $dd | Out-Null; Copy-Item $j $dd -Force }
  Get-ChildItem (Join-Path $lot.FullName 'Historico de boloes') -Recurse -File -Filter 'mega 31-11.clg' -EA SilentlyContinue | ForEach-Object { $dd = Join-Path $d6 'Cologa - Mega Virada'; New-Item -ItemType Directory -Force $dd | Out-Null; Copy-Item $_.FullName $dd -Force }
}
$ext = Get-ChildItem $desk -Directory | Where-Object Name -like 'EXTENS*O MEGASENA' | Select-Object -First 1
if ($ext) { robocopy $ext.FullName (Join-Path $d6 $ext.Name) /E /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null }
Get-ChildItem $d6 -Recurse -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String
