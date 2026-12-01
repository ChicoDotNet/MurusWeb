[CmdletBinding()]
param([Parameter(Mandatory)][string]$Candidate,[string]$Original='https://murus-studio.com')
$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'artifacts/lighthouse'
New-Item -ItemType Directory -Force $out | Out-Null
Push-Location (Join-Path $root 'src/Murus.Web')
try {
    foreach ($route in @('/','/servicios/','/blog/','/galeria/','/contacto/')) {
        $name = if ($route -eq '/') { 'home' } else { $route.Trim('/') }
        foreach ($mode in @('mobile','desktop')) {
            foreach ($site in @(@{Name='original';Url=$Original},@{Name='candidate';Url=$Candidate})) {
                $url = $site.Url.TrimEnd('/') + $route
                $prefix = Join-Path $out "$($site.Name)-$name-$mode"
                $arguments = @('exec','--','lighthouse',$url,'--output=json','--output=html',"--output-path=$prefix",'--chrome-flags=--headless','--quiet')
                if ($mode -eq 'desktop') { $arguments += '--preset=desktop' }
                & npm @arguments
                if ($LASTEXITCODE -ne 0) { throw "Lighthouse failed: $url $mode" }
            }
        }
    }
} finally { Pop-Location }
