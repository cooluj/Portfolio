#!/usr/bin/env bash
# Extra PainSights stills for the film, exported from the team's Figma prototype
# (file 3qsWtlluXq8KKnCkaAjHPk) with the Figma MCP get_screenshot tool at 1x:
#   89:1971   "Ujjawal Agrawal"          patient profile, scan required
#   194:1221  "Ujjawal Patient Report "  the full report for the same sample patient
# Together with painsights-step-01-queue, painsights-step-04-scan-ready and painsights-scan
# they follow one sample patient (the one flagged Scan required in the queue) through the flow.
# Same trim as scripts/film/figma-stills.sh (6px dark export border). Never overwrites.
#
# Usage: bash scripts/film/painsights/stills.sh <profile.png> <report.png>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="$ROOT/public/images"
conv() {
  local src="$1" name="$2" dest="$OUT/$2.webp"
  if [ -e "$dest" ]; then echo "skip (exists) $dest"; return; fi
  ffmpeg -nostdin -v error -n -i "$src" -vf "crop=iw-12:ih-12:6:6,format=rgb24" -c:v libwebp -quality 86 -compression_level 6 "$dest"
  echo "$name.webp $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$dest") $(( $(stat -c %s "$dest") / 1024 ))KB"
}
conv "${1:?profile png}" painsights-step-11-profile-scan-required
conv "${2:?report png}" painsights-step-12-report-flagged-patient

# painsights-scan.webp is a capture of the prototype on a laptop screen, so it carries the
# laptop's camera notch and rounded screen corners. The film copy paints those device pixels
# with the header's own white; nothing of the prototype UI is touched.
if [ ! -e "$OUT/painsights-scan-film.webp" ]; then
  ffmpeg -nostdin -v error -n -i "$OUT/painsights-scan.webp" -vf "format=rgb24,\
drawbox=x=418:y=0:w=118:h=22:color=white:t=fill,drawbox=x=0:y=0:w=12:h=12:color=white:t=fill,\
drawbox=x=942:y=0:w=12:h=12:color=white:t=fill,drawbox=x=0:y=604:w=12:h=12:color=white:t=fill,\
drawbox=x=942:y=604:w=12:h=12:color=white:t=fill" -c:v libwebp -quality 92 -compression_level 6 "$OUT/painsights-scan-film.webp"
  echo "painsights-scan-film.webp"
fi
