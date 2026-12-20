#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/frames}
interactions=($(seq 41 70) $(seq 1304 1335) $(seq 826 879) $(seq 911 957))
rooms=($(seq 500 521) $(seq 600 621) $(seq 700 737))
node tools/review.js "${interactions[@]}"
node tools/presence.js "${rooms[@]}"
frames=($(seq 500 521) $(seq 41 70) $(seq 1304 1335) $(seq 826 879) $(seq 600 621) $(seq 911 957) $(seq 700 737))
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/handling-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Handling-v0.9.6.mp4}"
