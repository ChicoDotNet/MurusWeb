# Read-only HTTP smoke; check the deployed release before collecting audit evidence.
[CmdletBinding()]
param(
    [string]$Origin='https://murus-studio.azurewebsites.net',
    [string]$ExpectedRelease,
    [switch]$ExpectAzureIndexing,
    [switch]$ExpectLeads,
    [string]$ExpectedNoticeVersion='2026-12-02-v1'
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
    $shouldNoindex=(!$ExpectAzureIndexing -or $route -eq '/privacidad/')
    $hasNoindex="$($r.Headers['X-Robots-Tag'])" -match 'noindex'
    if($hasNoindex -ne $shouldNoindex -or "$($r.Headers['X-Murus-Release'])" -ne $ExpectedRelease){
        throw "Wrong release or indexing policy at $route"
    }
    if($r.Content -match '<title>Página no encontrada'){throw "Wrong title at $route"}
    if("$($r.Headers['Content-Security-Policy'])" -notmatch "frame-ancestors 'none'"){throw "Missing CSP at $route"}
    if("$($r.Headers['Strict-Transport-Security'])" -notmatch 'max-age='){throw "Missing HSTS at $route"}
    if($r.Content -notmatch 'name="murus-render-data" content="(/assets/content-[a-f0-9]{24}\.json)"'){throw "Missing route data at $route"}
    $dataPath=$Matches[1]
    $dataResponse=Check $dataPath
    if("$($dataResponse.Headers['Cache-Control'])" -notmatch 'immutable'){throw "Missing immutable cache for $dataPath"}
    $renderData=$dataResponse.Content | ConvertFrom-Json
    if($route -ne '/' -and @($renderData.pages | Where-Object {$_.route -ne '/' -and $_.route -ne $route}).Count -gt 0){throw "Unrelated content at $route"}
    $null=Check $route 200 'HEAD'
}
foreach($route in @('/sitemap.xml','/robots.txt','/llms.txt')){$null=Check $route}
$null=Check '/qa-route-not-found/' 404
$config=Invoke-RestMethod "$origin/api/config" -TimeoutSec 60
if([bool]$config.leadCaptureEnabled -ne [bool]$ExpectLeads){throw 'Unexpected public lead capture policy.'}
if($ExpectLeads -and $config.privacyNoticeVersion -ne $ExpectedNoticeVersion){throw 'Unexpected privacy notice version.'}
if($ExpectLeads){$notice=Check '/privacidad/';if($notice.Content -match 'Identidad jurídica por confirmar|Versión para revisión'){throw 'Public notice is not activated.'}}
$manifestPath=Join-Path $root 'artifacts/source/optimized-manifest.json'
$sample=$null
if(Test-Path -LiteralPath $manifestPath){
    $manifest=Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
    $sample=$manifest.publicFiles | Where-Object {$_ -like '*.webp'} | Select-Object -First 1
}else{
    # Read-only CI audit can use a declared image reference from the verified public page.
    $home=Invoke-WebRequest "$origin/" -TimeoutSec 60
    $found=[regex]::Match($home.Content,'/media/([a-z0-9][a-z0-9-]{0,110}-[a-f0-9]{16}\.webp)')
    if($found.Success){$sample=$found.Groups[1].Value}
}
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
