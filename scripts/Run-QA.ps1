# Run accumulated QA, preserving output even when a stage fails.
[CmdletBinding()]
param([switch]$SkipDotNet)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$logs=Join-Path $root 'artifacts/qa-logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$results=[System.Collections.Generic.List[object]]::new()
function Invoke-QAStep([string]$Name,[string]$Command,[string[]]$Arguments){
    Write-Host "=== $Name ==="
    $file=Join-Path $logs "$Name.txt"
    try {
        & $Command @Arguments 2>&1 | Tee-Object -FilePath $file | Out-Host
        $code=$LASTEXITCODE
    } catch {
        $_ | Out-String | Add-Content -LiteralPath $file
        $code=1
    }
    $results.Add([pscustomobject]@{name=$Name;exitCode=$code})
    return ($code -eq 0)
}
Push-Location $root
try{
    $syntax=Invoke-QAStep 'powershell-syntax' 'pwsh' @('-NoProfile','-File',(Join-Path $PSScriptRoot 'Test-Scripts.ps1'))
    $assets=Invoke-QAStep 'assets-check' 'npm' @('run','assets:check')
    $unit=Invoke-QAStep 'frontend-unit' 'npm' @('test')
    $build=Invoke-QAStep 'frontend-build' 'npm' @('run','build')
    if($build){$e2e=Invoke-QAStep 'browser-e2e' 'npm' @('run','e2e')}
    if(!$SkipDotNet){
        $dotnet=Invoke-QAStep 'dotnet-test' 'dotnet' @('test','tests/Murus.UnitTests/Murus.UnitTests.csproj','-c','Release')
        $api=Invoke-QAStep 'dotnet-build' 'dotnet' @('build','src/Murus.Api/Murus.Api.csproj','-c','Release')
    }
    $results | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $logs 'summary.json') -Encoding utf8
    & (Join-Path $PSScriptRoot 'Export-QA.ps1') -Output (Join-Path $root 'artifacts/murus-qa-turno8.zip')
    $results | Format-Table -AutoSize | Out-Host
    if($results | Where-Object exitCode -ne 0){exit 1}
}finally{Pop-Location}
