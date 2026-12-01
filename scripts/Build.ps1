[CmdletBinding()]
param([switch]$SkipInstall,[switch]$PreviewWithoutMedia)
$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    if (!$SkipInstall) {
        if (Test-Path 'package-lock.json') { npm ci } else { npm install }
        if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
    }
    if (!$PreviewWithoutMedia) {
        npm run assets:check
        if ($LASTEXITCODE -ne 0) { throw 'Media verification failed; production package blocked.' }
    }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
    $destination = Join-Path $root 'src/Murus.Api/wwwroot'
    if (Test-Path $destination) { Remove-Item $destination -Recurse -Force }
    New-Item -ItemType Directory -Force $destination | Out-Null
    Copy-Item 'src/Murus.Web/dist/*' $destination -Recurse -Force
    $publish=Join-Path $root 'artifacts/publish'
    if(Test-Path $publish){Remove-Item -LiteralPath $publish -Recurse -Force}
    dotnet publish src/Murus.Api/Murus.Api.csproj -c Release -o artifacts/publish
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }
} finally { Pop-Location }
