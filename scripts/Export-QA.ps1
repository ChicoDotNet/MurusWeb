# Produces a small evidence bundle; no original media, secrets, node_modules or lead data.
[CmdletBinding()]
param([string]$Output)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
if(!$Output){$Output=Join-Path $root 'artifacts/murus-qa-turno2.zip'}
$source=Join-Path $root 'artifacts/source'
$temp=Join-Path ([IO.Path]::GetTempPath()) ('murus-qa-'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $temp | Out-Null
try{
    foreach($name in @('manifest.json','optimized-manifest.json','optimization-failures.json','home.json','servicios.json','blog.json','galeria.json','contacto.json')){
        $file=Join-Path $source $name
        if(Test-Path $file){Copy-Item -LiteralPath $file -Destination $temp}
    }
    Get-ChildItem -LiteralPath $source -File -Filter '*.png' | Copy-Item -Destination $temp
    foreach($name in @('source.json','media-map.json')){
        $file=Join-Path $root "src/Murus.Web/src/generated/$name"
        if(Test-Path $file){Copy-Item -LiteralPath $file -Destination $temp}
    }
    foreach($folder in @('candidate','qa-logs','lighthouse','deployed-comparison')){
        $evidence=Join-Path $root "artifacts/$folder"
        if(Test-Path $evidence){Copy-Item -LiteralPath $evidence -Destination $temp -Recurse}
    }
    foreach($name in @('staging-smoke.json','release-readiness.json')){
        $evidence=Join-Path $root "artifacts/$name"
        if(Test-Path -LiteralPath $evidence){Copy-Item -LiteralPath $evidence -Destination $temp}
    }
    $lock=Join-Path $root 'package-lock.json'
    if(Test-Path $lock){Copy-Item -LiteralPath $lock -Destination $temp}
    # Inspect public-page data before sharing; never include Azure credentials or contact submissions.
    New-Item -ItemType Directory -Force (Split-Path -Parent $Output) | Out-Null
    Compress-Archive -Path (Join-Path $temp '*') -DestinationPath $Output -Force
    Write-Host "QA evidence: $Output"
}finally{Remove-Item -LiteralPath $temp -Recurse -Force}
