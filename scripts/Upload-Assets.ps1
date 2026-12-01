# Requires PowerShell 7 and authenticated Azure CLI with Storage Blob Data Contributor.
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$StorageAccount = 'lcemuruscommonst',
    [string]$Container = 'murus-assets'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'src/Murus.Web/public/media'
$manifest = Join-Path $root 'artifacts/source/manifest.json'
if (!(Test-Path $manifest) -or !(Test-Path $source)) { throw 'Run capture-source first.' }
$data = Get-Content $manifest -Raw | ConvertFrom-Json
if ($data.failures.Count -gt 0) { throw 'Resolve or explicitly review capture failures before upload.' }
if ($PSCmdlet.ShouldProcess("$StorageAccount/$Container", 'Create private container and upload content-addressed assets')) {
    az storage container create --account-name $StorageAccount --name $Container --auth-mode login --public-access off --only-show-errors
    if ($LASTEXITCODE -ne 0) { throw 'Container creation failed.' }
    az storage blob upload-batch --account-name $StorageAccount --destination $Container --source $source --auth-mode login --overwrite false --content-cache-control 'public, max-age=31536000, immutable' --only-show-errors
    if ($LASTEXITCODE -ne 0) { throw 'Blob upload failed; inspect output.' }
}
