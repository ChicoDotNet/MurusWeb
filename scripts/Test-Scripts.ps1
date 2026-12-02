# Parse all repository PowerShell scripts without executing deployment commands.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$files=@(Get-ChildItem -LiteralPath $PSScriptRoot -Recurse -File -Filter '*.ps1')
$failed=0
foreach($file in $files){
    $tokens=$null
    $errors=$null
    $null=[System.Management.Automation.Language.Parser]::ParseFile($file.FullName,[ref]$tokens,[ref]$errors)
    if($errors.Count -gt 0){
        $failed++
        foreach($errorItem in $errors){
            Write-Host "$($file.Name):$($errorItem.Extent.StartLineNumber): $($errorItem.Message)"
        }
    }else{Write-Host "OK $($file.Name)"}
}
if($failed -gt 0){throw "$failed script(s) failed syntax validation."}
Write-Host "All $($files.Count) PowerShell scripts passed syntax validation."
