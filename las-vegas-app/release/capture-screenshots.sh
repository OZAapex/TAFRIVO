#!/usr/bin/env bash
set -euo pipefail
# Run strictly on a macOS simulator after an unsigned production build.
APP_PATH=${1:?Usage: capture-screenshots.sh /path/to/LASVEGAS.app output-directory}
OUT=${2:?Missing output directory}
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
PROJECT="$(cd "$(dirname "$0")/.." && pwd)"
DEVICE="$(xcrun simctl list devices available -j | python3 -c 'import json,sys
devices=[p for runtime, group in json.load(sys.stdin)["devices"].items() if "iOS" in runtime for p in group if p.get("isAvailable")]
preferred=["iPhone 17 Pro","iPhone 16 Pro","iPhone 15 Pro","iPhone 17","iPhone 16"]
for name in preferred:
    for d in devices:
        if d["name"]==name:
            print(d["udid"]);sys.exit(0)
raise SystemExit("No suitable Dynamic Island iPhone simulator installed")')"
xcrun simctl boot "$DEVICE" || true
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl status_bar "$DEVICE" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100
xcrun simctl install "$DEVICE" "$APP_PATH"
for lang in ar he en; do
  mkdir -p "$OUT/$lang"
  RESULT="$OUT/maestro-$lang"
  maestro --device "$DEVICE" test --test-output-dir="$RESULT" -e LOCALE="$lang" "$PROJECT/.maestro/store-screenshots.yaml"
  for name in 00-categories 01-menu 02-favorites 03-customize 04-cart; do
    source="$(find "$RESULT" -type f -name "$name.png" -print -quit)"
    if [ -z "$source" ]; then echo "Missing expected $lang/$name screenshot"; exit 1; fi
    cp "$source" "$OUT/$lang/$name.png"
  done
done
# App Store does not accept alpha. JPEG is accepted, so losslessly preserve dimensions
# and convert the source screen captures to high quality RGB JPEG if needed.
for img in "$OUT"/{ar,he,en}/*.png; do
  [ -e "$img" ] || continue
  size="$(sips -g pixelWidth -g pixelHeight "$img" | awk '/pixelWidth/{w=$2}/pixelHeight/{h=$2}END{print w"x"h}')"
  case "$size" in 1179x2556|1206x2622|1290x2796|1320x2868|1260x2736) ;; *) echo "Unexpected screenshot dimensions: $size ($img)"; exit 1;; esac
  if sips -g hasAlpha "$img" | grep -q 'hasAlpha: yes'; then
    sips -s format jpeg -s formatOptions best "$img" --out "${img%.png}.jpg" >/dev/null
    rm "$img"
  fi
done
echo "Capture complete; inspect each native screenshot before App Store upload."
