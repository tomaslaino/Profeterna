foto () {
	JS="import('/__f.js?'+Date.now()).then(m=>m.default('$2',$3)).catch(e=>'FEL '+e.stack)" $N foto.mjs "http://127.0.0.1:$(cat port)/?rum-gym&rum-t=25&rum-gym-prov&gymvy=$4&rum-gym-skuld=http://127.0.0.1:$(cat port)/lskuld" ut/$1.png ${=5} 'document.body.dataset.gymKlar' 2>&1 | tail -3 | cut -c1-500
}
