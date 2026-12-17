# Roda no PC Arthur: copia Documents\MegaSena Premium para a pasta do backup na Area de Trabalho (OneDrive).
# So copia; nao altera a origem.
$desk = [Environment]::GetFolderPath('Desktop')
$dest = Join-Path $desk 'Mega-Sena- LotoVision\08 - PC Arthur - Documents MegaSena Premium'
robocopy (Join-Path $env:USERPROFILE 'Documents\MegaSena Premium') $dest /E /XD node_modules .git /XJ /R:1 /W:1 /COPY:DT /NP /NFL /NDL /NJH | Out-Null
"robocopy $LASTEXITCODE"
