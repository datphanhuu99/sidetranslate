#!/bin/sh
# Đóng gói zip để nộp Chrome Web Store
set -e
cd "$(dirname "$0")"
v=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
rm -f "sidetranslate-$v.zip"
zip -qr "sidetranslate-$v.zip" manifest.json background.js langs.js icons.js ui-theme.js popup.html popup.js options.html options.js _locales content icons fonts pdf vendor
echo "sidetranslate-$v.zip"
