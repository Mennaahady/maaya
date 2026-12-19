# Builds the signed Google Play bundle (android/app/build/outputs/bundle/release/app-release.aab).
# Usage:  ./scripts/build-android-release.ps1
# It asks for the upload key passwords and keeps them only in this shell. Nothing is written to a file.
# Make the upload key first: docs/STORE_BUILD.md, "Android".
param(
  [string]$Keystore = "$env:USERPROFILE\maaya-upload.jks",
  [string]$Alias = 'maaya'
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (Test-Path $Keystore)) { throw "No keystore at $Keystore. Make it first (docs/STORE_BUILD.md)." }
if (-not $env:JAVA_HOME -and (Test-Path "$env:USERPROFILE\jdk21")) { $env:JAVA_HOME = "$env:USERPROFILE\jdk21" }
if (-not $env:JAVA_HOME) { throw 'Set JAVA_HOME to a JDK 21 folder.' }

# Java cannot open its socket file in the default temp folder on some Windows setups.
New-Item -ItemType Directory -Force "$env:USERPROFILE\.gradle\tmp" | Out-Null
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$($env:USERPROFILE -replace '\\','/')/.gradle/tmp"

function Read-SecretText([string]$Prompt) {
  $secure = Read-Host $Prompt -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

$storePassword = Read-SecretText 'Keystore password'
$keyPassword = Read-SecretText 'Key password (press Enter if it is the same)'
if (-not $keyPassword) { $keyPassword = $storePassword }

$env:MAAYA_UPLOAD_STORE_FILE = $Keystore
$env:MAAYA_UPLOAD_STORE_PASSWORD = $storePassword
$env:MAAYA_UPLOAD_KEY_ALIAS = $Alias
$env:MAAYA_UPLOAD_KEY_PASSWORD = $keyPassword

try {
  npm run build:native
  if ($LASTEXITCODE) { throw 'npm run build:native failed' }
  npx cap sync android
  if ($LASTEXITCODE) { throw 'npx cap sync android failed' }

  Push-Location android
  try {
    # Quoted: PowerShell splits an unquoted -Pname.with.dots=value at the first dot.
    ./gradlew bundleRelease '-Pandroid.builder.sdkDownload=false' --console=plain
    if ($LASTEXITCODE) { throw 'gradlew bundleRelease failed' }
  } finally { Pop-Location }

  $bundle = 'android/app/build/outputs/bundle/release/app-release.aab'
  & "$env:JAVA_HOME\bin\jarsigner.exe" -verify $bundle
  if ($LASTEXITCODE) { throw "The bundle is not signed: $bundle" }
  Write-Host "Signed bundle: $bundle"
} finally {
  Remove-Item Env:MAAYA_UPLOAD_STORE_FILE, Env:MAAYA_UPLOAD_STORE_PASSWORD, Env:MAAYA_UPLOAD_KEY_ALIAS, Env:MAAYA_UPLOAD_KEY_PASSWORD -ErrorAction SilentlyContinue
}
