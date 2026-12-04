# Instala o servidor da Mega em C:\MegaSenaPremium (rodar uma vez).
# Baixa o código do GitHub (o Git do computador já tem acesso ao repositório), monta o app e agenda as tarefas.
# Uso: powershell -ExecutionPolicy Bypass -File instalar.ps1 [-Ramo main]
param([string]$Ramo = 'main')
$ErrorActionPreference = 'Stop'
$R = 'C:\MegaSenaPremium'
$git = 'C:\Program Files\Git\cmd\git.exe'
New-Item -ItemType Directory -Force -Path $R, "$R\logs", "$R\dados", "$R\app", "$R\servidor\src" | Out-Null
if (-not (Test-Path "$R\codigo\.git")) { & $git clone -q -b $Ramo https://github.com/EngenheiroArthur/Mega-Sena-premium "$R\codigo" }

if (-not (Test-Path "$R\config.json")) {
  # segredo com gerador criptográfico (Get-Random não serve para senhas)
  $seg = { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') }) }
  @{ segredoToken = (& $seg); segredoWebhook = (& $seg); porta = 8788; ramo = $Ramo } | ConvertTo-Json | Set-Content "$R\config.json"
}
# dados: só copia se ainda não existem (não apaga o histórico já atualizado nem os convites)
Get-ChildItem "$R\codigo\server\data" -File | ForEach-Object { if (-not (Test-Path "$R\dados\$($_.Name)")) { Copy-Item $_.FullName "$R\dados\" } }

if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue) -and -not (Test-Path "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe")) {
  winget install --id Cloudflare.cloudflared -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
}

# monta o app, copia o servidor e os scripts e liga o servidor
Copy-Item "$R\codigo\implantacao\windows\*.ps1" $R -Force
& "$R\atualizar-codigo.ps1"

$ps = "powershell.exe"
$a1 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$R\iniciar.ps1`""
Register-ScheduledTask -TaskName 'MegaSenaPremium - Servidor' -Action $a1 -Trigger (New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME) -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit 0) -Force | Out-Null

$a2 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$R\atualizar.ps1`""
# a Mega sorteia terça, quinta e sábado às 20h
$dias = 'Tuesday','Thursday','Saturday'
$gatilhos = @('21:30','22:30','23:30') | ForEach-Object { New-ScheduledTaskTrigger -Weekly -DaysOfWeek $dias -At $_ }
$gatilhos += New-ScheduledTaskTrigger -Daily -At '09:00'
Register-ScheduledTask -TaskName 'MegaSenaPremium - Atualizar resultados' -Action $a2 -Trigger $gatilhos -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable) -Force | Out-Null

$a3 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$R\backup.ps1`""
Register-ScheduledTask -TaskName 'MegaSenaPremium - Backup' -Action $a3 -Trigger (New-ScheduledTaskTrigger -Daily -At '10:00') -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable) -Force | Out-Null
$a4 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$R\vigiar.ps1`""
$t4 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Minutes 10)
Register-ScheduledTask -TaskName 'MegaSenaPremium - Vigiar servidor' -Action $a4 -Trigger $t4 -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew) -Force | Out-Null
Write-Output 'Instalado em C:\MegaSenaPremium. Crie dados\convites.json e rode iniciar.ps1.'
