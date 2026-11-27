#!/usr/bin/env bash
# Mirror of the published Lovable build of grabmyrate.com into this repo.
set -euo pipefail
SRC="https://grabmyrate.com"
OUT="site"
rm -rf "$OUT"; mkdir -p "$OUT/assets"
UA="Mozilla/5.0 (site-migration)"
curl -fsSL -A "$UA" "$SRC/" -o "$OUT/index.raw.html"
echo "== raw index.html"; cat "$OUT/index.raw.html"
# assets referenced by index.html
grep -oE '/assets/[A-Za-z0-9._-]+' "$OUT/index.raw.html" | sort -u > /tmp/assets.txt
# assets referenced inside JS/CSS bundles (images, fonts, lazy chunks)
for i in 1 2 3; do
  while read -r a; do
    [ -f "$OUT$a" ] || curl -fsSL -A "$UA" "$SRC$a" -o "$OUT$a"
  done < /tmp/assets.txt
  cat "$OUT"/assets/*.js "$OUT"/assets/*.css 2>/dev/null | grep -oE '/?assets/[A-Za-z0-9._-]+\.(js|css|jpg|jpeg|png|webp|svg|gif|ico|woff2?|ttf|mp4)' | sed 's#^assets#/assets#' | sort -u >> /tmp/assets.txt
  sort -u /tmp/assets.txt -o /tmp/assets.txt
done
echo "== assets"; ls -la "$OUT/assets"
# root files, only if the server returns a real file (not the SPA fallback page)
mkdir -p "$OUT/data"
for f in favicon.ico robots.txt sitemap.xml placeholder.svg og-image.png data/hawaii-starter-listings.csv; do
  if curl -fsSL -A "$UA" "$SRC/$f" -o "/tmp/$f"; then
    if head -c 200 "/tmp/$f" | grep -qi '<!doctype html'; then echo "skip $f (SPA fallback)"; else cp "/tmp/$f" "$OUT/$f"; echo "got $f"; fi
  fi
done
# social share image hosted on Lovable's storage -> keep a local copy
OG=$(grep -oE 'https://storage.googleapis.com/gpt-engineer-file-uploads/[^"]+' "$OUT/index.raw.html" | head -1 || true)
cp "$OUT/index.raw.html" "$OUT/index.html"
if [ -n "$OG" ]; then
  ext="${OG##*.}"; curl -fsSL -A "$UA" "$OG" -o "$OUT/social-image.$ext" && \
  sed -i "s#${OG}#https://grabmyrate.com/social-image.${ext}#g" "$OUT/index.html" && echo "og image saved"
fi
# drop Lovable hosting's injected analytics script
sed -i -E 's#<script[^>]*/__l5e/[^>]*></script>##g' "$OUT/index.html"
rm "$OUT/index.raw.html"
# Remove Lovable's "Edit with Lovable" badge (style, aside and its script) from the page.
python3 - "$OUT/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
s = re.sub(r'<style>\s*#lovable-badge.*?</style>\s*', '', s, flags=re.S)
s = re.sub(r'<aside\s+id="lovable-badge".*?</aside>\s*', '', s, flags=re.S)
s = re.sub(r'<script>\s*\(\(\) => \{\s*if \(window\.self !== window\.top.*?</script>\s*', '', s, flags=re.S)
open(p, "w", encoding="utf-8").write(s)
PY
grep -q lovable-badge "$OUT/index.html" && { echo "badge still present"; exit 1; } || echo "badge removed"
# every app route gets its own copy so deep links load with HTTP 200 on GitHub Pages
ROUTES=$(cat "$OUT"/assets/*.js | grep -oE 'path:"/[a-z0-9/-]+"' | sed -E 's/path:"\/(.*)"/\1/' | sort -u)
for r in $ROUTES; do mkdir -p "$OUT/$r"; cp "$OUT/index.html" "$OUT/$r/index.html"; echo "route /$r"; done
cp "$OUT/index.html" "$OUT/404.html"
touch "$OUT/.nojekyll"
echo "== final index.html"; cat "$OUT/index.html"
echo "== DNS"; for t in NS A AAAA CNAME; do echo "-- $t grabmyrate.com"; dig +short grabmyrate.com $t; done; for t in A CNAME; do echo "-- $t www"; dig +short www.grabmyrate.com $t; done
