#!/usr/bin/env bash
# Converts Figma frame exports (PNG, 1x, from the Figma MCP get_screenshot tool)
# into WebP stills under public/images/. Never overwrites an existing image.
#
# Usage: bash scripts/film/figma-stills.sh <dir-with-pngs>
#
# Sources (Figma file key / node id):
#   PainSights  3qsWtlluXq8KKnCkaAjHPk  page 0:1
#   Clubly      ZAqhUvfYxK0JKNhODPMkQF  page 0:1 "Designs"
#   Superpowr   dxNiYoSRwlY6UXc0Yl064c  page 38:1244 "High Fidelity Prototype"
#
# Each line: <source png> | <output name> | <ffmpeg crop or "none">
# PainSights frames carry a thin dark frame border in the export, trimmed by 6px
# (the add-patient overlay frame also has a 10px dark strip at the bottom).
set -euo pipefail

SRC="${1:?pass the directory holding the PNG exports}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/public/images"
TRIM="iw-12:ih-12:6:6"

MAP=$(cat <<'EOF'
painsights-01-queue.png|painsights-step-01-queue|TRIM
painsights-02-add-patient.png|painsights-step-02-add-patient|iw-12:ih-16:6:6
painsights-03-profile.png|painsights-step-03-profile|TRIM
painsights-04-scan-ready.png|painsights-step-04-scan-ready|TRIM
painsights-05-scan-complete.png|painsights-step-05-scan-complete|TRIM
painsights-viz-69-27.png|painsights-step-06-pain-map|TRIM
painsights-viz-72-33.png|painsights-step-07-anatomy-view|TRIM
painsights-report-194-27.png|painsights-step-08-report|TRIM
painsights-sensors-79-969.png|painsights-step-09-sensor-map|none
painsights-device-22-46.png|painsights-step-10-sensor-channels|none
clubly-home-4-29.png|clubly-step-01-home|none
clubly-directory-132-159.png|clubly-step-02-directory|none
clubly-survey1-131-147.png|clubly-step-03-survey-interests|none
clubly-survey-goals-154-622.png|clubly-step-04-survey-goals|none
clubly-survey-meeting-343-3238.png|clubly-step-05-survey-meeting|none
clubly-results-203-873.png|clubly-step-06-matches|none
clubly-club-197-1771.png|clubly-step-07-club-profile|none
clubly-calendar-63-616.png|clubly-step-08-calendar|none
clubly-session-307-1542.png|clubly-step-09-info-session|none
sp-home-52-1411.png|superpowr-concept-01-home|none
sp-home-52-1411.png|superpowr-concept-02-home-hero|1440:856:0:0
sp-home-52-1411.png|superpowr-concept-03-home-audiences|1440:788:0:1491
sp-home-52-1411.png|superpowr-concept-04-home-process|1440:632:0:2279
sp-home-52-1411.png|superpowr-concept-05-home-final-cta|1440:635:0:4276
sp-employers-52-1484.png|superpowr-concept-06-employers|none
sp-seekers-52-1531.png|superpowr-concept-07-job-seekers|none
sp-how-52-1587.png|superpowr-concept-08-how-it-works|none
sp-waitlist-53-380.png|superpowr-concept-09-waitlist|none
sp-assessment-55-390.png|superpowr-concept-10-start-assessment|none
EOF
)

while IFS='|' read -r src name crop; do
  [ -z "$src" ] && continue
  dest="$OUT/$name.webp"
  if [ -e "$dest" ]; then echo "skip (exists) $dest"; continue; fi
  [ "$crop" = "TRIM" ] && crop="$TRIM"
  vf="format=rgb24"
  [ "$crop" != "none" ] && vf="crop=$crop,$vf"
  ffmpeg -nostdin -v error -n -i "$SRC/$src" -vf "$vf" -c:v libwebp -quality 82 -compression_level 6 "$dest"
  dims=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$dest")
  echo "$name.webp $dims $(( $(stat -c %s "$dest") / 1024 ))KB"
done <<< "$MAP"
