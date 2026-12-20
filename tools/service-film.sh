#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/service-frames}
frames=($(seq 1 16) $(seq 100 136) $(seq 201 216) $(seq 300 324) $(seq 401 416) $(seq 501 525) $(seq 901 916) $(seq 601 616) $(seq 700 725) $(seq 800 818))
node tools/service.js "${frames[@]}" 1029 1109 1209
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/service-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-ServiceWing-v0.13.0.mp4}"
