#!/usr/bin/env bash
set -euo pipefail
# Explicit clock, no frame interpolation, no wall-clock capture.
# RENDER_WORKERS sets how many frames render in parallel (default 4).
work/render 0 10200 "${RENDER_WORKERS:-4}" | ffmpeg -nostdin -loglevel error -filter_threads 1 -f rawvideo -pix_fmt rgba -s 1920x1080 -framerate 60 -i - \
 -vf "format=yuv420p,ass=capture/tour.ass" -c:v libx264 -preset veryfast -threads 3 -b:v 4070k -maxrate 7050k -bufsize 9000k -g 180 -pix_fmt yuv420p -movflags +faststart -y work/film-silent.mp4
