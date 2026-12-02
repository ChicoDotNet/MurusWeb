# Read-only public comparison; no real or synthetic POST, and no mutation of the deployed application.
[CmdletBinding()]
param([string]$ExpectedRelease=$env:GITHUB_SHA)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
$origin='https://murus-studio.azurewebsites.net'
$errors=[System.Collections.Generic.List[string]]::new()
$leads=$false
$before=$false
$after=$false
try{
    New-Item -ItemType Directory -Force 'artifacts' | Out-Null
    if(!$ExpectedRelease){throw 'ExpectedRelease is required.'}
    $config=Invoke-RestMethod "$origin/api/config" -TimeoutSec 60
    $leads=[bool]$config.leadCaptureEnabled
    & ./scripts/Test-Staging.ps1 -ExpectedRelease $ExpectedRelease -ExpectAzureIndexing -ExpectLeads:$leads
    $before=$true
    try{node scripts/Compare-Deployed.mjs}catch{$errors.Add("Visual: $($_.Exception.Message)")}
    try{& ./scripts/Compare-Lighthouse.ps1}catch{$errors.Add("Lighthouse: $($_.Exception.Message)")}
    & ./scripts/Test-Staging.ps1 -ExpectedRelease $ExpectedRelease -ExpectAzureIndexing -ExpectLeads:$leads
    $after=$true
    if($errors.Count){throw ($errors -join '; ')}
}finally{
    @{release=$ExpectedRelease;indexingExpected=$true;leadsEnabledAtStart=$leads;verifiedBefore=$before;verifiedAfter=$after;errors=@($errors.ToArray());productionApproved=$false} |
        ConvertTo-Json -Depth 5 | Set-Content 'artifacts/partial-delivery.json' -Encoding utf8
    Pop-Location
}
