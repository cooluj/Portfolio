#!/usr/bin/env bash
# The supplied capture of the original Superpowr homepage is only 450 x 281. Upscaling it once with a
# bicubic filter keeps it smoother in the film than the browser's own scaling. Same capture, no edits.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
ffmpeg -y -v error -i "$ROOT/public/images/superpowr-landing-before.webp" -vf "scale=1800:-1:flags=bicubic" \
  -c:v libwebp -quality 96 "$ROOT/scripts/film/superpowr/before-4x.webp"

# The loop's light and dark homepage captures carry the capturing machine's own mouse pointer in mid-page (about
# x 805 to 818, y 411 to 429). The loop draws its own pointer, so that one is painted out with ffmpeg's delogo
# filter, which fills the small box from its surroundings. Nothing else in the captures is touched.
for n in landing-after dark; do
  ffmpeg -y -v error -i "$ROOT/public/images/superpowr-$n.webp" -vf "delogo=x=803:y=409:w=18:h=23" \
    -c:v libwebp -lossless 1 "$ROOT/scripts/film/superpowr/$n-clean.webp"
done
