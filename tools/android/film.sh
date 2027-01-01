#!/bin/bash
# film.sh <app> <dossier> : ouvre la fenêtre « Bravo » avec puis sans animations du système, et la filme.
set -uo pipefail
APK=$1; OUT=$2
. "$(dirname "$0")/commun.sh"
adb shell settings put secure immersive_mode_confirmations confirmed

essai() { # nom, texte à toucher
  adb shell am force-stop $APP; adb logcat -c
  adb shell am start -W -a android.intent.action.VIEW -d ghosthands:///joined $APP > /dev/null
  adb shell "screenrecord --size 720x1600 --time-limit 30 /sdcard/$1.mp4" &
  local rec=$!
  for i in 1 2 3 4; do
    sleep 4; adb exec-out screencap -p > "$OUT/$1-$i.png"
    if [ -n "${2:-}" ] && [ "$i" = 1 ]; then toucher "$2"; fi
  done
  wait $rec; adb exec-out screencap -p > "$OUT/$1-fin.png"
  adb pull -q "/sdcard/$1.mp4" "$OUT/$1.mp4"
  adb logcat -d > "$OUT/$1.log"
  echo "== $1"; grep -E "FILM|ReactNativeJS|AndroidRuntime|RNSkia|Buffer not|HardwareBuffer" "$OUT/$1.log" | sort | uniq -c | sort -rn | head -25
}

essai normal
# Filmer l'écran occupe l'émulateur : la cadence se mesure sans.
adb shell am force-stop $APP; adb logcat -c
adb shell am start -a android.intent.action.VIEW -d ghosthands:///joined $APP > /dev/null
sleep 20; echo '== cadence'; adb logcat -d | grep FILM
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell settings put global window_animation_scale 0
adb shell cmd battery unplug; adb shell cmd power set-mode 1
essai economie 'Watch the film'
adb shell dumpsys media.metrics | grep -i "codec" | tail -5
