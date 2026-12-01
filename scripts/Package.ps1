[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$publish=Join-Path $root 'artifacts/publish'
if(!(Test-Path (Join-Path $publish 'wwwroot/media')) -and !(Test-Path (Join-Path $publish 'media-public.json'))){throw 'A release package requires verified media or blob allowlist; run Build.ps1 without -PreviewWithoutMedia.'}
if(!(Test-Path (Join-Path $publish 'Murus.Api.dll'))){throw 'Run Build.ps1 first.'}
$zip=Join-Path $root 'artifacts/murus-preview.zip'
if(Test-Path $zip){Remove-Item -LiteralPath $zip}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($publish,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
Get-FileHash -LiteralPath $zip -Algorithm SHA256
