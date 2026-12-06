#!/usr/bin/env sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$project_dir"

signing_dir="${FLAPPY_PHOTOS_SIGNING_DIR:-$HOME/.local/share/flappy-photos-signing}"
signing_file="$signing_dir/release-signing.properties"
sdkmanager="${ANDROID_HOME:-$HOME/.local/share/android-sdk}"
build_tools="$sdkmanager/build-tools/36.0.0"

export JAVA_HOME="${JAVA_HOME:-$HOME/.local/share/jdks/jdk-17.0.21.1+2}"
export ANDROID_HOME="$sdkmanager"
export ANDROID_SDK_ROOT="$sdkmanager"

if [ ! -f "$signing_file" ]; then
    ./tools/create-release-key.sh
fi
export FLAPPY_PHOTOS_SIGNING_PROPERTIES="$signing_file"

./tools/test-c.sh
python3 tools/generate_sfx.py
python3 tools/generate_app_icon.py
./gradlew --no-configuration-cache clean assembleRelease lintRelease --rerun-tasks

release_apk="app/build/outputs/apk/release/app-release.apk"
if [ ! -f "$release_apk" ]; then
    echo "Release APK was not produced: $release_apk" >&2
    exit 1
fi

"$build_tools/apksigner" verify --verbose --print-certs "$release_apk"

version_name=$("$build_tools/aapt" dump badging "$release_apk" \
    | sed -n "s/.*versionName='\\([^']*\\)'.*/\\1/p" \
    | head -1)
test -n "$version_name"

publish_apk="publish/apk/flappy-photos-v$version_name.apk"
mkdir -p "publish/apk"
cp "$release_apk" "$publish_apk"
"$build_tools/apksigner" verify --verbose --print-certs "$publish_apk" \
    > "publish/SIGNATURE.txt"

(
    cd publish
    sha256sum "apk/$(basename "$publish_apk")" > "CHECKSUMS.sha256"
)
python3 tools/render_publish_page.py \
    "$publish_apk" \
    --version "$version_name" \
    --template publish/index.template.html \
    --output publish/index.html

printf 'Publish bundle ready in %s/publish\n' "$project_dir"
printf 'APK: %s\n' "$publish_apk"

