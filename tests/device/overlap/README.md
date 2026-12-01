# Overlap audit (2026-12-01)

Renders ~57 in-game states (sheets, end screen, cup, rematch, radial, trays, popovers, placing, trading, robber,
spectating, 3-6 players, long names, notch, zoom, live video, watchers) at five phone sizes and reports, per screen:
- `pokes`: widgets painted ABOVE an open full-screen layer (#overlay, #radialroot, #countdown...). Should be empty.
- `pairs`: widget pairs whose boxes intersect, with which one is on top (candidates: many are intended, check the PNG).

Run (from this folder):
1. `./make-page.sh` (builds `prototype/_a.html`; delete it afterwards)
2. serve `prototype/` on 8766: `cd ../../../prototype && python3 -m http.server 8766`
3. `node run.js se,s,m,pm,px [scenario-regex]` (viewports: se 568x320, s 667x375, m 844x390, pm 932x430, px 915x412)
   Screens and `results-*.json` land in `./out` (or `$OUT`). The scanner forces pointer-events on while it hit-tests,
   so click-through layers count. Findings and the fix plan: `OVERLAP-AUDIT.md` in the repo root.
