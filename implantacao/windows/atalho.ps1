# Cria ou atualiza o atalho "Mega-Vision" na Area de Trabalho (pasta do OneDrive).
# Abre o link atual do app no Chrome em modo aplicativo. So mexe neste atalho.
param([Parameter(Mandatory)][string]$Url)
$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
$desk = [Environment]::GetFolderPath('Desktop')
if (-not $desk -or -not (Test-Path $desk)) { $desk = Join-Path $env:USERPROFILE 'OneDrive\Área de Trabalho' }
$lnk = Join-Path $desk 'Mega-Vision.lnk'
# Pagina que leva ao link atual, na pasta da Mega no OneDrive: o atalho do PC Arthur abre esta pagina
# (atalhos .lnk da Area de Trabalho nao sincronizam pelo OneDrive; arquivos .html sim).
$od = if ($env:OneDrive) { $env:OneDrive } else { Join-Path $env:USERPROFILE 'OneDrive' }
$pasta = Join-Path $od 'Backup Nova Tanabi Premium Mega (Mega-Sena)'
$html = Join-Path $pasta 'abrir-mega.html'
$conteudo = "<!DOCTYPE html><html><head><meta charset=`"utf-8`"><title>Mega-Vision</title><meta http-equiv=`"refresh`" content=`"0;url=$Url`"><script>location.replace('$Url')</script></head><body style=`"background:#04170d;color:#fff;font-family:sans-serif`">Abrindo o Mega-Vision... <a style=`"color:#1fa463`" href=`"$Url`">$Url</a></body></html>"
try { if (-not (Test-Path $html) -or ([IO.File]::ReadAllText($html) -ne $conteudo)) { [IO.File]::WriteAllText($html, $conteudo) } } catch { }
# icone: fica na pasta da Mega no OneDrive, para valer nos dois PCs. Se sumir, volta da copia em C:\MegaSenaPremium.
# (nome de arquivo proprio: o Windows guarda o desenho pelo nome; para trocar o icone, usar outro nome)
$ico = Join-Path $pasta 'icone-mega-vision.ico'
try { if (-not (Test-Path $ico) -and (Test-Path "$raiz\icone-mega-vision.ico")) { New-Item -ItemType Directory -Force $pasta | Out-Null; Copy-Item "$raiz\icone-mega-vision.ico" $ico } } catch { }
$icoLnk = '%OneDrive%\Backup Nova Tanabi Premium Mega (Mega-Sena)\icone-mega-vision.ico,0'
$sh = New-Object -ComObject WScript.Shell
if (Test-Path $lnk) { $a = $sh.CreateShortcut($lnk); if ($a.Arguments -eq "--app=$Url" -and $a.IconLocation -like '*icone-mega-vision.ico,0') { return "atalho ja aponta para $Url" } }
$chrome = @('C:\Program Files\Google\Chrome\Application\chrome.exe','C:\Program Files (x86)\Google\Chrome\Application\chrome.exe','C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
$s = $sh.CreateShortcut($lnk)
$s.TargetPath = $chrome; $s.Arguments = "--app=$Url"; $s.Description = 'Mega-Vision - Estudos para Mega-Sena'
if (Test-Path $ico) { $s.IconLocation = $icoLnk }
$s.Save()
"atalho atualizado: $lnk -> $Url"
