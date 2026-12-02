# Run the pinned Lighthouse version sequentially on the two public sites.
[CmdletBinding()]
param(
    [string]$Candidate='https://murus-studio.azurewebsites.net',
    [string]$Original='https://murus-studio.com',
    [switch]$Quick
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
$out=Join-Path $root 'artifacts/lighthouse'
New-Item -ItemType Directory -Force $out | Out-Null
Push-Location $root
$oldChrome=$env:CHROME_PATH
try {
    if (!$env:CHROME_PATH) {
        $chrome=(& node --input-type=module -e "import {chromium} from 'playwright'; console.log(chromium.executablePath())").Trim()
        if (!(Test-Path -LiteralPath $chrome)) { throw 'Playwright Chromium missing; run npx playwright install chromium.' }
        $env:CHROME_PATH=$chrome
    }
    # Same headless flags as the successful local CI audit. Disable sandbox only on hosted Linux CI.
    $chromeFlags=if($IsLinux -and $env:GITHUB_ACTIONS -eq 'true'){'--chrome-flags=--headless --no-sandbox'}else{'--chrome-flags=--headless'}
    $routes=if($Quick){@('/')}else{@('/','/servicios/','/blog/','/galeria/','/contacto/')}
    $reportFiles=[System.Collections.Generic.List[string]]::new()
    $failures=[System.Collections.Generic.List[object]]::new()
    foreach ($route in $routes) {
        $name=if($route -eq '/'){'home'}else{$route.Trim('/')}
        foreach ($mode in @('mobile','desktop')) {
            foreach ($site in @(@{Name='original';Url=$Original},@{Name='candidate';Url=$Candidate})) {
                $url=$site.Url.TrimEnd('/')+$route
                $file=Join-Path $out "$($site.Name)-$name-$mode.json"
                if(Test-Path $file){Remove-Item -LiteralPath $file}
                $arguments=@('exec','--','lighthouse',$url,'--output=json',"--output-path=$file",$chromeFlags,'--quiet')
                if($mode -eq 'desktop'){$arguments+='--preset=desktop'}
                Write-Host "Lighthouse: $($site.Name) $route $mode"
                try{
                    & npm @arguments
                    if(!(Test-Path -LiteralPath $file)){throw 'Lighthouse did not create report.'}
                    $reportFiles.Add($file)
                }catch{
                    $failures.Add([pscustomobject]@{url=$url;device=$mode;error=$_.Exception.Message})
                    Write-Warning "Audit failed: $url $mode"
                }
            }
        }
    }
    ConvertTo-Json -InputObject @($failures.ToArray()) -Depth 4 |
        Set-Content -LiteralPath (Join-Path $out 'failures.json') -Encoding utf8
    if($reportFiles.Count -gt 0){
        $reports=$reportFiles.ToArray()
        & node scripts/summarize-lighthouse.mjs $out @reports
    }
    if($failures.Count -gt 0){throw "$($failures.Count) Lighthouse audits failed; partial evidence retained."}
} finally {
    $env:CHROME_PATH=$oldChrome
    Pop-Location
}
