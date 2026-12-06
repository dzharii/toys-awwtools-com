#requires -Version 7.0

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$keyDirectory = if ($env:FLAPPY_PHOTOS_SIGNING_DIR) {
    $env:FLAPPY_PHOTOS_SIGNING_DIR
} else {
    Join-Path $HOME '.local/share/flappy-photos-signing'
}
$propertiesFile = Join-Path $keyDirectory 'release-signing.properties'
$keystoreFile = Join-Path $keyDirectory 'flappy-photos.jks'

if ((Test-Path $propertiesFile) -and (Test-Path $keystoreFile)) {
    Write-Host "Release signing is already configured: $propertiesFile"
    exit 0
}

$keytool = (Get-Command keytool -ErrorAction SilentlyContinue)?.Source
if (-not $keytool) {
    $javaHome = if ($env:JAVA_HOME) {
        $env:JAVA_HOME
    } else {
        Join-Path $HOME '.local/share/jdks/jdk-17.0.21.1+2'
    }
    $candidateName = if ($IsWindows) { 'bin/keytool.exe' } else { 'bin/keytool' }
    $candidate = Join-Path $javaHome $candidateName
    if (Test-Path $candidate) {
        $keytool = $candidate
    }
}
if (-not $keytool) {
    throw 'keytool was not found. Install JDK 17 or set JAVA_HOME.'
}

$password = $env:FLAPPY_PHOTOS_KEY_PASSWORD
if (-not $password) {
    $bytes = [byte[]]::new(24)
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $password = [Convert]::ToHexString($bytes).ToLowerInvariant()
}

New-Item -ItemType Directory -Force -Path $keyDirectory | Out-Null
& $keytool `
    -genkeypair `
    -v `
    -keystore $keystoreFile `
    -storetype PKCS12 `
    -storepass $password `
    -alias flappy-photos `
    -keyalg RSA `
    -keysize 2048 `
    -validity 10950 `
    -keypass $password `
    -dname 'CN=Flappy Photos, OU=Independent Android Release, O=Flappy Photos, C=US' `
    -noprompt

$portableKeystorePath = $keystoreFile.Replace('\', '/')
@(
    "storeFile=$portableKeystorePath"
    "storePassword=$password"
    'keyAlias=flappy-photos'
    "keyPassword=$password"
) | Set-Content -Path $propertiesFile -Encoding ascii

Write-Host 'Created signing key outside the repository.'
Write-Host 'Back up both files securely and never commit them:'
Write-Host "  $keystoreFile"
Write-Host "  $propertiesFile"

