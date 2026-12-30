$ErrorActionPreference = 'Stop'

$bubblewrapRoot = Join-Path $env:USERPROFILE '.bubblewrap'
$androidRoot = Join-Path $PSScriptRoot '..\android'
$androidSdk = Join-Path $bubblewrapRoot 'android_sdk'
$keystoreDirectory = Join-Path $bubblewrapRoot 'keys'
$encryptedPasswordPath = Join-Path $keystoreDirectory 'sportpro-password.dpapi'
$jdk = Get-ChildItem (Join-Path $bubblewrapRoot 'toolchain') -Directory -Filter 'jdk-*' |
  Sort-Object Name -Descending |
  Select-Object -First 1

if (-not $jdk) { throw "No se encontró el JDK de Bubblewrap en $bubblewrapRoot\toolchain." }
if (-not (Test-Path $encryptedPasswordPath)) { throw "No se encontró la clave cifrada de Android: $encryptedPasswordPath" }

$securePassword = Get-Content $encryptedPasswordPath | ConvertTo-SecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$previousLocation = Get-Location

try {
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  $env:JAVA_HOME = $jdk.FullName
  $env:ANDROID_HOME = $androidSdk
  $env:ANDROID_SDK_ROOT = $androidSdk
  $env:BUBBLEWRAP_KEYSTORE_PASSWORD = $password
  $env:BUBBLEWRAP_KEY_PASSWORD = $password

  Set-Location $androidRoot
  npx --yes @bubblewrap/cli build
  if ($LASTEXITCODE -ne 0) { throw "Bubblewrap terminó con código $LASTEXITCODE." }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:BUBBLEWRAP_KEYSTORE_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:BUBBLEWRAP_KEY_PASSWORD -ErrorAction SilentlyContinue
  Set-Location $previousLocation
}
