$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$v=(Get-Content desktop/package.json -Raw | ConvertFrom-Json).version
$zip="Quisqueya-$v-windows-x64.zip"
$temp=Join-Path $env:RUNNER_TEMP "stage-$([guid]::NewGuid())"
$runtime="$temp.zip"
Invoke-WebRequest 'https://github.com/electron/electron/releases/download/v45.7.0/electron-v45.7.0-win32-x64.zip' -OutFile $runtime
if ((Get-FileHash $runtime).Hash -ne '911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82') { throw 'Electron SHA256 mismatch' }
Expand-Archive $runtime $temp
node desktop/stage.mjs $temp (git rev-parse HEAD)
New-Item -ItemType Directory out | Out-Null
[System.IO.Compression.ZipFile]::CreateFromDirectory($temp, "$PWD/out/$zip")
$hash=(Get-FileHash "out/$zip").Hash.ToLowerInvariant()
"$hash  $zip" | Set-Content "out/$zip.sha256" -Encoding ascii
Write-Host "$hash  $zip"
