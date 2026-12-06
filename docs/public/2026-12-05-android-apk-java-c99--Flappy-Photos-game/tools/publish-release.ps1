#requires -Version 7.0

param(
    [string] $AndroidHome = $env:ANDROID_HOME,
    [string] $JavaHome = $env:JAVA_HOME
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
    if (-not $AndroidHome) {
        $AndroidHome = Join-Path $HOME '.local/share/android-sdk'
    }
    if (-not $JavaHome) {
        $JavaHome = Join-Path $HOME '.local/share/jdks/jdk-17.0.21.1+2'
    }
    $env:ANDROID_HOME = $AndroidHome
    $env:ANDROID_SDK_ROOT = $AndroidHome
    $env:JAVA_HOME = $JavaHome
    $buildTools = Join-Path $AndroidHome 'build-tools/36.0.0'
    $signingDirectory = if ($env:FLAPPY_PHOTOS_SIGNING_DIR) {
        $env:FLAPPY_PHOTOS_SIGNING_DIR
    } else {
        Join-Path $HOME '.local/share/flappy-photos-signing'
    }
    $signingFile = Join-Path $signingDirectory 'release-signing.properties'
    if (-not (Test-Path $signingFile)) {
        & (Join-Path $PSScriptRoot 'create-release-key.ps1')
    }
    $env:FLAPPY_PHOTOS_SIGNING_PROPERTIES = $signingFile

    $python = (Get-Command python3 -ErrorAction SilentlyContinue)?.Source
    if (-not $python) {
        $python = (Get-Command python -ErrorAction SilentlyContinue)?.Source
    }
    if (-not $python) {
        throw 'Python 3 was not found.'
    }

    if (-not $IsWindows) {
        & (Join-Path $projectRoot 'tools/test-c.sh')
    }
    & $python (Join-Path $projectRoot 'tools/generate_sfx.py')
    & $python (Join-Path $projectRoot 'tools/generate_app_icon.py')

    $gradle = if ($IsWindows) {
        Join-Path $projectRoot 'gradlew.bat'
    } else {
        Join-Path $projectRoot 'gradlew'
    }
    & $gradle --no-configuration-cache clean assembleRelease lintRelease --rerun-tasks
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle release build failed: $LASTEXITCODE"
    }

    $releaseApk = Join-Path $projectRoot 'app/build/outputs/apk/release/app-release.apk'
    if (-not (Test-Path $releaseApk)) {
        throw "Release APK was not produced: $releaseApk"
    }
    $apksigner = Join-Path $buildTools $(if ($IsWindows) { 'apksigner.bat' } else { 'apksigner' })
    & $apksigner verify --verbose --print-certs $releaseApk

    $aapt = Join-Path $buildTools $(if ($IsWindows) { 'aapt.exe' } else { 'aapt' })
    $badging = & $aapt dump badging $releaseApk
    $versionName = [regex]::Match(
        ($badging -join "`n"),
        "versionName='([^']+)'"
    ).Groups[1].Value
    if (-not $versionName) {
        throw 'Could not read APK version.'
    }

    $publishApk = Join-Path $projectRoot "publish/apk/flappy-photos-v$versionName.apk"
    New-Item -ItemType Directory -Force -Path (Split-Path $publishApk) | Out-Null
    Copy-Item $releaseApk $publishApk -Force
    & $apksigner verify --verbose --print-certs $publishApk |
        Set-Content -Path (Join-Path $projectRoot 'publish/SIGNATURE.txt')

    $hash = (Get-FileHash $publishApk -Algorithm SHA256).Hash.ToLowerInvariant()
    $relativeApk = "apk/$(Split-Path $publishApk -Leaf)"
    "$hash  $relativeApk" |
        Set-Content -Path (Join-Path $projectRoot 'publish/CHECKSUMS.sha256')

    & $python (Join-Path $projectRoot 'tools/render_publish_page.py') `
        $publishApk `
        --version $versionName `
        --template (Join-Path $projectRoot 'publish/index.template.html') `
        --output (Join-Path $projectRoot 'publish/index.html')

    Write-Host "Publish bundle ready in $(Join-Path $projectRoot 'publish')"
    Write-Host "APK: $publishApk"
} finally {
    Pop-Location
}

