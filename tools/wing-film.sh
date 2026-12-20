#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/wing-frames}
frames=()
for n in 5 0 1 2 3 4 6;do
 for i in $(seq 1 30);do frames+=("$((100*n+i))");done
done
node tools/wing.js "${frames[@]}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/wing-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-NorthWing-v0.10.0.mp4}"
