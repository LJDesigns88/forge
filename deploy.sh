#!/bin/bash
# Deploy Forge to its live site.
#
# First time only: this opens your browser so you can log in to Netlify (free,
# no card). After that it just works, and the URL never changes - your home
# screen icon keeps pointing at the same place and picks up every update.
#
#   bash deploy.sh
#
set -e
cd "$(dirname "$0")"

echo "Building..."
rm -rf dist
mkdir -p dist
cp index.html manifest.json sw.js dist/
cp -R css js assets dist/
# the .v1 files are the previous versions kept as backups - never shipped
rm -f dist/css/*.v1.css dist/js/*.v1.js dist/sw.v1.js

COUNT=$(find dist -type f | wc -l | tr -d ' ')
echo "Built $COUNT files."

echo "Deploying..."
npx --yes netlify-cli deploy --dir=dist --prod

echo
echo "Done. Open that URL on your phone, then Share -> Add to Home Screen."
