#!/bin/bash
# jeu.sh <app> <dossier> : règle le jeu en horizontal, lance une partie de Tuiles puis de Glisse, et capture l'écran.
set -uo pipefail
APK=$1; OUT=$2
. "$(dirname "$0")/commun.sh"
photo() { adb exec-out screencap -p > "$OUT/$1.png"; }

partie() { # niveau
  adb shell am force-stop $APP; adb logcat -c
  adb shell am start -W -a android.intent.action.VIEW -d "ghosthands:///game/370?level=$1" $APP > /dev/null
  sleep 20; toucher Horizontal; sleep 1; photo "$1-menu"
  toucher 'Play [^"]*'
  sleep 4; photo "$1-depart"
  local taille l h; taille=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); h=${taille%x*}; l=${taille#*x}
  for i in $(seq 0 23); do adb shell input tap $((l * (2 * (i % 4) + 1) / 8)) $((h * 85 / 100)); done
  photo "$1-partie"
  adb shell dumpsys window displays | grep -m1 -oE 'rotation=?[ A-Z_0-9]+'
  adb shell input tap $((l * 98 / 1000)) $((h * 9 / 100)); sleep 2; photo "$1-pause"
  adb logcat -d > "$OUT/$1.log"
  echo "== $1"; grep -E "ReactNativeJS|AndroidRuntime|RNSkia" "$OUT/$1.log" | sort | uniq -c | sort -rn | head -15
}

partie normal
partie slide
