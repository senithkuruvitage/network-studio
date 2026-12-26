param([Parameter(Mandatory)][string]$File)
$ErrorActionPreference = 'Stop'
$thumb = $env:NS_SIGN_ID
if ($thumb -notmatch '^[a-fA-F0-9]{40}$' -or $env:NS_TIMESTAMP -notmatch '^https?://') {throw 'Signing configuration missing'}
$path = (Resolve-Path -LiteralPath $File).Path
& signtool.exe sign /sha1 $thumb /fd SHA256 /tr $env:NS_TIMESTAMP /td SHA256 $path
if ($LASTEXITCODE -ne 0) {throw 'Signing failed'}
& signtool.exe verify /pa /all /tw $path
if ($LASTEXITCODE -ne 0) {throw 'Verification failed'}
$s = Get-AuthenticodeSignature -LiteralPath $path
if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Thumbprint -ne $thumb -or !$s.TimeStamperCertificate) {throw 'Unexpected signer or missing timestamp'}
