#!/bin/sh
# Copies qthos.co (~/Sites/qthos.co) into public/portfolio, served at quenifer.com/portfolio/.
# Everything on qthos.co uses relative paths, so the copy works as is. The dashboards read
# data.json from qthos.co itself, so their numbers stay current between syncs.
# Run after qthos.co changes (npm run portfolio), then commit and push.
set -e
SRC="${QTHOS_DIR:-$HOME/Sites/qthos.co}"
DEST="$(dirname "$0")/../public/portfolio"
rsync -a --delete --exclude .git --exclude .DS_Store --exclude CNAME --exclude .gitignore --exclude .nojekyll --exclude tools "$SRC/" "$DEST/"
sed -i '' 's|fetch("data.json"|fetch("https://qthos.co/data.json"|' "$DEST/dash.js"
grep -l 'data.json' "$DEST"/*.js
