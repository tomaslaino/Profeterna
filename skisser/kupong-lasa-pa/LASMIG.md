# Läsa på om matchen från kupongen i handen (2026-12-27)

Fyra förslag, ritade ovanpå den riktiga kupongen på bladet (en match i taget), alltid på matchen man har framme:
A Sida vid sida, B Sakerna i affären, C Under kupongen, D Klippen.

- `skiss.css` + `skiss.js`: `__forslag('a'|'b'|'c'|'d', telefon)`, och `a2`…`d2` = framme i telefonen.
- `las.mjs`: sparar datorns och tidningens html för matchen (används som innehåll i skisserna).
- `rumbild.mjs`: bilden av rummet som B klipper datorn och tidningen ur.
- `skissa.mjs` fotograferar, `ark.mjs` lägger ihop. Körs i en kopia av `.testversion/` med `cdp.mjs` ur
  scripts/hasse och en mapp `skiss/` som servern lämnar ut under `/__skiss/`.
