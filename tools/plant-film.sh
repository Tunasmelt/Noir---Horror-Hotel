#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/plant-frames}
frames=($(seq 1 16) $(seq 101 122) $(seq 201 218) $(seq 301 318) $(seq 401 420) $(seq 501 518) $(seq 600 626) $(seq 700 720) $(seq 801 814))
node tools/plant.js "${frames[@]}" 910 1010 1110
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/plant-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Basement-v0.14.0.mp4}"
