#!/bin/bash
# empaqueter.sh <app native> <sortie> : remplace le JavaScript de l'app et la signe à nouveau.
set -euo pipefail
W=$(mktemp -d); mkdir -p "$W/assets" "$W/res"
npx expo export:embed --platform android --dev false --minify true --bytecode true --entry-file node_modules/expo-router/entry.js \
  --bundle-output "$W/assets/index.android.bundle" --assets-dest "$W/res"
cp "$1" "$W/app.apk"
(cd "$W" && zip -q -d app.apk assets/index.android.bundle 'META-INF/*.RSA' 'META-INF/*.SF' 'META-INF/MANIFEST.MF' || true
 cd "$W" && zip -q -0 app.apk assets/index.android.bundle)
B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$B/zipalign" -f -p 4 "$W/app.apk" "$2"
[ -f /tmp/essai.jks ] || keytool -genkeypair -keystore /tmp/essai.jks -storepass android -keypass android -alias essai -keyalg RSA -validity 3650 -dname CN=essai
"$B/apksigner" sign --ks /tmp/essai.jks --ks-pass pass:android "$2"
ls -la "$2"
