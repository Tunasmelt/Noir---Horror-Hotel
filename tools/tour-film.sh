#!/usr/bin/env bash
set -eu
export FRAMES=${FRAMES:-previews/tour-frames}
frames=(); for j in {0..18}; do for i in {3..12};do frames+=($((100*j+i)));done;done
node tools/tour.js "${frames[@]}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
j=0
for i in "${frames[@]}";do
 cp "$FRAMES/$(printf '%03d' "$i").jpg" "$dir/$(printf '%03d' "$j").jpg"
 j=$((j+1))
done
node tools/tour-audio.js >"$dir/mix.pcm"
ffmpeg -v error -y -framerate 10 -i "$dir/%03d.jpg" -f s16le -ar 24000 -ac 1 -i "$dir/mix.pcm" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags faststart "${OUT:-previews/NOIR-Hotel-v0.16.0.mp4}"
