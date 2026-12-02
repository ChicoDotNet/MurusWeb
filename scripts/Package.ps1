[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$publish = Join-Path $root 'artifacts/publish'
$zip = Join-Path $root 'artifacts/murus-preview.zip'
$receipt = Join-Path $publish 'build-verification.json'
if (Test-Path $zip) { Remove-Item -LiteralPath $zip }
if (!(Test-Path $receipt)) { throw 'Run Build.ps1 with verified media first; no successful build receipt.' }
$verification = Get-Content -LiteralPath $receipt -Raw | ConvertFrom-Json
$commit = (& git -C $root rev-parse HEAD).Trim()
if ($LASTEXITCODE -ne 0 -or $verification.commit -ne $commit -or !$verification.verifiedMedia) {
    throw 'Build receipt is stale or media is not verified.'
}
foreach ($required in @('Murus.Api.dll','wwwroot/index.html','wwwroot/galeria/index.html','wwwroot/404.html','privacy-notice.json')) {
    if (!(Test-Path (Join-Path $publish $required))) { throw "Missing package entry: $required" }
}
if ($verification.blobMedia) {
    if (!(Test-Path (Join-Path $publish 'media-public.json')) -or (Test-Path (Join-Path $publish 'wwwroot/media'))) {
        throw 'Invalid Blob publish layout.'
    }
} elseif (!(Test-Path (Join-Path $publish 'wwwroot/media'))) {
    throw 'Missing local media.'
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
try {
    [IO.Compression.ZipFile]::CreateFromDirectory($publish,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
} catch {
    if (Test-Path $zip) { Remove-Item -LiteralPath $zip }
    throw
}
Get-FileHash -LiteralPath $zip -Algorithm SHA256
