#!/usr/bin/env bash
# Run after every edit: gives index.html a fresh ?v= so browsers reload, and syntax-checks every file.
cd "$(dirname "$0")/.." || exit 1
sed -i -E "s#(js/[a-z]+\.js|style\.css)(\?v=[0-9]+)?\"#\1?v=$(date +%s)\"#" index.html
bad=0; for f in js/*.js; do node --check "$f" || bad=1; done; exit $bad
