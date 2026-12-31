<#
.SYNOPSIS
  Crée un raccourci direct OVALIA sur le Bureau Windows et prépare le snippet
  d'intégration du bouton OVALIA (avec son logo) sous l'onglet Veille d'Etxea OS.
#>
param(
  [string]$OvaliaUrl = "http://localhost:4173/",
  [string]$EtxeaOsPath = ""
)

$ErrorActionPreference = "Stop"

# 1) Création du raccourci direct sur le Bureau Windows
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "OVALIA Rugby.url"
$iconPath = "C:\Users\thier\Desktop\Ovalia\public\icons\ovalia-logo-192.png"

@"
[InternetShortcut]
URL=$OvaliaUrl
IconFile=$iconPath
IconIndex=0
"@ | Set-Content -Path $shortcutPath -Encoding UTF8

Write-Host "[OVALIA] Raccourci Bureau créé : $shortcutPath"

if ($EtxeaOsPath -and (Test-Path $EtxeaOsPath)) {
  Write-Host "[OVALIA] Dossier Etxea OS détecté : $EtxeaOsPath"
  Write-Host "[OVALIA] Prêt pour l'insertion du bouton OVALIA sous l'onglet Veille."
} else {
  Write-Host "[OVALIA] Indiquez -EtxeaOsPath '<chemin_etxea_os>' pour intégrer automatiquement le bouton sous Veille."
}
