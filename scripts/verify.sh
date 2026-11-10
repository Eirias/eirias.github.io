#!/usr/bin/env bash
# Definition of done for the portfolio (also the `vd gate` command that Deploy auf Zuruf requires on HEAD).
# Static site, so the honest checks are: JS parses, every file the deploy copies exists, the build produces dist/.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
node --check main.js
for f in index.html styles.css main.js _headers assets wrangler.jsonc package.json; do
  test -e "$f" || { echo "verify: missing $f" >&2; exit 1; }
done
grep -q '"name": "sebastianvolling-portfolio"' wrangler.jsonc
npm run build
test -s dist/index.html
test -s dist/styles.css
test -s dist/main.js
echo "verify: ok"
