// In-page overlap scanner. window._scan(label) -> { modalPoke: [...], pairs: [...] }
window._scan = function () {
  const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(pe);
  try { return scanInner(); } finally { pe.remove(); }
};
function scanInner() {
  const vis = (e) => {
    if (!e || !e.isConnected) return false;
    const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false;
    if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false;
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
    }
    return true;
  };
  const name = (e) => {
    if (!e) return '?';
    let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id;
    const cls = [...e.classList].filter((c) => !/^(on|hidden|open|active)$/.test(c)).slice(0, 3); if (cls.length) s += '.' + cls.join('.');
    const corner = e.closest && e.closest('.corner'); if (corner && corner !== e) s = corner.id + '>' + s;
    return s;
  };
  const FULL = ['#overlay', '#radialroot', '#rpsroot', '#title', '#countdown', '#coach', '#vask', '#cropper', '#rotate', '#st3host', '#lv-sheet'];
  // widget roots
  const set = new Set();
  const add = (e) => { if (vis(e)) set.add(e); };
  document.querySelectorAll('#stage > *:not(#board-area)').forEach(add);
  document.querySelectorAll('.corner .pdice, .corner .pemo, .corner .pchat, .corner .pwt, .corner .pflag, .corner .probbed, .corner .pcup, .corner .pluck, .corner .tbadge, .corner .pviewing, .corner .pmsgdot, .corner .pava, .corner .pwteq, .corner .pwtmute').forEach(add);
  document.querySelectorAll('#watchrail .wseat').forEach(add);
  document.querySelectorAll('#overlay > *, #overlay > .sheet > *, #radialwrap > *, #title > *').forEach(add);
  document.querySelectorAll('body *').forEach((e) => { const cs = getComputedStyle(e); if (cs.position === 'fixed' && !FULL.some((f) => e.matches(f)) && e.id !== 'app' && e.id !== 'watchrail') add(e); });
  const W = [...set];
  // drop widgets nested in another widget of the same corner-free kind only if identical rect
  const rect = (e) => e.getBoundingClientRect();
  const owner = (el) => { // innermost widget containing el
    let best = null; for (const w of W) if (w.contains(el) && (!best || best.contains(w))) best = w; return best;
  };
  const pairs = {};
  for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
    const a = W[i], b = W[j]; if (a.contains(b) || b.contains(a)) continue;
    const ra = rect(a), rb = rect(b);
    const L = Math.max(ra.left, rb.left, 0), R = Math.min(ra.right, rb.right, innerWidth), T = Math.max(ra.top, rb.top, 0), B = Math.min(ra.bottom, rb.bottom, innerHeight);
    if (R - L < 3 || B - T < 3) continue;
    let aTop = 0, bTop = 0, n = 0;
    for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 5; gy++) {
      const x = L + (R - L) * (gx + 0.5) / 5, y = T + (B - T) * (gy + 0.5) / 5;
      const st = document.elementsFromPoint(x, y);
      const ia = st.findIndex((e) => a.contains(e)), ib = st.findIndex((e) => b.contains(e));
      if (ia < 0 || ib < 0) continue; n++;
      if (ia >= 0 && (ib < 0 || ia < ib)) aTop++; else bTop++;
    }
    if (!n) continue;
    const area = Math.round((R - L) * (B - T));
    const top = aTop >= bTop ? a : b, under = top === a ? b : a;
    pairs[name(top) + '  OVER  ' + name(under)] = { area, box: [Math.round(L), Math.round(T), Math.round(R - L), Math.round(B - T)] };
  }
  // modal pokes: widgets drawn above an open full-screen layer
  const pokes = [];
  FULL.forEach((sel) => {
    const m = document.querySelector(sel); if (!m || !vis(m)) return;
    const mr = rect(m); if (mr.width < innerWidth * 0.9 || mr.height < innerHeight * 0.9) return;
    W.forEach((w) => {
      if (m.contains(w)) return;
      if (w.id === 'rmbar' && m.id === 'overlay' && m.classList.contains('endmode')) return;   // by design: on the end screens the pinned bar carries the vote (cup Ready, quit vote)
      const r = rect(w); const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
      const st = document.elementsFromPoint(x, y); const iw = st.findIndex((e) => w.contains(e)), im = st.findIndex((e) => m.contains(e) || e === m);
      if (iw >= 0 && (im < 0 || iw < im)) pokes.push(name(w) + '  ABOVE  ' + sel + ' [' + [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] + ']');
    });
  });
  return { pokes, pairs };
}
