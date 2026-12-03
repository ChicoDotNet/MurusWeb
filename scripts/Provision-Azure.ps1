# Reuse only the existing shared infrastructure. Read-only unless -Apply.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$SubscriptionId,
    [ValidatePattern('^murus-[a-z0-9-]+$')][string]$WebApp='murus-studio',
    [switch]$Apply
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$rg='lce-murus-common-rg'
$plan='lce-murus-asp'
$storage='lcemuruscommonst'
$table='MurusLeadSubmissions'
$container='murus-assets'
function Invoke-AzChecked([string[]]$Arguments){
    $result=& az @Arguments --subscription $SubscriptionId --only-show-errors
    if($LASTEXITCODE -ne 0){throw "Azure step failed: $($Arguments[0..1] -join ' ')"}
    return $result
}
$planInfo=Invoke-AzChecked @('appservice','plan','show','-g',$rg,'-n',$plan,'-o','json') | ConvertFrom-Json
if(!$planInfo.reserved){throw 'Expected Linux plan.'}
$storageInfo=Invoke-AzChecked @('storage','account','show','-g',$rg,'-n',$storage,'-o','json') | ConvertFrom-Json
$lce=Invoke-WebRequest 'https://lce-glt.azurewebsites.net/health' -TimeoutSec 20
if($lce.StatusCode -ne 200){throw 'LCE health preflight failed.'}
$apps=@(Invoke-AzChecked @('webapp','list','-g',$rg,'-o','json') | ConvertFrom-Json)
$existing=$apps | Where-Object name -eq $WebApp | Select-Object -First 1
if($existing -and $existing.serverFarmId -ne $planInfo.id){throw 'Existing Murus app is on another plan.'}
if($existing -and @($existing.hostNames | Where-Object {$_ -notlike '*.azurewebsites.net'}).Count -gt 0){throw 'Existing app has custom domain; refusing staging provisioning.'}
Write-Host "Preflight: $($planInfo.location); SKU $($planInfo.sku.name); existing apps $($apps.Count); storage $($storageInfo.name)."
Write-Host 'Review CPU/memory/capacity of shared plan before applying.'
if(!$Apply){Write-Host 'READ ONLY. No Azure mutation.';return}
if(!$existing){
    Invoke-AzChecked @('webapp','create','-g',$rg,'-p',$plan,'-n',$WebApp,'--runtime','DOTNETCORE:10.0','-o','none')
}
Invoke-AzChecked @('webapp','update','-g',$rg,'-n',$WebApp,'--https-only','true','-o','none')
$identity=Invoke-AzChecked @('webapp','identity','assign','-g',$rg,'-n',$WebApp,'-o','json') | ConvertFrom-Json
Invoke-AzChecked @('storage','table','create','--account-name',$storage,'--name',$table,'--auth-mode','login','-o','none')
Invoke-AzChecked @('storage','container','create','--account-name',$storage,'--name',$container,'--auth-mode','login','--public-access','off','-o','none')
$scope="$($storageInfo.id)/tableServices/default/tables/$table"
$roles=@(Invoke-AzChecked @('role','assignment','list','--assignee',$identity.principalId,'--scope',$scope,'-o','json') | ConvertFrom-Json)
if(!($roles | Where-Object { $_.scope -eq $scope -and $_.roleDefinitionName -eq 'Storage Table Data Contributor' })){
    Invoke-AzChecked @('role','assignment','create','--assignee-object-id',$identity.principalId,'--assignee-principal-type','ServicePrincipal','--role','Storage Table Data Contributor','--scope',$scope,'-o','none')
}
$blobScope="$($storageInfo.id)/blobServices/default/containers/$container"
$blobRoles=@(Invoke-AzChecked @('role','assignment','list','--assignee',$identity.principalId,'--scope',$blobScope,'-o','json') | ConvertFrom-Json)
if(!($blobRoles | Where-Object { $_.scope -eq $blobScope -and $_.roleDefinitionName -eq 'Storage Blob Data Reader' })){
    Invoke-AzChecked @('role','assignment','create','--assignee-object-id',$identity.principalId,'--assignee-principal-type','ServicePrincipal','--role','Storage Blob Data Reader','--scope',$blobScope,'-o','none')
}
Invoke-AzChecked @('webapp','config','appsettings','set','-g',$rg,'-n',$WebApp,'--settings','Site__AllowIndexing=false','Leads__Enabled=false',"Media__BlobEndpoint=$($storageInfo.primaryEndpoints.blob)","Leads__Storage__TableEndpoint=$($storageInfo.primaryEndpoints.table)",'SCM_DO_BUILD_DURING_DEPLOYMENT=false','-o','none')
Write-Host 'Murus staging prepared. Lead capture and indexing remain disabled; no DNS changes. RBAC propagation and deployment still need validation.'
