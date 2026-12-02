# Read-only HTTP smoke; check the deployed release before collecting audit evidence.
[CmdletBinding()]
param(
    [string]$Origin='https://murus-studio.azurewebsites.net',
    [string]$ExpectedRelease
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
if(!$ExpectedRelease){$ExpectedRelease=(& git -C $root rev-parse HEAD).Trim()}
$origin=$Origin.TrimEnd('/')
$health=Invoke-RestMethod "$origin/health" -TimeoutSec 60
if($health.status -ne 'ok' -or $health.release -ne $ExpectedRelease){
    throw "Wrong release: expected $ExpectedRelease; got $($health.release)"
}
$results=[System.Collections.Generic.List[object]]::new()
function Check([string]$Route,[int]$ExpectedStatus=200,[string]$Method='GET'){
    $r=Invoke-WebRequest "$origin$Route" -Method $Method -SkipHttpErrorCheck -TimeoutSec 60
    if([int]$r.StatusCode -ne $ExpectedStatus){throw "$Method $Route returned $($r.StatusCode), expected $ExpectedStatus"}
    $results.Add([pscustomobject]@{method=$Method;route=$Route;status=[int]$r.StatusCode;contentType="$($r.Headers['Content-Type'])";robots="$($r.Headers['X-Robots-Tag'])";release="$($r.Headers['X-Murus-Release'])"})
    return $r
}
foreach($route in @('/','/servicios/','/blog/','/galeria/','/contacto/','/privacidad/')){
    $r=Check $route
    if("$($r.Headers['X-Robots-Tag'])" -notmatch 'noindex' -or "$($r.Headers['X-Murus-Release'])" -ne $ExpectedRelease){
        throw "Wrong release or missing staging noindex at $route"
    }
    if($r.Content -match '<title>Página no encontrada'){throw "Wrong title at $route"}
    $null=Check $route 200 'HEAD'
}
foreach($route in @('/sitemap.xml','/robots.txt','/llms.txt')){$null=Check $route}
$null=Check '/qa-route-not-found/' 404
$config=Invoke-RestMethod "$origin/api/config" -TimeoutSec 60
if($config.leadCaptureEnabled){throw 'Staging must not accept public leads.'}
$manifest=Get-Content -LiteralPath (Join-Path $root 'artifacts/source/optimized-manifest.json') -Raw | ConvertFrom-Json
$sample=$manifest.publicFiles | Where-Object {$_ -like '*.webp'} | Select-Object -First 1
if(!$sample){throw 'Missing media sample.'}
$image=Check "/media/$sample" 200 'HEAD'
if("$($image.Headers['Content-Type'])" -notmatch 'image/webp'){throw 'Unexpected media content type.'}
$null=Check '/media/qa-not-present.webp' 404
$lce=Invoke-RestMethod 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 60
if($lce.status -ne 'ok'){throw 'LCE health failed.'}
$path=Join-Path $root 'artifacts/staging-smoke.json'
@{release=$health.release;results=@($results.ToArray());config=$config;lce=$lce;verifiedAt=[DateTimeOffset]::UtcNow.ToString('o')} |
    ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $path -Encoding utf8
$results | Format-Table -AutoSize
Write-Host "Staging smoke PASS; LCE OK; release $ExpectedRelease."
