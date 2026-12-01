# Stage only. Production domain cutover is intentionally not part of this script.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$SubscriptionId,
    [ValidatePattern('^murus-[a-z0-9-]+$')][string]$WebApp='murus-studio',
    [Parameter(Mandatory)][string]$PackagePath,
    [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{64}$')][string]$ExpectedSha256,
    [switch]$Apply
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$rg='lce-murus-common-rg'
$zip=(Resolve-Path -LiteralPath $PackagePath).Path
if((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $ExpectedSha256){throw 'Package hash mismatch.'}
function Invoke-AzChecked([string[]]$Arguments){
    $result=& az @Arguments --subscription $SubscriptionId --only-show-errors
    if($LASTEXITCODE -ne 0){throw "Azure step failed: $($Arguments[0..1] -join ' ')"}
    return $result
}
$app=Invoke-AzChecked @('webapp','show','-g',$rg,'-n',$WebApp,'-o','json') | ConvertFrom-Json
if($app.serverFarmId -notlike '*/lce-murus-asp' -or !$app.httpsOnly){throw 'Wrong app/plan/HTTPS.'}
if(@($app.hostNames | Where-Object { $_ -notlike '*.azurewebsites.net' }).Count -gt 0){throw 'Custom hostname exists. This staging script will not overwrite production.'}
$settings=@(Invoke-AzChecked @('webapp','config','appsettings','list','-g',$rg,'-n',$WebApp,'-o','json') | ConvertFrom-Json)
foreach($key in @('Site__AllowIndexing','Leads__Enabled')){
    if(($settings | Where-Object name -eq $key).value -ne 'false'){throw "Expected $key=false."}
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead($zip)
try{
    $blobMode=$null -ne $archive.GetEntry('media-public.json')
    $sample=$null
    if($blobMode){
        $reader=[IO.StreamReader]::new($archive.GetEntry('media-public.json').Open())
        try{$media=@($reader.ReadToEnd() | ConvertFrom-Json)}finally{$reader.Dispose()}
        if($media.Count -eq 0){throw 'Empty blob manifest.'}
        $sample=$media | Where-Object {$_ -like '*.webp'} | Select-Object -First 1
        if(!$sample){throw 'No sample image.'}
    }
    foreach($entry in @('Murus.Api.dll','wwwroot/index.html','wwwroot/galeria/index.html','wwwroot/404.html')){
        if(!$archive.GetEntry($entry)){throw "Missing package entry: $entry"}
    }
}finally{$archive.Dispose()}
if(!$Apply){Write-Host 'READ ONLY. Package and staging target verified.';return}
if($blobMode){
    $blobSetting=($settings | Where-Object name -eq 'Media__BlobEndpoint').value
    if($blobSetting -notmatch '^https://lcemuruscommonst\.blob\.core\.windows\.net/?,'-g',$rg,'-n',$WebApp,'--src-path',$zip,'--type','zip','-o','none')
$origin="https://$($app.defaultHostName)"
$health=Invoke-RestMethod "$origin/health" -TimeoutSec 30
if($health.status -ne 'ok'){throw 'Staging health failed.'}
foreach($route in @('/','/servicios/','/blog/','/galeria/','/contacto/')){
    $response=Invoke-WebRequest "$origin$route" -TimeoutSec 30
    if($response.StatusCode -ne 200 -or "$($response.Headers['X-Robots-Tag'])" -notmatch 'noindex'){throw "Staging route gate failed: $route"}
}
if($blobMode){
    $image=Invoke-WebRequest "$origin/media/$sample" -Method Head -TimeoutSec 30
    if($image.StatusCode -ne 200 -or "$($image.Headers['Content-Type'])" -notmatch 'image/webp'){throw 'Blob media smoke failed.'}
    $blocked=Invoke-WebRequest "$origin/media/nonexistent.webp" -SkipHttpErrorCheck -TimeoutSec 20
    if($blocked.StatusCode -ne 404){throw 'Unexpected response for unlisted blob.'}
}
if((Invoke-WebRequest 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 20).StatusCode -ne 200){throw 'LCE health failed after deployment.'}
Write-Host "Staging smoke OK: $origin. Visual parity and QA still required."
){throw 'Unexpected blob endpoint; run provisioning preflight.'}
    $blobExists=Invoke-AzChecked @('storage','blob','exists','--account-name','lcemuruscommonst','--container-name','murus-assets','--name',"public/$sample",'--auth-mode','login','--query','exists','-o','tsv')
    if("$blobExists" -ne 'true'){throw 'Upload verified public media before deployment.'}
}
$mode=("$blobMode").ToLowerInvariant()
Invoke-AzChecked @('webapp','config','appsettings','set','-g',$rg,'-n',$WebApp,'--settings',"Media__UseBlobStorage=$mode",'-o','none')
Invoke-AzChecked @('webapp','deploy','-g',$rg,'-n',$WebApp,'--src-path',$zip,'--type','zip','-o','none')
$origin="https://$($app.defaultHostName)"
$health=Invoke-RestMethod "$origin/health" -TimeoutSec 30
if($health.status -ne 'ok'){throw 'Staging health failed.'}
foreach($route in @('/','/servicios/','/blog/','/galeria/','/contacto/')){
    $response=Invoke-WebRequest "$origin$route" -TimeoutSec 30
    if($response.StatusCode -ne 200 -or "$($response.Headers['X-Robots-Tag'])" -notmatch 'noindex'){throw "Staging route gate failed: $route"}
}
if((Invoke-WebRequest 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 20).StatusCode -ne 200){throw 'LCE health failed after deployment.'}
Write-Host "Staging smoke OK: $origin. Visual parity and QA still required."
