#!/bin/bash
# alla sex bilderna samtidigt
cd "$(dirname "$0")"; N=/opt/homebrew/opt/node@22/bin/node; P=$(cat port)
for v in a b c; do $N foto.mjs "http://localhost:$P/gym.html?v=$v" $v-dator.png 1440 740 ${1:-1} > $v-d.log 2>&1 & $N foto.mjs "http://localhost:$P/gym.html?v=$v" $v-tel.png 412 860 ${2:-1.5} > $v-t.log 2>&1 & done; wait; cat ?-d.log ?-t.log
