# One-time immutable CI metadata snapshot. No originals, leads, credentials or image bytes.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$staging=Join-Path ([IO.Path]::GetTempPath()) ('murus-ci-'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $staging | Out-Null
try {
    $inputs=@{
        'source.json'='src/Murus.Web/src/generated/source.json'
        'media-map.json'='src/Murus.Web/src/generated/media-map.json'
        'optimized-manifest.json'='artifacts/source/optimized-manifest.json'
        'package-lock.json'='package-lock.json'
    }
    foreach($name in $inputs.Keys){
        $file=Join-Path $root $inputs[$name]
        if(!(Test-Path -LiteralPath $file -PathType Leaf)){throw "Missing $file"}
        Copy-Item -LiteralPath $file -Destination (Join-Path $staging $name)
    }
    $output=Join-Path $root 'artifacts/murus-ci-input.zip'
    Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $output -Force
    $hash=(Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash.ToLowerInvariant()
    Write-Host "UPLOAD: $output"
    Write-Host "MURUS_CI_INPUT_SHA256=$hash"
}finally{Remove-Item -LiteralPath $staging -Recurse -Force}
