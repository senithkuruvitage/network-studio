param([Parameter(Mandatory)][ValidatePattern('^[0-9A-Fa-f]{40}$')][string]$Thumbprint,
      [Parameter(Mandatory)][uri]$Timestamp)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT' -or !$Timestamp.IsAbsoluteUri -or $Timestamp.Scheme -notin 'http','https') {throw 'Run on Windows with the CA timestamp URL'}
$cert = Get-Item "Cert:\CurrentUser\My\$Thumbprint"
if (!$cert.HasPrivateKey -or $cert.NotAfter -lt (Get-Date) -or $cert.Subject -eq $cert.Issuer) {throw 'A trusted current signing identity is required'}
foreach ($tool in 'go.exe','node.exe','signtool.exe','makensis.exe') {Get-Command $tool -ErrorAction Stop | Out-Null}
$env:NS_SIGN_ID=$Thumbprint
$env:NS_TIMESTAMP=$Timestamp.AbsoluteUri
$root=Split-Path $PSScriptRoot -Parent
$out=Join-Path $root 'dist\windows'
if (Test-Path $out) {throw 'Archive the existing dist\windows directory first'}
$stage=Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $stage | Out-Null
Push-Location $root
try {
 $env:GOARCH='amd64'
 $env:GOOS='windows'
 $env:CGO_ENABLED='0'
 go test ./...
 if ($LASTEXITCODE) {throw 'Go tests failed'}
 foreach ($suite in Get-ChildItem tests/*.cjs) {
   node $suite.FullName
   if ($LASTEXITCODE) {throw 'JS tests failed'}
 }
 go build -trimpath -ldflags '-H windowsgui -s -w' -o "$stage\NetworkStudio.exe" .
 if ($LASTEXITCODE) {throw 'Build failed'}
 Copy-Item release\desktop.nsi,release\sign.ps1,scripts\network-studio.ico,TRAINING.md,tests\Web-Lab.pcap $stage
 Copy-Item web\sample.bin "$stage\Demo.pcap"
 Copy-Item web\showcase.bin "$stage\Protocols.pcap"
 Set-Location $stage
 & .\sign.ps1 .\NetworkStudio.exe
 makensis.exe desktop.nsi
 if ($LASTEXITCODE) {throw 'Installer build failed'}
 $setup='Network-Studio-1.3.0-Setup-x64.exe'
 & .\sign.ps1 $setup
 New-Item -ItemType Directory -Path $out | Out-Null
 Copy-Item $setup $out
 (Get-FileHash $setup).Hash + '  ' + $setup | Set-Content "$out\SHA256SUMS.txt" -Encoding ascii
 Write-Host "Verified candidate in $out"
} finally {
 Pop-Location
 Remove-Item -Recurse -Force -LiteralPath $stage
}
