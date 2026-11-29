'use strict';

// Gängets färdigspelade kuponger ur data/historik.json (src/history.js), som
// tobaksaffären läser med Historik.coupons() (Tipsligan, löpsedlarna,
// protokollet). Kuponghistoriken i Olympen (Grupparbetena) togs bort med den
// vanliga sidan 2026-11-28. Allt ligger i en funktion, som spoiler.js, så att
// inget krockar med app.js och kupong.js.

(function () {
  const H = {
    data: null,
    loading: null,
  };

  async function getJSON(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status === 404 ? 'finns inte' : `HTTP ${res.status}`);
    return res.json();
  }

  // ---------- spoilerskyddet ----------

  // Kupongen döljs om någon av dess matcher döljs (spoiler.js). Kuponger utan
  // matchid (inskrivna för hand) bedöms på sista matchens dag.
  function isHidden(c) {
    if (!window.Spoiler || !Spoiler.on()) return false;
    const known = c.rows.map((r) => (r.id ? Spoiler.hiddenId(r.id) : null)).filter((x) => x != null);
    if (known.length) return known.some(Boolean);
    return !Spoiler.isShown(`kupong:${c.id}`) && Spoiler.hidesDay(c.till || c.date);
  }

  function load() {
    if (H.loading) return H.loading;
    // Med spoilerskyddet på behövs matchernas avsparkstider först, och
    // sköldarnas index till raderna.
    H.loading = Promise.all([
      getJSON('data/historik.json'),
      window.Spoiler && Spoiler.on() ? Spoiler.matches() : null,
      window.Skoldar && Skoldar.ready,
    ]).then(([data]) => {
      H.data = data;
    });
    H.loading.catch(() => { H.loading = null; }); // nästa gång försöker igen
    return H.loading;
  }

  // De färdigspelade kupongerna (till omgångarna i kampen.js och till
  // tobaksaffären), med matchernas id i rows. Tom lista om historiken inte går att läsa.
  async function coupons() {
    try {
      await load();
    } catch {
      return [];
    }
    return H.data.coupons || [];
  }

  window.Historik = { coupons, hidden: isHidden };
})();
