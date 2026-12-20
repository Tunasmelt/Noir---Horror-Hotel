#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/encounter-frames}
frames=($(seq 0 30) $(seq 200 230) $(seq 100 130) $(seq 300 330) $(seq 400 455) $(seq 500 555) $(seq 600 633))
node tools/encounter.js "${frames[@]}" 718 726 816 825
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/encounter-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Encounter-v0.9.8.mp4}"
