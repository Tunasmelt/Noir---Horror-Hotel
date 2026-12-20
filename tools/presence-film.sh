#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/frames}
frames=($(seq 0 51) $(seq 100 134) $(seq 300 342) $(seq 200 230) $(seq 400 423))
node tools/presence.js "${frames[@]}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/presence-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Presence-v0.9.5.mp4}"
