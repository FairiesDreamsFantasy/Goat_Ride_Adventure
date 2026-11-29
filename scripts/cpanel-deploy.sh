#!/bin/sh
set -eu

REPOPATH="${1:-/home/fairiesd/repositories/Goat_Ride_Adventure}"
DEPLOYPATH="${2:-/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure}"

# Include common cPanel / CloudLinux NodeJS / nvm paths if Node is installed outside default shell PATH
for candidate in \
  /opt/cpanel/ea-nodejs*/bin \
  /opt/alt/alt-nodejs*/root/usr/bin \
  "$HOME"/nodevenv/*/*/bin \
  "$HOME"/.nvm/versions/node/*/bin \
  "$HOME"/.volta/bin \
  /usr/local/bin; do
  if [ -d "$candidate" ]; then
    PATH="$candidate:$PATH"
  fi
done
export PATH

has_verified_bundle() {
  dir="$1"
  [ -s "$dir/index.html" ] &&
  [ -s "$dir/Assets/index.html" ] &&
  [ -s "$dir/Assets/JS/index.js" ] &&
  [ -s "$dir/Assets/JS/index.html" ] &&
  [ -s "$dir/Assets/CSS/style.css" ] &&
  [ -s "$dir/Assets/CSS/index.html" ] &&
  grep -q "Assets/JS/index.js" "$dir/index.html" &&
  grep -q "<title>Goat Ride Adventure</title>" "$dir/index.html" &&
  grep -q 'content="Goat, Ride, Adventure"' "$dir/index.html"
}

SRC=""
if has_verified_bundle "$REPOPATH/dist"; then
  SRC="$REPOPATH/dist"
elif has_verified_bundle "$REPOPATH"; then
  SRC="$REPOPATH"
elif has_verified_bundle "./dist"; then
  SRC="./dist"
elif has_verified_bundle "."; then
  SRC="."
elif [ -f "$REPOPATH/package.json" ] && command -v npm >/dev/null 2>&1; then
  (
    cd "$REPOPATH"
    if [ -f package-lock.json ]; then
      npm ci --prefer-offline || npm install --no-audit --no-fund
    else
      npm install --no-audit --no-fund
    fi
    npm run build
  )
  if has_verified_bundle "$REPOPATH/dist"; then
    SRC="$REPOPATH/dist"
  fi
elif [ -f "package.json" ] && command -v npm >/dev/null 2>&1; then
  if [ -f package-lock.json ]; then
    npm ci --prefer-offline || npm install --no-audit --no-fund
  else
    npm install --no-audit --no-fund
  fi
  npm run build
  if has_verified_bundle "./dist"; then
    SRC="./dist"
  fi
fi

if [ -z "$SRC" ] || ! has_verified_bundle "$SRC"; then
  echo "ABORTING_CPANEL_DEPLOY_NO_VERIFIED_PRODUCTION_BUNDLE" >&2
  exit 1
fi

/bin/mkdir -p "$DEPLOYPATH"

if command -v rsync >/dev/null 2>&1; then
  rsync -a \
    --exclude=".git/" \
    --exclude=".github/" \
    --exclude=".cpanel.yml" \
    --exclude=".htaccess" \
    --exclude=".well-known/" \
    --exclude="cgi-bin/" \
    --exclude="scripts/" \
    --exclude="dist/" \
    --exclude="src/" \
    --exclude="public/" \
    --exclude="node_modules/" \
    --exclude="agents.md" \
    --exclude="AGENTS.md" \
    --exclude=".integrity.json" \
    "$SRC/index.html" "$SRC/Assets" "$DEPLOYPATH/"
else
  rm -rf "$DEPLOYPATH/Assets"
  cp -af "$SRC/Assets" "$DEPLOYPATH/Assets"
  cp -af "$SRC/index.html" "$DEPLOYPATH/index.html"
fi

if [ -s "$REPOPATH/README.md" ]; then
  cp -af "$REPOPATH/README.md" "$DEPLOYPATH/README.md"
elif [ -s "README.md" ]; then
  cp -af "README.md" "$DEPLOYPATH/README.md"
fi

test -s "$DEPLOYPATH/index.html"
test -s "$DEPLOYPATH/Assets/index.html"
test -s "$DEPLOYPATH/Assets/JS/index.js"
test -s "$DEPLOYPATH/Assets/JS/index.html"
test -s "$DEPLOYPATH/Assets/CSS/style.css"
test -s "$DEPLOYPATH/Assets/CSS/index.html"
grep -q "Assets/JS/index.js" "$DEPLOYPATH/index.html"
