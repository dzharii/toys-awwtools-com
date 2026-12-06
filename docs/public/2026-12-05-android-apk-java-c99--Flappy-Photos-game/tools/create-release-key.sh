#!/usr/bin/env sh
set -eu

key_dir="${FLAPPY_PHOTOS_SIGNING_DIR:-$HOME/.local/share/flappy-photos-signing}"
properties_file="$key_dir/release-signing.properties"
keystore_file="$key_dir/flappy-photos.jks"

if [ -f "$properties_file" ] && [ -f "$keystore_file" ]; then
    printf 'Release signing is already configured: %s\n' "$properties_file"
    exit 0
fi

java_home="${JAVA_HOME:-$HOME/.local/share/jdks/jdk-17.0.21.1+2}"
keytool_bin="$(command -v keytool || true)"
if [ -z "$keytool_bin" ] && [ -x "$java_home/bin/keytool" ]; then
    keytool_bin="$java_home/bin/keytool"
fi
if [ -z "$keytool_bin" ]; then
    echo "keytool was not found. Install JDK 17 or set JAVA_HOME." >&2
    exit 1
fi

password="${FLAPPY_PHOTOS_KEY_PASSWORD:-$(openssl rand -hex 24)}"
mkdir -p "$key_dir"
"$keytool_bin" -genkeypair \
    -v \
    -keystore "$keystore_file" \
    -storetype PKCS12 \
    -storepass "$password" \
    -alias flappy-photos \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10950 \
    -keypass "$password" \
    -dname "CN=Flappy Photos, OU=Independent Android Release, O=Flappy Photos, C=US" \
    -noprompt

cat > "$properties_file" <<EOF
storeFile=$keystore_file
storePassword=$password
keyAlias=flappy-photos
keyPassword=$password
EOF
chmod 600 "$properties_file"
chmod 600 "$keystore_file"

printf 'Created signing key outside the repository.\n'
printf 'Back up both files securely and never commit them:\n'
printf '  %s\n  %s\n' "$keystore_file" "$properties_file"

