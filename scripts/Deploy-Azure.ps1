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
    $setting=$settings | Where-Object name -eq $key | Select-Object -First 1
    if(!$setting -or $setting.value -ne 'false'){throw "Expected $key=false."}
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead($zip)
try{
    foreach($entry in @('Murus.Api.dll','wwwroot/index.html','wwwroot/galeria/index.html','wwwroot/404.html','build-verification.json')){
        if(!$archive.GetEntry($entry)){throw "Missing package entry: $entry"}
    }
    $receiptReader=[IO.StreamReader]::new($archive.GetEntry('build-verification.json').Open())
    try{$expectedRelease=($receiptReader.ReadToEnd() | ConvertFrom-Json).commit}finally{$receiptReader.Dispose()}
    if(!$expectedRelease){throw 'Missing release identity.'}
    $blobMode=$null -ne $archive.GetEntry('media-public.json')
    $sample=$null
    if($blobMode){
        $reader=[IO.StreamReader]::new($archive.GetEntry('media-public.json').Open())
        try{$media=@($reader.ReadToEnd() | ConvertFrom-Json)}finally{$reader.Dispose()}
        if($media.Count -eq 0){throw 'Empty blob manifest.'}
        $sample=$media | Where-Object {$_ -like '*.webp'} | Select-Object -First 1
        if(!$sample){throw 'No sample image.'}
    }
}finally{$archive.Dispose()}
if($blobMode){
    $setting=$settings | Where-Object name -eq 'Media__BlobEndpoint' | Select-Object -First 1
    if(!$setting -or $setting.value -notmatch '^https://lcemuruscommonst\.blob\.core\.windows\.net/?$'){
        throw 'Unexpected blob endpoint; run provisioning preflight.'
    }
    $exists=Invoke-AzChecked @('storage','blob','exists','--account-name','lcemuruscommonst','--container-name','murus-assets','--name',"public/$sample",'--auth-mode','login','--query','exists','-o','tsv')
    if("$exists" -ne 'true'){throw 'Upload verified public media before deployment.'}
}
if((Invoke-WebRequest 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 20).StatusCode -ne 200){throw 'LCE preflight health failed.'}
if(!$Apply){Write-Host 'READ ONLY. Package and staging target verified.';return}
$mode=("$blobMode").ToLowerInvariant()
$currentMode=$settings | Where-Object name -eq 'Media__UseBlobStorage' | Select-Object -First 1
if(!$currentMode -or $currentMode.value -ne $mode){throw 'Blob mode does not match package; configure staging before deployment.'}
Invoke-AzChecked @('webapp','deploy','-g',$rg,'-n',$WebApp,'--src-path',$zip,'--type','zip','--restart','true','--track-status','false','--timeout','600000','-o','none')
$origin="https://$($app.defaultHostName)"
$ready=$false
for($attempt=0;$attempt -lt 12;$attempt++){
    try{
        $health=Invoke-RestMethod "$origin/health" -TimeoutSec 15
        if($health.status -eq 'ok' -and $health.release -eq $expectedRelease){$ready=$true;break}
    }catch{Write-Host "Waiting for the new release ($attempt)"}
    Start-Sleep -Seconds 5
}
if(!$ready){throw 'Expected release did not become available; inspect startup logs before retrying.'}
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
