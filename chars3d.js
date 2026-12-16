/* Cosmic Abe Lingo: the 3D planet friends.
 * The planet characters are the same models as in the Cosmic Abe & Friends 3D storybook (built in code with three.js),
 * and Abe is his own rigged character package (abe/abe-character.js). Needs window.THREE.
 *
 *   Chars3D.Stage(el)          one live, animated view; stage.show(['abe','moon']) puts characters in it
 *   stage.mood('happy'|'sad'|'talk'|'wave'|'dance'|'cheer')   play a reaction
 *   Chars3D.still(keys, w, h)  render a picture and return a data URL
 */
(function(){
'use strict';
const THREE = window.THREE;
if (!THREE) return;

/* ---------- helpers (as in the storybook) ---------- */
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color, roughness: .75, metalness: 0}, o));
const basic = (color, o = {}) => new THREE.MeshBasicMaterial(Object.assign({color}, o));

/* ---------- planet skins ---------- */
function blob(g, x, y, r, n, R, col){ g.fillStyle = col; for (let i = 0; i < n; i++){ g.beginPath(); g.arc(x + (R()-.5)*r*1.6, y + (R()-.5)*r, r*(.35 + R()*.5), 0, 7); g.fill(); } }
const SKINS = {};
function skin(kind){
  if (SKINS[kind]) return SKINS[kind];
  const R = rng(kind.length * 977 + kind.charCodeAt(0));
  return SKINS[kind] = canvasTex(512, 256, (g, W, H) => {
    const fill = c => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
    const spots = (n, cols, rmin, rmax) => { for (let i = 0; i < n; i++){ g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(R()*W, H*.12 + R()*H*.76, rmin + R()*(rmax-rmin), (rmin + R()*(rmax-rmin))*.8, 0, 0, 7); g.fill(); } };
    const bands = cols => { const n = cols.length; for (let i = 0; i < 18; i++){ g.fillStyle = cols[i % n]; const y = i * H / 18; g.fillRect(0, y, W, H/18 + 1); } };
    switch (kind){
      case 'moon': fill('#a9b8bf'); spots(26, ['#8b9ca5','#9aabb3','#7f9099'], 10, 34); spots(14, ['#c2cfd4'], 4, 10); break;
      case 'earth': fill('#3a8bd4');
        for (const [x, y, r] of [[.12,.35,40],[.28,.62,34],[.52,.38,46],[.6,.7,30],[.8,.45,38],[.9,.3,22]]) blob(g, x*W, y*H, r, 9, R, '#62b545');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 14); g.fillRect(0, H-14, W, 14);
        g.globalAlpha = .85; spots(10, ['#ffffff'], 8, 20); g.globalAlpha = 1; break;
      case 'mercury': fill('#f2b65a'); spots(30, ['#dc8f38','#e9a24a','#c97a2a'], 6, 22); g.strokeStyle = '#fbd08a'; g.lineWidth = 2; for (let i = 0; i < 12; i++){ g.beginPath(); g.arc(R()*W, R()*H, 6 + R()*12, 0, 7); g.stroke(); } break;
      case 'venus': fill('#e7ae3b'); g.strokeStyle = '#f6d06c'; g.lineWidth = 12; for (let i = 0; i < 9; i++){ g.beginPath(); const y = 20 + i * 28; g.moveTo(0, y); g.bezierCurveTo(W*.3, y - 30, W*.6, y + 30, W, y); g.stroke(); } break;
      case 'mars': fill('#e0502e'); spots(26, ['#b9381f','#c8442a','#f06a42'], 6, 26); g.fillStyle = '#fff3ea'; g.fillRect(0, 0, W, 12); break;
      case 'jupiter': bands(['#f3b77a','#d9773a','#f7d2a0','#c9602e','#eea46a','#fbe2bd']); g.fillStyle = '#c8402a'; g.beginPath(); g.ellipse(W*.33, H*.64, 34, 18, 0, 0, 7); g.fill(); g.fillStyle = '#e46a46'; g.beginPath(); g.ellipse(W*.33, H*.64, 22, 10, 0, 0, 7); g.fill(); break;
      case 'saturn': bands(['#f4d58a','#e7b85f','#f9e3ac','#dcaa55']); break;
      case 'uranus': fill('#90d3df'); g.fillStyle = '#a7e0e8'; for (let i = 0; i < 6; i++) g.fillRect(0, 30 + i*36, W, 10); break;
      case 'neptune': fill('#5a8ee2'); g.fillStyle = '#3f6cc6'; g.fillRect(0, H*.55, W, 26); g.strokeStyle = '#e6f0ff'; g.lineWidth = 4; for (let i = 0; i < 7; i++){ g.beginPath(); const x = R()*W, y = R()*H; g.moveTo(x, y); g.lineTo(x + 40, y + 2); g.stroke(); } break;
      case 'pluto': fill('#c99f78'); spots(12, ['#8a5a3a','#7a4e30'], 16, 40); g.fillStyle = '#f5dfc4';
        { const x = W*.25, y = H*.66, s = 26; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s*1.6, y - s*.2, x - s*.7, y - s*1.3, x, y - s*.45); g.bezierCurveTo(x + s*.7, y - s*1.3, x + s*1.6, y - s*.2, x, y + s); g.fill(); } break;
      case 'sun': fill('#ffcf3a'); spots(40, ['#ffb52e','#ffe15a','#ffa726'], 6, 22); break;
    }
  });
}
const glowTex = (inner, outer) => canvasTex(128, 128, (g, W) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
let SHADOW = null;

/* ---------- characters (same specs as the storybook) ---------- */
const SPEC = {
  moon:    {r:.36, skin:'moon', limb:'#8fa3ad', spin:0},
  earth:   {r:.52, skin:'earth', limb:'#3f7fc4', spin:.6},
  mercury: {r:.34, skin:'mercury', limb:'#e08a2e', spin:.1, bandaid:true},
  venus:   {r:.5, skin:'venus', limb:'#d4782a', spin:-.35, glow:'rgba(255,226,120,.75)', lids:true},
  mars:    {r:.44, skin:'mars', limb:'#c9361f', spin:.55, rover:true, lids:true, grump:true},
  jupiter: {r:1.7, skin:'jupiter', limb:'#d9662b', spin:1.1},
  saturn:  {r:1.35, skin:'saturn', limb:'#e0a443', spin:.9, ring:'flat'},
  uranus:  {r:1.0, skin:'uranus', limb:'#5d9aa8', roll:.7, ring:'tall'},
  neptune: {r:1.0, skin:'neptune', limb:'#6f9fd6', spin:.7, shiver:true, scarf:true},
  pluto:   {r:.27, skin:'pluto', limb:'#d9b48f', spin:0},
  sun:     {r:2.1, skin:'sun', sun:true}
};

function makeFace(S, r, root){
  const face = new THREE.Group(); root.add(face);
  const eyeR = r * (r > 1 ? .15 : .2);
  const white = basic('#ffffff'), black = basic('#121212');
  const eyes = [];
  for (const sx of [-1, 1]){
    const e = new THREE.Group();
    e.position.set(sx * r * .34, r * .14, r * .9);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 20, 14), white); sc.scale.z = .55; e.add(sc);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(eyeR * .55, 16, 12), black); pu.position.z = eyeR * .32; pu.scale.z = .5; e.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(eyeR * .17, 8, 6), white); hl.position.set(eyeR * .18, eyeR * .2, eyeR * .62); e.add(hl);
    if (S.lids){ const lid = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.06, 20, 10, 0, Math.PI * 2, 0, Math.PI * .42), mat(S.limb)); lid.rotation.x = .25; lid.scale.z = .62; e.add(lid); }
    face.add(e); eyes.push(e);
  }
  let mouth;
  if (S.grump){ mouth = new THREE.Mesh(new THREE.BoxGeometry(r * .26, r * .045, r * .04), black); }
  else { mouth = new THREE.Mesh(new THREE.TorusGeometry(r * .13, r * .03, 8, 20, Math.PI), black); mouth.rotation.z = Math.PI; }
  mouth.position.set(0, -r * .2, r * .96); face.add(mouth);
  const blush = basic('#ff8fa0', {transparent: true, opacity: .55});
  for (const sx of [-1, 1]){ const b = new THREE.Mesh(new THREE.CircleGeometry(r * .09, 16), blush); b.position.set(sx * r * .55, -r * .08, r * .84); b.rotation.y = sx * .55; face.add(b); }
  return {face, eyes, mouth};
}
function glasses(w, frame){
  const g = new THREE.Group();
  const lens = new THREE.MeshStandardMaterial({color: '#1d2333', roughness: .15, metalness: .4, transparent: true, opacity: .9});
  const fr = basic(frame || '#30363f');
  for (const sx of [-1, 1]){
    const l = new THREE.Mesh(new THREE.CylinderGeometry(w * .23, w * .2, w * .03, 24), lens); l.rotation.x = Math.PI / 2; l.scale.z = .8; l.position.x = sx * w * .26; g.add(l);
    const f = new THREE.Mesh(new THREE.TorusGeometry(w * .225, w * .022, 6, 24), fr); f.scale.y = .82; f.position.set(sx * w * .26, 0, w * .02); g.add(f);
  }
  const br = new THREE.Mesh(new THREE.BoxGeometry(w * .12, w * .03, w * .03), fr); br.position.y = w * .05; g.add(br);
  return g;
}
function limbs(S, root, r, legLen){
  const lm = mat(S.limb);
  const legs = [];
  const lr = .06 + r * .035;
  for (const sx of [-1, 1]){
    const hip = new THREE.Group(); hip.position.set(sx * Math.min(r * .32, .45), legLen, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(lr, legLen - lr * 2, 4, 8), lm); leg.position.y = -legLen / 2; hip.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(lr * 1.35, 10, 8), lm); foot.scale.set(1, .6, 1.4); foot.position.set(0, -legLen + lr * .5, lr * .5); hip.add(foot);
    root.add(hip); legs.push(hip);
  }
  const arms = [];
  const al = .25 + r * .22, ar = .045 + r * .03;
  for (const sx of [-1, 1]){
    const sh = new THREE.Group(); sh.position.set(sx * r * .9, legLen + r * .75, 0); sh.rotation.z = sx * .5;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(ar, al, 4, 8), lm); arm.position.y = -al / 2; sh.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(ar * 1.5, 10, 8), lm); hand.position.y = -al - ar * .5; sh.add(hand);
    root.add(sh); arms.push(sh);
  }
  return {legs, arms};
}

