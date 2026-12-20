#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/house-frames}
frames=($(seq 1 30) $(seq 101 125) $(seq 300 323) $(seq 400 428) $(seq 500 523) $(seq 600 631) $(seq 1301 1350) $(seq 1201 1230))
node tools/house.js "${frames[@]}" 200 708 800 812 900 925 1015 1100
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/house-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Reception-v0.11.0.mp4}"
