#!/usr/bin/env bash
# Re-renders the share preview (assets/og.png) and iPhone icon (assets/apple-touch-icon.png).
cd "$(dirname "$0")"
C="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot="$(cygpath -w "$PWD/../assets/og.png")" "file:///$(cygpath -m "$PWD/og.html")" 2>/dev/null
"$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 --screenshot="$(cygpath -w "$PWD/../assets/apple-touch-icon.png")" "file:///$(cygpath -m "$PWD/icon.html")" 2>/dev/null