function makePlanet(key){
  const S = SPEC[key], r = S.r;
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const c = {key, S, root, inner, talk: 0, jump: 0, wave: 0, sad: 0, cheer: 0, blinkT: 1 + Math.random() * 3, phase: Math.random() * 6};
  const legLen = S.sun ? 0 : .32 + r * .16;
  const cy = S.sun ? r + .2 : legLen + r * .88;
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), S.sun ? new THREE.MeshStandardMaterial({map: skin('sun'), emissive: '#ffb000', emissiveIntensity: .75, roughness: 1}) : new THREE.MeshStandardMaterial({map: skin(S.skin), roughness: .85}));
  const bodyPivot = new THREE.Group(); bodyPivot.position.y = cy; inner.add(bodyPivot); bodyPivot.add(body);
  if (!S.sun) Object.assign(c, limbs(S, inner, r, legLen));
  const head = new THREE.Group(); head.position.y = cy; inner.add(head);
  Object.assign(c, makeFace(S, r, head));
  c.body = body; c.head = head; c.cy = cy; c.size = r;
  let top = cy + r, half = r * 1.05;
  if (S.glow){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(S.glow, 'rgba(255,220,120,0)'), depthWrite: false, transparent: true})); sp.scale.setScalar(r * 3.4); sp.position.y = cy; inner.add(sp); }
  if (S.bandaid){
    const bm = mat('#f5c3a6'), pad = mat('#e6a07e');
    for (const [x, y, rz] of [[-.45, .45, .5], [.5, -.05, -.6], [.05, .62, .1], [-.35, -.42, -.3]]){
      const b = new THREE.Group(); const z = Math.sqrt(Math.max(.05, 1 - x*x - y*y)) * r;
      b.position.set(x * r, y * r, z); b.lookAt(x * r * 2, y * r * 2, z * 2); b.rotateZ(rz);
      b.add(new THREE.Mesh(new THREE.BoxGeometry(r * .42, r * .13, r * .03), bm));
      b.add(new THREE.Mesh(new THREE.BoxGeometry(r * .13, r * .135, r * .035), pad));
      head.add(b);
    }
  }
  if (S.rover){
    const rv = new THREE.Group(); const s = r * .22;
    const bodyM = mat('#d7d9de', {metalness: .3}), dark = mat('#3a3d44');
    const box = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s * .5, s), bodyM); box.position.y = s * .55; rv.add(box);
    for (const x of [-.6, 0, .6]) for (const z of [-.55, .55]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(s * .22, s * .22, s * .15, 10), dark); w.rotation.x = Math.PI / 2; w.position.set(x * s, s * .22, z * s); rv.add(w); }
    const mast = new THREE.Mesh(new THREE.BoxGeometry(s * .1, s * .8, s * .1), bodyM); mast.position.set(s * .5, s * 1.1, 0); rv.add(mast);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(s * .35, s * .2, s * .2), dark); cam.position.set(s * .5, s * 1.5, 0); rv.add(cam);
    rv.position.set(r * .1, r * .96, 0); rv.rotation.z = -.15; head.add(rv); c.rover = rv; top += s * 1.6;
  }
  if (S.ring){
    const rg = new THREE.Group(); rg.position.y = cy; inner.add(rg);
    const m1 = new THREE.MeshStandardMaterial({color: S.ring === 'flat' ? '#e8c27a' : '#dfeff2', side: THREE.DoubleSide, transparent: true, opacity: .9, roughness: .7});
    const m2 = new THREE.MeshStandardMaterial({color: S.ring === 'flat' ? '#c99a52' : '#b8d8de', side: THREE.DoubleSide, transparent: true, opacity: .85, roughness: .7});
    const a = new THREE.Mesh(new THREE.RingGeometry(r * 1.3, r * 1.68, 64), m1), b = new THREE.Mesh(new THREE.RingGeometry(r * 1.74, r * 2.05, 64), m2);
    rg.add(a, b);
    if (S.ring === 'flat'){ rg.rotation.x = -Math.PI / 2 + .38; rg.rotation.y = .12; half = r * 2.05; }
    else { a.geometry = new THREE.RingGeometry(r * 1.35, r * 1.5, 64); b.geometry = new THREE.RingGeometry(r * 1.55, r * 1.62, 64); rg.rotation.y = Math.PI / 2 - .35; rg.rotation.z = .1; top = cy + r * 1.62; half = r * 1.1; }
  }
  if (S.scarf){
    const sm = mat('#e8484f'), st = mat('#ffffff');
    const sc = new THREE.Mesh(new THREE.TorusGeometry(r * .62, r * .14, 10, 28), sm); sc.rotation.x = Math.PI / 2; sc.position.y = cy - r * .72; inner.add(sc);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(r * .22, r * .6, r * .08), sm); tail.position.set(r * .32, cy - r * 1.0, r * .62); tail.rotation.z = .15; inner.add(tail);
    for (let i = 0; i < 3; i++){ const s = new THREE.Mesh(new THREE.BoxGeometry(r * .23, r * .05, r * .09), st); s.position.set(r * .32 + i * .002, cy - r * (.85 + i * .14), r * .63); s.rotation.z = .15; inner.add(s); }
  }
  if (S.sun){
    const rays = new THREE.Group(); rays.position.y = cy; inner.add(rays); c.rays = rays;
    const rm = new THREE.MeshStandardMaterial({color: '#ffc21a', emissive: '#ff9f00', emissiveIntensity: .7});
    for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; const k = new THREE.Mesh(new THREE.ConeGeometry(r * .2, r * (i % 2 ? .55 : .8), 8), rm); k.position.set(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, -r * .25); k.rotation.z = a - Math.PI / 2; rays.add(k); }
    const gl = glasses(r * 1.15, '#1aa7e8'); gl.position.set(0, r * .15, r * .98); head.add(gl);
    top = cy + r * 1.95; half = r * 1.95;
  }
  if (!S.sun){
    SHADOW = SHADOW || glowTex('rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({map: SHADOW, transparent: true, depthWrite: false}));
    sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.scale.setScalar(r * 1.1); root.add(sh);
  }
  c.bounds = {bottom: S.sun ? cy - r * 1.95 : 0, top, half: Math.max(half, r * .9 + (.25 + r * .22) * .6)};
  return c;
}

