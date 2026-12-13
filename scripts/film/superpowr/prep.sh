#!/usr/bin/env bash
# The supplied capture of the original Superpowr homepage is only 450 x 281. Upscaling it once with a
# bicubic filter keeps it smoother in the film than the browser's own scaling. Same capture, no edits.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
ffmpeg -y -v error -i "$ROOT/public/images/superpowr-landing-before.webp" -vf "scale=1800:-1:flags=bicubic" \
  -c:v libwebp -quality 96 "$ROOT/scripts/film/superpowr/before-4x.webp"
