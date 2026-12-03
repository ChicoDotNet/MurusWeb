# One local command: cumulative QA, publish smoke, package and versioned deployment ZIP.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
$logs=Join-Path $root 'artifacts/qa-logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$results=[System.Collections.Generic.List[object]]::new()
function Step([string]$Name,[scriptblock]$Action){
    Write-Host "=== $Name ==="
    try {
        & $Action *>&1 | Tee-Object -FilePath (Join-Path $logs "$Name.txt") | Out-Host
        $results.Add([pscustomobject]@{name=$Name;exitCode=0})
    } catch {
        $_ | Out-String | Add-Content -LiteralPath (Join-Path $logs "$Name.txt")
        $results.Add([pscustomobject]@{name=$Name;exitCode=1})
        throw
    }
}
Push-Location $root
$qaRelease=(& git rev-parse HEAD).Trim()
try {
    # Delete only stale output of this preparation, not source captures or media.
    foreach($name in @('powershell-syntax','frontend-unit','dotnet-test','publish-and-smoke','browser-e2e','package','summary')){
        foreach($ext in @('.txt','.json')){
            $old=Join-Path $logs "$name$ext"
            if(Test-Path $old){Remove-Item -LiteralPath $old -Force}
        }
    }
    Step 'powershell-syntax' { & (Join-Path $PSScriptRoot 'Test-Scripts.ps1') }
    Step 'frontend-unit' { npm test }
    Step 'dotnet-test' { dotnet test tests/Murus.UnitTests/Murus.UnitTests.csproj -c Release }
    Step 'publish-and-smoke' { & (Join-Path $PSScriptRoot 'Build.ps1') -SkipInstall -UseBlobMedia }
    Step 'browser-e2e' { npm run e2e }
    Step 'package' { & (Join-Path $PSScriptRoot 'Package.ps1') }
    $commit=(& git rev-parse HEAD).Trim()
    $name="murus-preview-$($commit.Substring(0,12)).zip"
    $versioned=Join-Path $root "artifacts/$name"
    Copy-Item -LiteralPath (Join-Path $root 'artifacts/murus-preview.zip') -Destination $versioned -Force
    $digest=Get-FileHash -LiteralPath $versioned -Algorithm SHA256
    $digest
    $digest.Hash.ToLowerInvariant() + '  ' + $name |
        Set-Content -LiteralPath "$versioned.sha256" -Encoding ascii
    Write-Host "UPLOAD ONLY: $versioned"
} finally {
    ConvertTo-Json -InputObject @($results.ToArray()) -Depth 5 |
        Set-Content -LiteralPath (Join-Path $logs 'summary.json') -Encoding utf8
    @{release=$qaRelease;generatedAt=[DateTimeOffset]::UtcNow.ToString('o');results=@($results.ToArray())} |
        ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $logs 'release-qa.json') -Encoding utf8
    & (Join-Path $PSScriptRoot 'Export-QA.ps1') -Output (Join-Path $root 'artifacts/murus-qa-turno9.zip')
    Pop-Location
}
