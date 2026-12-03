# Read-only evidence for the version already deployed; never a candidate acceptance gate.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
$origin='https://murus-studio.azurewebsites.net'
Push-Location $root
$started=[DateTimeOffset]::UtcNow.ToString('o')
$before=$null
$after=$null
$errors=[System.Collections.Generic.List[string]]::new()
try {
    New-Item -ItemType Directory -Force 'artifacts' | Out-Null
    $before=Invoke-RestMethod "$origin/health" -TimeoutSec 60
    if($before.status -ne 'ok' -or !$before.release){throw 'Baseline release unavailable.'}
    Write-Host "Baseline deployed release: $($before.release)"
    try { node scripts/Compare-Deployed.mjs } catch { $errors.Add("Visual: $($_.Exception.Message)") }
    try { & ./scripts/Compare-Lighthouse.ps1 } catch { $errors.Add("Lighthouse: $($_.Exception.Message)") }
    $after=Invoke-RestMethod "$origin/health" -TimeoutSec 60
    if($after.status -ne 'ok' -or $before.release -ne $after.release){$errors.Add('Deployed release changed during audit. Evidence is not comparable.')}
    $lce=Invoke-RestMethod 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 60
    if($lce.status -ne 'ok'){$errors.Add('LCE health check failed.')}
    if($errors.Count){throw ($errors -join '; ')}
}finally{
    @{scope='public baseline only, not acceptance of the new commit';deployedReleaseBefore=$before.release;deployedReleaseAfter=$after.release;started=$started;finished=[DateTimeOffset]::UtcNow.ToString('o');errors=@($errors.ToArray())} |
        ConvertTo-Json -Depth 5 | Set-Content 'artifacts/public-baseline.json' -Encoding utf8
    Pop-Location
}
