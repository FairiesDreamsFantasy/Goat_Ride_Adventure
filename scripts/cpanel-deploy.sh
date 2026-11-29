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

file_bytes() {
  wc -c < "$1" | tr -d '[:space:]'
}

has_verified_bundle() {
  dir="$1"
  [ -s "$dir/index.html" ] &&
  [ -s "$dir/Assets/index.html" ] &&
  [ -s "$dir/Assets/JS/index.js" ] &&
  [ -s "$dir/Assets/JS/vendor.js" ] &&
  [ -s "$dir/Assets/JS/index.html" ] &&
  [ -s "$dir/Assets/CSS/style.css" ] &&
  [ -s "$dir/Assets/CSS/index.html" ] &&
  [ "$(file_bytes "$dir/index.html")" -ge 500 ] &&
  [ "$(file_bytes "$dir/Assets/index.html")" -ge 200 ] &&
  [ "$(file_bytes "$dir/Assets/JS/index.js")" -ge 100000 ] &&
  [ "$(file_bytes "$dir/Assets/JS/vendor.js")" -ge 50000 ] &&
  [ "$(file_bytes "$dir/Assets/JS/index.html")" -ge 200 ] &&
  [ "$(file_bytes "$dir/Assets/CSS/style.css")" -ge 10000 ] &&
  [ "$(file_bytes "$dir/Assets/CSS/index.html")" -ge 200 ] &&
  grep -q "./Assets/JS/index.js" "$dir/index.html" &&
  grep -q "./Assets/CSS/style.css" "$dir/index.html" &&
  grep -q "<title>Goat Ride Adventure</title>" "$dir/index.html" &&
  grep -Eq '<meta[^>]*name="keywords"[^>]*content="Goat, Ride, Adventure"' "$dir/index.html" &&
  ! grep -q 'name="keywords"' "$dir/Assets/index.html" &&
  ! grep -q 'name="keywords"' "$dir/Assets/JS/index.html" &&
  ! grep -q 'name="keywords"' "$dir/Assets/CSS/index.html"
}

SRC=""
CWD_DIR="$(pwd)"
if has_verified_bundle "$REPOPATH/dist"; then
  SRC="$REPOPATH/dist"
elif has_verified_bundle "$REPOPATH/public/Goat_Ride_Adventure"; then
  SRC="$REPOPATH/public/Goat_Ride_Adventure"
elif has_verified_bundle "$REPOPATH"; then
  SRC="$REPOPATH"
elif [ "$REPOPATH" = "$CWD_DIR" ] && has_verified_bundle "./dist"; then
  SRC="./dist"
elif [ "$REPOPATH" = "$CWD_DIR" ] && has_verified_bundle "./public/Goat_Ride_Adventure"; then
  SRC="./public/Goat_Ride_Adventure"
elif [ "$REPOPATH" = "$CWD_DIR" ] && has_verified_bundle "."; then
  SRC="."
elif [ -f "$REPOPATH/package.json" ] && command -v npm >/dev/null 2>&1; then
  (
    cd "$REPOPATH"
    if [ -f package-lock.json ]; then
      npm ci --prefer-offline || npm ci --ignore-scripts --prefer-offline || npm install --no-package-lock --no-audit --no-fund
    else
      npm install --no-package-lock --no-audit --no-fund
    fi
    npm run build
  )
  if has_verified_bundle "$REPOPATH/dist"; then
    SRC="$REPOPATH/dist"
  fi
fi

if [ -z "$SRC" ] || ! has_verified_bundle "$SRC"; then
  echo "ABORTING_CPANEL_DEPLOY_NO_VERIFIED_PRODUCTION_BUNDLE" >&2
  exit 1
fi

/bin/mkdir -p "$DEPLOYPATH" "$DEPLOYPATH/Assets"

if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete \
    --exclude="agents.md" \
    --exclude="AGENTS.md" \
    --exclude=".integrity.json" \
    "$SRC/Assets/" "$DEPLOYPATH/Assets/"
  rsync -a "$SRC/index.html" "$DEPLOYPATH/index.html"
else
  STAGE_ASSETS="$DEPLOYPATH/.Assets.staging.$$"
  STAGE_HTML="$DEPLOYPATH/.index.html.staging.$$"
  rm -rf "$STAGE_ASSETS" "$STAGE_HTML"
  cp -af "$SRC/Assets" "$STAGE_ASSETS"
  cp -af "$SRC/index.html" "$STAGE_HTML"
  rm -rf "$DEPLOYPATH/Assets"
  mv "$STAGE_ASSETS" "$DEPLOYPATH/Assets"
  mv -f "$STAGE_HTML" "$DEPLOYPATH/index.html"
fi

if [ -s "$REPOPATH/README.md" ]; then
  cp -af "$REPOPATH/README.md" "$DEPLOYPATH/README.md"
elif [ -s "README.md" ]; then
  cp -af "README.md" "$DEPLOYPATH/README.md"
fi

has_verified_bundle "$DEPLOYPATH"
echo "CPANEL_DEPLOY_VERIFIED_SOURCE=$SRC"
echo "CPANEL_DEPLOY_TARGET=$DEPLOYPATH"
