#!/bin/sh
set -eu
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
for path in models/*.pipe; do
  name=$(basename "$path" .pipe)
  "${BOB:-bob}" eval --scene --out "$temp/$name.glb" "$path"
  node_modules/.bin/gltfpack -i "$temp/$name.glb" -cc -o "assets/$name.glb"
done
