# Collect the real deployed evidence in a single local invocation.
[CmdletBinding()]
param([switch]$Quick)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    & (Join-Path $PSScriptRoot 'Test-Staging.ps1')
    # Keep independent audit stages independent; always retain evidence.
    $errors=[System.Collections.Generic.List[string]]::new()
    try{node scripts/Compare-Deployed.mjs}catch{$errors.Add("Visual comparison: $($_.Exception.Message)")}
    try{& (Join-Path $PSScriptRoot 'Compare-Lighthouse.ps1') -Quick:$Quick}catch{$errors.Add("Lighthouse: $($_.Exception.Message)")}
    if($errors.Count -gt 0){throw ($errors -join '; ')}
}finally{
    & (Join-Path $PSScriptRoot 'Export-QA.ps1') -Output (Join-Path $root 'artifacts/murus-qa-turno8.zip')
    Pop-Location
}
