$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$zip=Get-Item out/*.zip
$hash=(Get-FileHash $zip.FullName).Hash.ToLowerInvariant()
if ((Get-Content "$($zip.FullName).sha256") -cne "$hash  $($zip.Name)") { throw 'Bad ZIP' }
$dir=Join-Path $env:RUNNER_TEMP "Quisqueya clean $([guid]::NewGuid())"
Expand-Archive $zip.FullName $dir
$build=Get-Content "$dir/build.json" -Raw | ConvertFrom-Json
if ($build.commit -ne (git rev-parse HEAD)) { throw 'Bad commit' }
foreach ($file in $build.web.entries) {
  if ((Get-FileHash "$dir/resources/app/dist/$($file.path)").Hash -ne $file.sha256) { throw $file.path }
}
$exe=(Get-Item -LiteralPath (Join-Path $dir "Quisqueya.exe")).FullName
New-Item -ItemType Directory evidence | Out-Null
"ZIP $hash commit $($build.commit) Windows $([Environment]::OSVersion.VersionString)" | Tee-Object evidence/environment.txt
$rule="Quisqueya-offline-$([guid]::NewGuid())"
try {
  New-NetFirewallRule -Name $rule -DisplayName $rule -Direction Outbound -Program $exe -Profile Any -Action Block | Out-Null
  if ((Get-NetFirewallProfile | Where-Object { -not $_.Enabled })) { throw 'Firewall disabled' }
  Get-NetFirewallRule -Name $rule | Select-Object Name,Enabled,Direction,Action | Out-File evidence/firewall.txt
  node desktop/windows.mjs $exe
} finally {
  Remove-NetFirewallRule -Name $rule -ErrorAction SilentlyContinue
}
