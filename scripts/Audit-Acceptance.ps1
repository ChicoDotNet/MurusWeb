# Read-only acceptance evidence for the exact approved staging package.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
$started=[DateTimeOffset]::UtcNow.ToString('o')
$errors=[System.Collections.Generic.List[string]]::new()
$candidate=Get-Content 'docs/staging-candidate.json' -Raw | ConvertFrom-Json
$verifiedBefore=$false
$verifiedAfter=$false
try {
    New-Item -ItemType Directory -Force 'artifacts' | Out-Null
    & ./scripts/Test-Staging.ps1 -ExpectedRelease $candidate.release
    $verifiedBefore=$true
    # Sequential public audits limit load on the shared B1 plan.
    try { node scripts/Compare-Deployed.mjs } catch { $errors.Add("Visual: $($_.Exception.Message)") }
    try { node scripts/Inspect-Motion.mjs } catch { $errors.Add("Motion: $($_.Exception.Message)") }
    try { & ./scripts/Compare-Lighthouse.ps1 } catch { $errors.Add("Lighthouse: $($_.Exception.Message)") }
    & ./scripts/Test-Staging.ps1 -ExpectedRelease $candidate.release
    $verifiedAfter=$true
    if($errors.Count){throw ($errors -join '; ')}
} catch {
    $errors.Add($_.Exception.Message)
    throw
} finally {
    @{scope='exact staging release, read-only; human and production acceptance remain manual';release=$candidate.release;sourceCiRun=$candidate.ciRun;verifiedBefore=$verifiedBefore;verifiedAfter=$verifiedAfter;started=$started;finished=[DateTimeOffset]::UtcNow.ToString('o');errors=@($errors.ToArray());auditCompleted=($verifiedBefore -and $verifiedAfter -and $errors.Count -eq 0);productionApproved=$false} |
        ConvertTo-Json -Depth 5 | Set-Content 'artifacts/acceptance-audit.json' -Encoding utf8
    Pop-Location
}
