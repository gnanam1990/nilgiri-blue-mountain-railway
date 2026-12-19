#!/usr/bin/env bash
# Pull stills from the encoded movie. Frame positions refer to the 60 Hz edit.
set -euo pipefail
mkdir -p screenshots
# Master, window waves, rack engine, waterfall, tunnel mouth, tea stall,
# viaduct, pluckers, Coonoor, Lovedale, pines, lake.
frames=(333 1140 2040 3030 3918 4392 5400 6048 7044 7932 8640 9792)
expr=""
for frame in "${frames[@]}"; do
  expr+="${expr:++}eq(n,$frame)"
done
ffmpeg -threads 3 -nostdin -v error -y -i video/nilgiri-walkthrough.mp4 \
  -filter_threads 2 -vf "select='$expr',scale=640:360:flags=lanczos,tile=3x4:padding=4:margin=4:color=0x0a1715" \
  -frames:v 1 -q:v 2 -pix_fmt yuvj444p screenshots/walkthrough.jpg
