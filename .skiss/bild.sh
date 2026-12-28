#!/bin/zsh
# bild.sh namn bredd höjd
S=/private/tmp/claude-503/s/547617227228/scratchpad
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=${4:-1.5} --user-data-dir=$S/chrome-$1 --window-size=$2,$3 --virtual-time-budget=6000 --screenshot=$S/$1.png "http://localhost:4997/$1.html" >/dev/null 2>&1