/* ---------- Abe, from his own character package ---------- */
const ABE_K = 2.05 / 1.55;
const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : '';
let HEAD = null, readyP = null;
function headTex(){
  if (HEAD) return HEAD;
  const L = new THREE.TextureLoader(), t = {};
  readyP = Promise.all(['front', 'back'].map(k => new Promise(res => {
    t[k] = L.load(BASE + 'abe/abe_cardboard_' + k + '.jpg', res, undefined, res);
    t[k].colorSpace = THREE.SRGBColorSpace; t[k].anisotropy = 8;
  })));
  return HEAD = t;
}
const ready = () => { headTex(); return readyP; };
function makeAbe(){
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const c = {key: 'abe', S: {boy: true}, root, inner, talk: 0, jump: 0, wave: 0, sad: 0, cheer: 0, phase: 0, size: .5};
  const abe = window.AbeCharacter.createAbe({outfit: 'regular', shadows: false, animation: 'idle', headHeight: -.032});
  abe.object.scale.setScalar(ABE_K); inner.add(abe.object);
  // share one copy of the head photos between every Abe on the page
  const ht = headTex();
  abe.object.traverse(o => { const m = o.userData && o.userData.materials; if (o.userData && o.userData.cardboardHead && m){ if (m.front.map && m.front.map !== ht.front) m.front.map.dispose(); if (m.back.map && m.back.map !== ht.back) m.back.map.dispose(); m.front.map = ht.front; m.back.map = ht.back; m.front.needsUpdate = m.back.needsUpdate = true; } });
  c.rig = abe; c.cur = 'idle'; c.forced = null;
  c.play = (id, secs) => { const a = window.AbeCharacter.getAnimation(id); c.forced = {id, t: secs != null ? secs : a ? a.dur : 2}; };
  SHADOW = SHADOW || glowTex('rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({map: SHADOW, transparent: true, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.scale.setScalar(.45); root.add(sh);
  c.bounds = {bottom: 0, top: 2.15, half: .55};
  return c;
}
function make(key){ return key === 'abe' ? makeAbe() : makePlanet(key); }

/* ---------- animation ---------- */
function tick(c, t, dt){
  const S = c.S;
  if (c.rig){
    let id = 'idle';
    if (c.forced && c.forced.t > 0){ c.forced.t -= dt; id = c.forced.id; }
    else if (c.talk > 0){ c.talk -= dt; id = 'happy'; }
    if (id !== c.cur){ c.rig.play(id, {fade: .25, restart: true}); c.cur = id; }
    c.rig.update(dt);
    return;
  }
  c.phase += dt * 6;
  const happy = c.cheer > 0;
  if (c.cheer > 0) c.cheer -= dt;
  if (c.arms) c.arms.forEach((a, i) => {
    const sx = i ? 1 : -1;
    let z = sx * .5;
    if (happy) z = sx * (2.4 + Math.sin(t * 16 + i) * .3);                       // both arms up, wiggling
    else if (i === 1 && c.wave > 0) z += (2.3 + Math.sin(t * 14) * .35) * Math.min(1, c.wave * 3);
    else if (c.sad > 0) z = sx * .15;
    a.rotation.z += (z - a.rotation.z) * Math.min(1, dt * 14);
    a.rotation.x = 0;
  });
  if (c.wave > 0) c.wave -= dt;
  const bob = Math.sin(t * 2.2 + c.phase * .05) * .04;
  const talk = c.talk > 0 ? Math.sin(t * 22) : 0;
  if (c.talk > 0) c.talk -= dt;
  if (c.jump > 0) c.jump -= dt * 1.6;
  const jy = c.jump > 0 ? Math.sin(Math.max(0, c.jump) * Math.PI) * (.18 + c.size * .12) : 0;
  c.inner.position.y = bob + jy;
  const sq = 1 + talk * .035;
  c.inner.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  if (c.mouth){
    const o = c.talk > 0 ? .6 + Math.abs(talk) * 1.2 : 1;
    if (S.grump) c.mouth.scale.set(1, c.talk > 0 ? 1 + Math.abs(talk) * 3 : 1, 1);
    else { c.mouth.scale.set(1, o, 1); c.mouth.rotation.z = c.sad > 0 ? 0 : Math.PI; }   // a sad planet frowns
  }
  // a sad planet droops forward a little
  const droop = c.sad > 0 ? .22 : 0; if (c.sad > 0) c.sad -= dt;
  c.inner.rotation.x += (droop - c.inner.rotation.x) * Math.min(1, dt * 8);
  if (c.body){
    if (S.roll) c.body.rotation.z += dt * S.roll;
    else if (S.spin) c.body.rotation.y += dt * S.spin * (happy ? 4 : 1);
  }
  if (c.rays) c.rays.rotation.z += dt * .25;
  c.inner.position.x = S.shiver || c.sad > 0 ? Math.sin(t * 55) * .02 : 0;
  if (c.rover) c.rover.position.x = c.size * .1 + Math.sin(t * 1.3) * c.size * .18;
  c.blinkT -= dt;
  const bl = c.blinkT < .12 ? .12 : c.sad > 0 ? .7 : 1;
  if (c.blinkT < 0) c.blinkT = 2 + Math.random() * 3.5;
  if (c.eyes) c.eyes.forEach(e => e.scale.y = bl);
}

/* ---------- one shared renderer ---------- */
let R = null;
function renderer(){
  if (R) return R;
  R = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  return R;
}
function lights(scene){
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#3a2a40', 1.25));
  const key = new THREE.DirectionalLight('#fff0d8', 1.7); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight('#7fb6ff', .9); rim.position.set(5, 3, -6); scene.add(rim);
}
// lay out the characters side by side, scale big planets down so nobody is taller than `maxH`, and aim the camera at them
function compose(keys, opt = {}){
  const scene = new THREE.Scene(); lights(scene);
  const maxH = opt.maxH || 2.2, gap = opt.gap != null ? opt.gap : .25;
  const cs = keys.map(make);
  let x = 0; const placed = [];
  cs.forEach((c, i) => {
    const b = c.bounds, h = b.top - b.bottom;
    const k = keys.length === 1 ? 1 : Math.min(1, maxH / h);
    c.root.scale.setScalar(k);
    const half = b.half * k;
    if (i) x += gap;
    c.root.position.set(x + half, -b.bottom * k, 0); x += half * 2;
    c.root.rotation.y = keys.length > 1 ? (i === 0 ? .35 : -.35) : (opt.yaw || 0);
    placed.push({c, k}); scene.add(c.root);
  });
  scene.position.x = -x / 2;
  const top = Math.max(...placed.map(p => (p.c.bounds.top - p.c.bounds.bottom) * p.k));
  return {scene, cs, w: x, h: top};
}
function aim(cam, w, h, aspect, pad = 1.12){
  const fov = cam.fov * Math.PI / 180;
  const needH = h * pad, needW = w * pad / aspect;
  const H = Math.max(needH, needW);
  const d = H / 2 / Math.tan(fov / 2);
  const cy = h * .5;
  cam.position.set(0, cy + d * .12, d * 1.0);
  cam.lookAt(0, cy, 0);
  cam.aspect = aspect; cam.updateProjectionMatrix();
}

/* ---------- live stages ---------- */
const stages = new Set();
let last = 0, running = false;
function loop(now){
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  let any = false;
  for (const s of stages){
    if (!s.el.isConnected){ stages.delete(s); continue; }
    any = true; s.frame(now / 1000, dt);
  }
  running = any;
  if (any) requestAnimationFrame(loop); else last = 0;
}
class Stage {
  constructor(el, keys, opt = {}){
    this.el = el; this.opt = opt;
    this.cam = new THREE.PerspectiveCamera(30, 1, .05, 200);
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.cssText = 'width:100%;height:100%;display:block';
    this.ctx = this.canvas.getContext('2d');
    el.appendChild(this.canvas);
    this.show(keys, opt);
    stages.add(this);
    if (!running){ running = true; requestAnimationFrame(loop); }
  }
  attach(){ stages.add(this); if (!running){ running = true; requestAnimationFrame(loop); } }
  show(keys, opt = this.opt){ const k = compose(keys, opt); this.scene = k.scene; this.cs = k.cs; this.w = k.w; this.h = k.h; this.t0 = 0; }
  get(key){ return this.cs.find(c => c.key === key) || this.cs[0]; }
  mood(m, key){
    const list = key ? [this.get(key)] : this.cs;
    for (const c of list){
      if (c.rig){
        const map = {happy: ['cheer', 1.6], cheer: ['cheer', 2.4], wave: ['wave', 1.6], dance: ['dance', 4], sad: ['look', 1.6], talk: ['happy', 1.2], clap: ['clap', 1.6], jump: ['jacks', 1.8], bow: ['bow', 3]};
        const a = map[m]; if (a) c.play(a[0], a[1]);
        continue;
      }
      if (m === 'happy' || m === 'cheer'){ c.jump = 1; c.cheer = m === 'cheer' ? 2.6 : 1.2; c.talk = .6; c.sad = 0; }
      else if (m === 'dance'){ c.cheer = 4; c.jump = 1; }
      else if (m === 'wave'){ c.wave = 1.6; c.talk = .8; }
      else if (m === 'talk'){ c.talk = 1.1; }
      else if (m === 'sad'){ c.sad = 1.8; c.cheer = 0; }
    }
  }
  frame(t, dt){
    const r = renderer();
    const W = Math.max(1, this.el.clientWidth), H = Math.max(1, this.el.clientHeight), dpr = Math.min(2, devicePixelRatio || 1);
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph){ this.canvas.width = pw; this.canvas.height = ph; }
    for (const c of this.cs) tick(c, t, dt);
    // gentle sway so you can see they're 3D
    this.scene.rotation.y = Math.sin(t * .5) * .12;
    aim(this.cam, this.w, this.h * 1.12, W / H, this.opt.pad || 1.1);   // a little headroom for jumps
    if (r.domElement.width !== pw || r.domElement.height !== ph) r.setSize(pw, ph, false);
    r.render(this.scene, this.cam);
    this.ctx.clearRect(0, 0, pw, ph);
    this.ctx.drawImage(r.domElement, 0, 0, pw, ph);
  }
}

/* ---------- pictures ---------- */
function still(keys, w, h, opt = {}){
  const r = renderer();
  const {scene, cs, w: sw, h: sh} = compose(keys, opt);
  for (const c of cs){ tick(c, 0, 0); if (c.rig) c.rig.update(.016); }
  if (opt.pose) opt.pose(cs);
  const cam = new THREE.PerspectiveCamera(30, w / h, .05, 200);
  aim(cam, sw, sh, w / h, opt.pad || 1.08);
  if (opt.head){ // head-and-shoulders crop for Abe
    cam.position.set(0, 1.72, 1.9); cam.lookAt(0, 1.62, 0); cam.updateProjectionMatrix();
  }
  r.setSize(w, h, false);
  r.render(scene, cam);
  return r.domElement.toDataURL('image/png');
}

window.Chars3D = {SPEC, make, tick, Stage, still, renderer, ready};
})();
