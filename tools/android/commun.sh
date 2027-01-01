#!/bin/bash
# commun.sh : attend l'émulateur, installe $APK, et touche un élément par son texte (expression régulière).
APP=fr.chapote.ghosthands; mkdir -p "$OUT"
command -v adb > /dev/null || { echo 'adb introuvable'; exit 1; }
for i in $(seq 1 80); do
  [ "$(timeout 5 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break
  pgrep -f 'avd essai' > /dev/null || { echo 'émulateur arrêté'; exit 1; }
  [ "$i" = 80 ] && { echo 'émulateur trop lent'; exit 1; }
  sleep 3
done
adb install -r "$APK"

toucher() {
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null
  local xy
  xy=$(adb exec-out cat /sdcard/ui.xml | grep -oP "(text|content-desc)=\"$1\"[^>]*bounds=\"\K[^\"]+" | head -1 | tr '[],' '   ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}')
  echo "toucher $1 : $xy"; [ -n "$xy" ] && adb shell input tap $xy
}
