# Azure upload with a manifest allowlist. Originals and derivatives are kept separate.
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$StorageAccount = 'lcemuruscommonst',
    [string]$Container = 'murus-assets',
    [switch]$IncludeOriginals
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$source=Join-Path $root 'src/Murus.Web/public/media'
$archive=Join-Path $root 'artifacts/source/original-media'
$manifest=Join-Path $root 'artifacts/source/optimized-manifest.json'
if(!(Test-Path $manifest)){throw 'Run npm run assets:seo first.'}
$data=Get-Content $manifest -Raw | ConvertFrom-Json
if(@($data.captureFailures).Count -gt 0){throw 'Review capture failures before uploading; do not assume complete capture.'}
$allowed=[System.Collections.Generic.Dictionary[string,string]]::new([System.StringComparer]::Ordinal)
foreach($entry in $data.assets){
    foreach($asset in @($entry.display)+@($entry.variants)){
        $name=$asset.local -replace '^/media/',''
        if($name -notmatch '^[a-z0-9][a-z0-9._-]+$' -or $name.Contains('..')){throw 'Unsafe media path.'}
        $allowed[$name]=$asset.sha256
    }
}
$temp=Join-Path ([IO.Path]::GetTempPath()) ('murus-media-'+[Guid]::NewGuid().ToString('N'))
try{
    $public=Join-Path $temp 'public'
    New-Item -ItemType Directory -Force $public | Out-Null
    foreach($name in $data.publicFiles){
        if(!$allowed.ContainsKey($name)){throw "Missing expected hash for $name"}
        $file=Join-Path $source $name
        if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $allowed[$name]){throw "Media hash mismatch: $name"}
        Copy-Item -LiteralPath $file -Destination $public
    }
    if($IncludeOriginals){
        $originals=Join-Path $temp 'originals'
        New-Item -ItemType Directory -Force $originals | Out-Null
        foreach($entry in $data.assets){
            $file=Join-Path $archive $entry.archive
            if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.original.sha256){throw 'Original hash mismatch.'}
            $name=$entry.original.local -replace '^/media/',''
            if($name -notmatch '^[a-z0-9][a-z0-9._-]+$' -or $name.Contains('..')){throw 'Unsafe original filename.'}
            Copy-Item -LiteralPath $file -Destination (Join-Path $originals $name) -Force
        }
    }
    if($PSCmdlet.ShouldProcess("$StorageAccount/$Container",'Upload verified manifest-listed blobs; no deletes or overwrite')){
        az storage container create --account-name $StorageAccount --name $Container --auth-mode login --public-access off --only-show-errors
        if($LASTEXITCODE -ne 0){throw 'Container creation failed.'}
        az storage blob upload-batch --account-name $StorageAccount --destination $Container --destination-path public --source $public --auth-mode login --overwrite false --content-cache-control 'public, max-age=31536000, immutable' --only-show-errors
        if($LASTEXITCODE -ne 0){throw 'Derivative upload failed.'}
        if($IncludeOriginals){
            az storage blob upload-batch --account-name $StorageAccount --destination $Container --destination-path originals --source $originals --auth-mode login --overwrite false --only-show-errors
            if($LASTEXITCODE -ne 0){throw 'Original upload failed.'}
        }
    }
}finally{if(Test-Path $temp){Remove-Item -LiteralPath $temp -Recurse -Force}}
