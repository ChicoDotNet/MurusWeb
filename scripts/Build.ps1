[CmdletBinding()]
param([switch]$SkipInstall,[switch]$PreviewWithoutMedia,[switch]$UseBlobMedia)
$ErrorActionPreference = 'Stop'
if ($PreviewWithoutMedia -and $UseBlobMedia) { throw 'Blob build requires verified media.' }
$root = Split-Path -Parent $PSScriptRoot
$publish = Join-Path $root 'artifacts/publish'
$destination = Join-Path $root 'src/Murus.Api/wwwroot'
$pattern = '^[a-z0-9][a-z0-9-]{0,110}-[a-f0-9]{16}\.(webp|png|jpe?g|gif|avif|mp4|webm)$'
Push-Location $root
try {
    # Remove stale publish output before starting; a failed build must not be packaged.
    if (Test-Path $publish) { Remove-Item -LiteralPath $publish -Recurse -Force }
    if (!$SkipInstall) {
        if (Test-Path 'package-lock.json') { npm ci } else { npm install }
        if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
    }
    if (!$PreviewWithoutMedia) {
        npm run assets:check
        if ($LASTEXITCODE -ne 0) { throw 'Media verification failed; package blocked.' }
    }
    $list = @()
    if ($UseBlobMedia) {
        $manifest = Get-Content 'artifacts/source/optimized-manifest.json' -Raw | ConvertFrom-Json
        $list = @($manifest.publicFiles)
        if ($list.Count -eq 0) { throw 'Empty media allowlist.' }
        foreach ($name in $list) {
            if ($name -cnotmatch $pattern) { throw "Unsupported media name: $name" }
        }
        if (@($list | Sort-Object -Unique).Count -ne $list.Count) { throw 'Duplicate media names.' }
    }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
    if (!$PreviewWithoutMedia) {
        node scripts/verify-panel-media.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Home panel verification failed.' }
        node scripts/verify-render-build.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Route hydration data check failed.' }
    }
    if (Test-Path $destination) { Remove-Item -LiteralPath $destination -Recurse -Force }
    New-Item -ItemType Directory -Force $destination | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $root 'src/Murus.Web/dist') -Force |
        Where-Object { !$UseBlobMedia -or $_.Name -ne 'media' } |
        Copy-Item -Destination $destination -Recurse -Force
    dotnet publish src/Murus.Api/Murus.Api.csproj -c Release -o $publish
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }
    if ($UseBlobMedia) {
        ConvertTo-Json -InputObject $list -Compress |
            Set-Content -LiteralPath (Join-Path $publish 'media-public.json') -Encoding utf8NoBOM
        if (Test-Path (Join-Path $publish 'wwwroot/media')) { throw 'Unexpected local media in Blob build.' }
    }
    Copy-Item -LiteralPath (Join-Path $root 'src/Murus.Web/src/privacy-notice.json') -Destination (Join-Path $publish 'privacy-notice.json')
    node scripts/smoke-published.mjs $publish
    if ($LASTEXITCODE -ne 0) { throw 'Published ASP.NET Core smoke failed; package blocked.' }
    node scripts/smoke-indexing.mjs $publish
    if ($LASTEXITCODE -ne 0) { throw 'Indexing and privacy runtime policy failed; package blocked.' }
    if (!$PreviewWithoutMedia) {
        $commit = (& git rev-parse HEAD).Trim()
        if ($LASTEXITCODE -ne 0) { throw 'Unable to identify source commit.' }
        @{ commit = $commit; blobMedia = [bool]$UseBlobMedia; verifiedMedia = $true } |
            ConvertTo-Json -Compress |
            Set-Content -LiteralPath (Join-Path $publish 'build-verification.json') -Encoding utf8NoBOM
    }
    Write-Host "Publish completed: $publish"
} catch {
    if (Test-Path $publish) { Remove-Item -LiteralPath $publish -Recurse -Force }
    throw
} finally { Pop-Location }
