#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/guest-frames}
frames=($(seq 1 16) $(seq 101 116) $(seq 801 816) $(seq 201 216) $(seq 400 425) $(seq 901 916) $(seq 301 316) $(seq 500 525) $(seq 600 634))
node tools/guest.js "${frames[@]}" 1012 1112
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/guest-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-GuestWing-v0.12.0.mp4}"
