#!/usr/bin/env bash
set -euo pipefail
mkdir -p video
ffmpeg -nostdin -loglevel error -i work/film-silent.mp4 -i work/nilgiri.m4a -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart -metadata title="Nilgiri: The Blue Mountain Railway" -y video/nilgiri-walkthrough.mp4
