#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/frames}
frames=($(seq 41 72) $(seq 1304 1335) $(seq 1503 1532) $(seq 829 876) $(seq 911 954) $(seq 1410 1473))
node tools/review.js "${frames[@]}"
dir=$(mktemp -d)
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/audio-review.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 20 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Interactions-v0.9.4.mp4}"
rm -r "$dir"
