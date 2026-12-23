# Publica so o app (pasta app) no PC House, sem reiniciar o servidor nem o tunel: o link dos clientes nao muda.
# Uso: powershell -ExecutionPolicy Bypass -File publicar-app.ps1 -Ramo <ramo>
param([Parameter(Mandatory)][string]$Ramo)
$ErrorActionPreference = 'Continue'
$R = 'C:\MegaSenaPremium'; $d = Get-Date -Format 'yyyyMMdd-HHmm'
Start-Transcript -Path "$R\logs\publicar-app-$d.log" | Out-Null
try {
  $antes = (Get-Content "$R\link.txt" -Raw).Trim()
  Copy-Item "$R\app" "$R\app.bak-$d" -Recurse -ErrorAction Stop
  "backup: app.bak-$d"
  Set-Location "$R\codigo"
  git fetch -q origin $Ramo; if ($LASTEXITCODE) { throw 'fetch falhou' }
  git reset -q --hard FETCH_HEAD; if ($LASTEXITCODE) { throw 'reset falhou' }
  git log --oneline -1
  Set-Location app
  npm.cmd install --no-audit --no-fund; if ($LASTEXITCODE) { throw 'install falhou' }
  npm.cmd run build; if ($LASTEXITCODE) { throw 'build falhou' }
  # index.html por ultimo: ele so passa a valer quando os arquivos novos ja estao la (os assets antigos ficam)
  Copy-Item dist\assets\* "$R\app\assets" -Force -ErrorAction Stop
  Get-ChildItem dist -Exclude assets, index.html | Copy-Item -Destination "$R\app" -Recurse -Force -ErrorAction Stop
  Copy-Item dist\index.html "$R\app\index.html" -Force -ErrorAction Stop
  $depois = (Get-Content "$R\link.txt" -Raw).Trim()
  "link antes: $antes"; "link depois: $depois"
  'PUBLICADO'
} catch { "ERRO: $($_.Exception.Message)" }
Stop-Transcript | Out-Null
