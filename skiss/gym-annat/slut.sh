cd /private/tmp/claude-503/s/573305842584/scratchpad; P=$(cat port); N=/opt/homebrew/bin/node
en() { JS="import('/__f.js?'+Date.now()).then(m=>m.default('$1')).catch(e=>'FEL '+e.stack)" $N foto.mjs "http://127.0.0.1:$P/?rum-gym&rum-t=25&rum-gym-prov" ut/$1.png 1440 760 1.5 'document.body.dataset.gymKlar' 2>&1 | tail -3; }
en a & en b & wait; en d & en c & wait
cp ut/*.png pub/ut/
ark() { $N foto.mjs "http://127.0.0.1:$P/ark.html#$1" ut/ark-$1.png $2 832 1.25 2>&1 | tail -1; }
ark a 1790 & ark b 1420 & wait; ark c 1420 & ark d 1420 & wait
