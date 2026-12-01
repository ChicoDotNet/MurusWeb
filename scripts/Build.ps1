[CmdletBinding()]
param([switch]$SkipInstall,[switch]$PreviewWithoutMedia,[switch]$UseBlobMedia)
if($PreviewWithoutMedia -and $UseBlobMedia){throw 'Blob build requires verified media.'}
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
    if($UseBlobMedia){
        $manifest=Get-Content 'artifacts/source/optimized-manifest.json' -Raw | ConvertFrom-Json
        $list=@($manifest.publicFiles)
        if($list.Count -eq 0){throw 'Empty media allowlist.'}
        foreach($name in $list){if($name -cnotmatch '^[a-z0-9][a-z0-9-]{0,110}-[a-f0-9]{16}\.(webp|png|jpe?g|gif|avif|mp4|webm) src/Murus.Api/Murus.Api.csproj -c Release -o artifacts/publish
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }
    if($UseBlobMedia){ConvertTo-Json -InputObject $list -Compress | Set-Content -LiteralPath (Join-Path $publish 'media-public.json') -Encoding utf8NoBOM}
} finally { Pop-Location }
){throw "Unsupported media name: $name"}}
        Remove-Item (Join-Path $destination 'media') -Recurse -Force
    }
    dotnet publish src/Murus.Api/Murus.Api.csproj -c Release -o artifacts/publish
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }
} finally { Pop-Location }
