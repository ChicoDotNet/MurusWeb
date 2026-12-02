# Collect the real deployed evidence in a single local invocation.
[CmdletBinding()]
param([switch]$Quick)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $oldReadiness=Join-Path $root 'artifacts/release-readiness.json'
    if(Test-Path -LiteralPath $oldReadiness){Remove-Item -LiteralPath $oldReadiness -Force}
    & (Join-Path $PSScriptRoot 'Test-Staging.ps1')
    $audits=Join-Path $root 'artifacts/lighthouse'
    if(Test-Path -LiteralPath $audits){Remove-Item -LiteralPath $audits -Recurse -Force}
    $comparison=Join-Path $root 'artifacts/deployed-comparison'
    if(Test-Path -LiteralPath $comparison){Remove-Item -LiteralPath $comparison -Recurse -Force}
    # Keep independent audit stages independent; always retain evidence.
    $errors=[System.Collections.Generic.List[string]]::new()
    try{node scripts/Compare-Deployed.mjs}catch{$errors.Add("Visual comparison: $($_.Exception.Message)")}
    try{& (Join-Path $PSScriptRoot 'Compare-Lighthouse.ps1') -Quick:$Quick}catch{$errors.Add("Lighthouse: $($_.Exception.Message)")}
    if($errors.Count -gt 0){throw ($errors -join '; ')}
    try { & node scripts/release-readiness.mjs } catch { Write-Warning "Acceptance report: $($_.Exception.Message)" }
    if($LASTEXITCODE -ne 0){Write-Warning 'Technical acceptance targets are not yet met; evidence retained.'}
}finally{
    & (Join-Path $PSScriptRoot 'Export-QA.ps1') -Output (Join-Path $root 'artifacts/murus-qa-turno9.zip')
    Pop-Location
}
