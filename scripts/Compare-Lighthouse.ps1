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
    $routes=if($Quick){@('/')}else{@('/','/servicios/','/blog/','/galeria/','/contacto/')}
    $reportFiles=[System.Collections.Generic.List[string]]::new()
    foreach ($route in $routes) {
        $name=if($route -eq '/'){'home'}else{$route.Trim('/')}
        foreach ($mode in @('mobile','desktop')) {
            foreach ($site in @(@{Name='original';Url=$Original},@{Name='candidate';Url=$Candidate})) {
                $url=$site.Url.TrimEnd('/')+$route
                $file=Join-Path $out "$($site.Name)-$name-$mode.json"
                if(Test-Path $file){Remove-Item -LiteralPath $file}
                $arguments=@('exec','--','lighthouse',$url,'--output=json',"--output-path=$file",'--chrome-flags=--headless','--quiet')
                if($mode -eq 'desktop'){$arguments+='--preset=desktop'}
                Write-Host "Lighthouse: $($site.Name) $route $mode"
                & npm @arguments
                $reportFiles.Add($file)
            }
        }
    }
    & node scripts/summarize-lighthouse.mjs $out @($reportFiles.ToArray())
} finally {
    $env:CHROME_PATH=$oldChrome
    Pop-Location
}
