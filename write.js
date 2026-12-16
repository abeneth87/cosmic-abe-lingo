/* Cosmic Abe Lingo: handwriting practice for Japanese.
 * Japanese stroke data: KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, http://kanjivg.tagaini.net (strokes.json, 109 x 109 units).
 *
 *   Writer.load()                 fetch the stroke data once (a promise)
 *   Writer.has(ch)                is there stroke data for this character?
 *   Writer.mount(el, ch, opt)     draw box in el. opt: {guide: true|false, onStroke(ok, i, n), onDone(misses)}
 *                                 returns {demo(), reset(), destroy()}
 * You draw each stroke in order. A stroke close enough to the right one snaps into place;
 * otherwise the right stroke flashes as a hint.
 */
(function(){
'use strict';
let DATA = null, loading = null;
const U = 109;
function load(){
  if (DATA) return Promise.resolve(DATA);
  if (!loading) loading = fetch('strokes.json').then(r => r.json()).then(d => (DATA = d)).catch(() => (DATA = {}));
  return loading;
}
const has = ch => !!(DATA && DATA[ch]);

// sample an SVG path into n points (in 109-unit space) with the browser's own path maths
const NS = 'http://www.w3.org/2000/svg';
let svg = null;
const sampleCache = new Map();
function sample(d, n){
  const key = n + '|' + d;
  if (sampleCache.has(key)) return sampleCache.get(key);
  if (!svg){ svg = document.createElementNS(NS, 'svg'); svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); document.body.appendChild(svg); }
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p);
  const L = p.getTotalLength(), pts = [];
  for (let i = 0; i < n; i++){ const q = p.getPointAtLength(L * i / (n - 1)); pts.push([q.x, q.y]); }
  p.remove();
  const out = {pts, len: L};
  sampleCache.set(key, out);
  return out;
}
function resample(pts, n){
  if (pts.length < 2) return Array.from({length: n}, () => pts[0] || [0, 0]);
  const seg = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = seg[seg.length - 1] || 1, out = [];
  let j = 1;
  for (let i = 0; i < n; i++){
    const t = L * i / (n - 1);
    while (j < seg.length - 1 && seg[j] < t) j++;
    const a = pts[j - 1], b = pts[j], k = (t - seg[j - 1]) / ((seg[j] - seg[j - 1]) || 1);
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  return out;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// how well does a drawn stroke match the expected one? (lower is better)
function score(drawn, d){
  const N = 24, exp = sample(d, N), got = resample(drawn, N);
  let s = 0; for (let i = 0; i < N; i++) s += dist(exp.pts[i], got[i]);
  const mean = s / N;
  const lenDrawn = drawn.reduce((a, p, i) => i ? a + dist(p, drawn[i - 1]) : 0, 0);
  return {mean, start: dist(exp.pts[0], got[0]), end: dist(exp.pts[N - 1], got[N - 1]), ratio: lenDrawn / Math.max(1, exp.len), len: exp.len};
}
function accept(sc){
  const short = sc.len < 18;              // little ticks and dots are judged a bit differently
  const tol = short ? 15 : 17;
  return sc.mean < tol && sc.start < (short ? 18 : 24) && sc.end < (short ? 20 : 26) && sc.ratio > (short ? .25 : .45) && sc.ratio < 2.4;
}

function mount(el, ch, opt = {}){
  const strokes = (DATA && DATA[ch]) || [];
  const wrap = document.createElement('div'); wrap.className = 'wbox';
  const cv = document.createElement('canvas'); cv.className = 'wcanvas';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Writing box for ' + ch + '. Draw each stroke in order with your finger or mouse.');
  wrap.appendChild(cv); el.appendChild(wrap);
  const ctx = cv.getContext('2d');
  let done = 0, misses = 0, missHere = 0, cur = null, hint = null, demo = null, dead = false, size = 300;
  const css = getComputedStyle(document.documentElement);
  const C = {ink: '#ffffff', guide: 'rgba(255,255,255,.14)', grid: 'rgba(120,140,220,.35)', pen: '#00b0f0', hint: '#ffc21a', box: '#0e1540'};

  function fit(){
    const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    size = Math.max(160, Math.round(r.width));
    cv.width = cv.height = Math.round(size * dpr);
    cv.style.width = cv.style.height = size + 'px';
    ctx.setTransform(dpr * size / U, 0, 0, dpr * size / U, 0, 0);
    draw();
  }
  const pathOf = d => new Path2D(d);
  function line(pts, color, w){
    if (pts.length < 2) return;
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
  }
  function draw(){
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
    ctx.fillStyle = C.box; ctx.fillRect(0, 0, U, U);
    // practice-paper guide lines
    ctx.strokeStyle = C.grid; ctx.lineWidth = .6; ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath(); ctx.moveTo(U / 2, 0); ctx.lineTo(U / 2, U); ctx.moveTo(0, U / 2); ctx.lineTo(U, U / 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (opt.guide !== false){ ctx.strokeStyle = C.guide; ctx.lineWidth = 6; strokes.forEach(d => ctx.stroke(pathOf(d))); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    for (let i = 0; i < done; i++) ctx.stroke(pathOf(strokes[i]));
    if (demo){
      for (let i = 0; i < demo.i; i++){ ctx.strokeStyle = C.hint; ctx.lineWidth = 5; ctx.stroke(pathOf(strokes[i])); }
      const s = sample(strokes[demo.i], 60).pts; line(s.slice(0, Math.max(2, Math.round(demo.t * 60))), C.hint, 5);
      // stroke numbers at each start point
      ctx.font = 'bold 7px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i <= demo.i; i++){ const p = sample(strokes[i], 2).pts[0]; ctx.fillStyle = '#ff7a59'; ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(i + 1, p[0], p[1] + .3); }
    }
    if (hint){
      ctx.globalAlpha = hint.a; ctx.strokeStyle = C.hint; ctx.lineWidth = 5; ctx.stroke(pathOf(strokes[done]));
      const p = sample(strokes[done], 2).pts[0]; ctx.fillStyle = C.hint; ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (cur) line(cur, C.pen, 4.5);
  }
  function showHint(){
    const t0 = performance.now();
    hint = {a: 1};
    const step = now => { if (dead || !hint) return; const k = (now - t0) / 1300; hint.a = k < 1 ? 1 - k * k : 0; draw(); if (k < 1) requestAnimationFrame(step); else { hint = null; draw(); } };
    requestAnimationFrame(step);
  }
  function runDemo(from = 0){
    if (!strokes.length) return;
    let i = from, t0 = performance.now();
    demo = {i, t: 0};
    const step = now => {
      if (dead || !demo) return;
      const len = sample(strokes[i], 2).len, dur = 250 + len * 9;
      demo.i = i; demo.t = Math.min(1, (now - t0) / dur); draw();
      if (demo.t >= 1){ i++; t0 = now + 180; if (i >= strokes.length){ setTimeout(() => { demo = null; draw(); }, 900); return; } }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const toU = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * U, (e.clientY - r.top) / r.height * U]; };
  cv.addEventListener('pointerdown', e => {
    if (done >= strokes.length) return;
    demo = null; hint = null;
    cv.setPointerCapture(e.pointerId); cur = [toU(e)]; draw(); e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) cur.push(toU(ev));
    draw();
  });
  const end = () => {
    if (!cur) return;
    const pts = cur; cur = null;
    const sc = score(pts, strokes[done]);
    const tiny = pts.length < 3 && sc.len > 12;
    if (!tiny && accept(sc)){
      done++; missHere = 0; draw();
      opt.onStroke && opt.onStroke(true, done, strokes.length);
      if (done >= strokes.length) opt.onDone && opt.onDone(misses);
    } else {
      misses++; missHere++; draw(); showHint();
      opt.onStroke && opt.onStroke(false, done, strokes.length, missHere);
    }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', () => { cur = null; draw(); });
  cv.style.touchAction = 'none';
  const ro = new ResizeObserver(fit); ro.observe(wrap);
  fit();
  return {
    demo: () => runDemo(0),
    reset: () => { done = 0; misses = 0; missHere = 0; demo = null; hint = null; draw(); opt.onStroke && opt.onStroke(true, 0, strokes.length); },
    hint: showHint,
    strokes: strokes.length,
    destroy: () => { dead = true; ro.disconnect(); wrap.remove(); }
  };
}
/* ---------- shape mode (for scripts with no stroke-order data, like Malayalam) ----------
 * The letter is drawn from the font as a faint guide. You draw it however you like, then press Check:
 * your ink is lined up with the letter and compared, pixel by pixel.
 *   Writer.mountGlyph(el, ch, {font, guide, onDone(misses), onMiss(misses)}) -> {check(), demo(), reset(), destroy()}
 */
const fontReady = {};
function loadFont(font, sample){
  if (!fontReady[font]) fontReady[font] = (document.fonts ? document.fonts.load('80px "' + font + '"', sample || 'അअ').catch(() => {}) : Promise.resolve());
  return fontReady[font];
}
function glyphBox(ch, font){
  // measure the letter so it can be centred and sized to fill the box
  const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d');
  g.font = '100px "' + font + '"';
  const m = g.measureText(ch);
  const w = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width), h = (m.actualBoundingBoxAscent || 70) + (m.actualBoundingBoxDescent || 20);
  const k = Math.min(78 / Math.max(1, w), 78 / Math.max(1, h));   // px per 100px font, to fill 78 of 109 units
  const size = 100 * k;
  const x = U / 2 - ((m.actualBoundingBoxRight || m.width) - (m.actualBoundingBoxLeft || 0)) / 2 * k;
  const y = U / 2 + ((m.actualBoundingBoxAscent || 70) - (m.actualBoundingBoxDescent || 20)) / 2 * k;
  return {size, x, y};
}
function mask(draw, N){
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.scale(N / U, N / U); g.fillStyle = g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round';
  draw(g);
  const d = g.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) out[i] = d[i * 4 + 3] > 60 ? 1 : 0;
  return out;
}
function bbox(m, N){
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y * N + x]){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : {x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1};
}
function mountGlyph(el, ch, opt = {}){
  const font = opt.font || 'sans-serif';
  const wrap = document.createElement('div'); wrap.className = 'wbox';
  const cv = document.createElement('canvas'); cv.className = 'wcanvas';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Writing box for ' + ch + '. Draw the letter with your finger or mouse, then press Check.');
  wrap.appendChild(cv); el.appendChild(wrap);
  const ctx = cv.getContext('2d');
  let strokes = [], cur = null, misses = 0, flash = null, dead = false, gb = null, passed = false;
  const C = {ink: '#00b0f0', done: '#ffffff', guide: 'rgba(255,255,255,.16)', grid: 'rgba(120,140,220,.35)', hint: '#ffc21a', box: '#0e1540'};
  const text = (g, color) => { g.font = gb.size + 'px "' + font + '"'; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(ch, gb.x, gb.y); };
  function fit(){
    const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), size = Math.max(160, Math.round(r.width));
    cv.width = cv.height = Math.round(size * dpr); cv.style.width = cv.style.height = size + 'px';
    ctx.setTransform(dpr * size / U, 0, 0, dpr * size / U, 0, 0); draw();
  }
  function line(pts, color, w){ if (pts.length < 2){ if (pts.length){ ctx.fillStyle = color; ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], w / 2, 0, 7); ctx.fill(); } return; } ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke(); }
  function draw(){
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
    ctx.fillStyle = C.box; ctx.fillRect(0, 0, U, U);
    ctx.strokeStyle = C.grid; ctx.lineWidth = .6; ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath(); ctx.moveTo(U / 2, 0); ctx.lineTo(U / 2, U); ctx.moveTo(0, U / 2); ctx.lineTo(U, U / 2); ctx.stroke(); ctx.setLineDash([]);
    if (!gb) return;
    if (opt.guide !== false) text(ctx, C.guide);
    if (flash){ ctx.globalAlpha = flash.a; text(ctx, C.hint); ctx.globalAlpha = 1; }
    for (const s of strokes) line(s, passed ? C.done : C.ink, 5);
    if (cur) line(cur, C.ink, 5);
  }
  function showGlyph(ms = 1500){
    const t0 = performance.now(); flash = {a: 1};
    const step = now => { if (dead || !flash) return; const k = (now - t0) / ms; flash.a = k < .6 ? 1 : Math.max(0, 1 - (k - .6) / .4); draw(); if (k < 1) requestAnimationFrame(step); else { flash = null; draw(); } };
    requestAnimationFrame(step);
  }
  function check(){
    if (!gb || !strokes.length) return {ok: false, empty: true};
    const N = 96;
    const G = mask(g => text(g, '#000'), N);
    const P = mask(g => { g.lineWidth = 8; for (const s of strokes){ if (s.length === 1){ g.beginPath(); g.arc(s[0][0], s[0][1], 4, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(s[0][0], s[0][1]); for (const p of s) g.lineTo(p[0], p[1]); g.stroke(); } } }, N);
    const bg = bbox(G, N), bp = bbox(P, N);
    if (!bg || !bp) return {ok: false};
    // line the drawing up with the letter (same centre, same size), so it can be a little off and still count
    const k = Math.min(bg.w / bp.w, bg.h / bp.h, 2.2);
    const cxp = (bp.x0 + bp.x1) / 2, cyp = (bp.y0 + bp.y1) / 2, cxg = (bg.x0 + bg.x1) / 2, cyg = (bg.y0 + bg.y1) / 2;
    const A = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (P[y * N + x]){
      const X = Math.round(cxg + (x - cxp) * k), Y = Math.round(cyg + (y - cyp) * k);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++){ const xx = X + dx, yy = Y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N) A[yy * N + xx] = 1; }
    }
    // a thicker copy of the letter, to forgive wobbly lines
    const Gd = new Uint8Array(N * N), R = 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (G[y * N + x])
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++){ const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N && dx * dx + dy * dy <= R * R) Gd[yy * N + xx] = 1; }
    const Ad = new Uint8Array(N * N), R2 = 3;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (A[y * N + x])
      for (let dy = -R2; dy <= R2; dy++) for (let dx = -R2; dx <= R2; dx++){ const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N) Ad[yy * N + xx] = 1; }
    let g = 0, gHit = 0, a = 0, aHit = 0;
    for (let i = 0; i < N * N; i++){ if (G[i]){ g++; if (Ad[i]) gHit++; } if (A[i]){ a++; if (Gd[i]) aHit++; } }
    const cover = gHit / Math.max(1, g), neat = aHit / Math.max(1, a);
    const ok = cover > .72 && neat > .72;
    return {ok, cover, neat};
  }
  const toU = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * U, (e.clientY - r.top) / r.height * U]; };
  cv.addEventListener('pointerdown', e => { if (passed) return; flash = null; cv.setPointerCapture(e.pointerId); cur = [toU(e)]; draw(); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of evs) cur.push(toU(ev)); draw(); });
  const end = () => { if (!cur) return; strokes.push(cur); cur = null; draw(); opt.onInk && opt.onInk(strokes.length); };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', () => { cur = null; draw(); });
  cv.style.touchAction = 'none';
  const ro = new ResizeObserver(fit); ro.observe(wrap);
  loadFont(font).then(() => { if (dead) return; gb = glyphBox(ch, font); fit(); });
  fit();
  return {
    check(){
      const r = check();
      if (r.empty) return r;
      if (r.ok){ passed = true; draw(); opt.onDone && opt.onDone(misses); }
      else { misses++; showGlyph(); opt.onMiss && opt.onMiss(misses, r); }
      return r;
    },
    demo: () => showGlyph(1800),
    undo(){ if (!passed && strokes.length){ strokes.pop(); draw(); } },
    reset(){ strokes = []; passed = false; misses = 0; draw(); },
    strokes: 0,
    glyph: true,
    destroy(){ dead = true; ro.disconnect(); wrap.remove(); }
  };
}
window.Writer = {load, has, mount, mountGlyph, loadFont, glyphBox};
})();
