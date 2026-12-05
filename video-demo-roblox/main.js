/* =========================================================
   Trailer conceito "Rolagem Anime: Defesa" em estilo Roblox.
   renderAt(t) desenha o quadro do instante t (determinístico).
   ========================================================= */
import * as THREE from 'three';
import * as T from './timeline.js';
const { clamp, lerp, smooth, easeOut, easeBack, rng, fmt } = T;

const W = 1920, H = 1080;
const $ = id => document.getElementById(id);
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, W / H, 0.5, 400);

/* ---------- céu ---------- */
function skyTex(top, bot) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; }
const SKY = skyTex('#4aa8ff', '#cfeaff');
scene.background = SKY;
scene.fog = new THREE.Fog(0xcfeaff, 70, 150);

/* ---------- luz ---------- */
const hemi = new THREE.HemisphereLight(0xdff2ff, 0x5a7a3a, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.2); sun.position.set(-22, 40, 26); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 32, bottom: -32, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const altarLight = new THREE.PointLight(0xffffff, 0, 18, 1.6); altarLight.position.set(T.ALTAR.x, 4, T.ALTAR.z); scene.add(altarLight);

/* ---------- materiais e geometrias compartilhadas ---------- */
const BOX = new THREE.BoxGeometry(1, 1, 1);
const MATS = {};
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS[k]) MATS[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.72, metalness: 0.02 }, o)); return MATS[k]; };
const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
const flatMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false });
function box(w, h, d, c, o) { const m = new THREE.Mesh(BOX, Array.isArray(c) ? c : (c instanceof THREE.Material ? c : mat(c, o))); m.scale.set(w, h, d); m.castShadow = true; m.receiveShadow = true; return m; }

/* ---------- chão (baseplate com placas e "studs") ---------- */
function studTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124);
  for (const [x, y] of [[40, 40], [88, 40], [40, 88], [88, 88]]) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.beginPath(); g.arc(x + 2, y + 3, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 2, y - 2, 13, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const STUD = studTex();
{
  const R = rng(7), tiles = [];
  for (let x = -46; x < 46; x += 2) for (let z = -34; z < 34; z += 2) tiles.push([x + 1, z + 1]);
  const im = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ map: STUD, roughness: 0.85 }), tiles.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  tiles.forEach(([x, z], i) => { m4.makeScale(2, 0.5, 2); m4.setPosition(x, -0.25, z); im.setMatrixAt(i, m4); const v = R(); col.setHSL(0.30 + v * 0.03, 0.55, 0.42 + v * 0.07); im.setColorAt(i, col); });
  im.receiveShadow = true; scene.add(im);
}
/* caminho: placas de terra + meio-fio de pedra */
const distToPath = (x, z) => { let m = 1e9; for (let d = 0; d <= T.PATH_LEN; d += 0.5) { const p = T.posAt(d); m = Math.min(m, Math.hypot(p.x - x, p.z - z)); } return m; };
{
  const R = rng(11), cells = new Map();
  for (let d = 0; d <= T.PATH_LEN; d += 0.25) { const p = T.posAt(d); for (let ox = -1.5; ox <= 1.5; ox += 1) for (let oz = -1.5; oz <= 1.5; oz += 1) { const x = Math.round(p.x + ox), z = Math.round(p.z + oz); if (Math.hypot(x - p.x, z - p.z) <= 1.75) cells.set(x + ',' + z, [x, z]); } }
  const arr = [...cells.values()];
  const im = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ map: STUD, roughness: 0.9 }), arr.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  arr.forEach(([x, z], i) => { m4.makeScale(1, 0.3, 1); m4.setPosition(x, 0.06, z); im.setMatrixAt(i, m4); const v = R(); col.setHSL(0.07 + v * 0.02, 0.45, 0.42 + v * 0.08); im.setColorAt(i, col); });
  im.receiveShadow = true; scene.add(im);
  // pedras soltas na borda
  const stones = []; for (let d = 0; d < T.PATH_LEN; d += 1.7) { const p = T.posAt(d); for (const s of [-1, 1]) { const nx = Math.cos(p.ang) * s * 2.25, nz = -Math.sin(p.ang) * s * 2.25; if (R() < 0.55) stones.push([p.x + nx, p.z + nz, R()]); } }
  const st = new THREE.InstancedMesh(BOX, mat('#9aa0a8'), stones.length);
  stones.forEach(([x, z, v], i) => { m4.compose(new THREE.Vector3(x, 0.18, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, v * 3, 0)), new THREE.Vector3(0.45 + v * 0.3, 0.32, 0.4 + v * 0.25)); st.setMatrixAt(i, m4); });
  st.castShadow = st.receiveShadow = true; scene.add(st);
}

/* ---------- textos em textura (placas) ---------- */
function textTex(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = '900 ' + l[1] + 'px Inter, sans-serif'; g.lineWidth = 10; g.strokeStyle = '#111'; g.strokeText(l[0], w / 2, l[2]); g.fillStyle = l[3] || fg; g.fillText(l[0], w / 2, l[2]); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- altar de rolagem ---------- */
const altar = new THREE.Group(); altar.position.set(T.ALTAR.x, 0, T.ALTAR.z); scene.add(altar);
{
  const hex = (r, h, y, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 6), mat(c)); m.position.y = y; m.castShadow = m.receiveShadow = true; altar.add(m); return m; };
  hex(3.2, 0.6, 0.3, '#8a8f9a'); hex(2.5, 0.6, 0.9, '#a8aeb8'); hex(1.8, 0.5, 1.45, '#d4a832');
  for (const a of [0, 1, 2, 3, 4, 5]) { const p = box(0.45, 2.6, 0.45, '#6b6f7a'); p.position.set(Math.cos(a * Math.PI / 3 + 0.5) * 2.9, 1.9, Math.sin(a * Math.PI / 3 + 0.5) * 2.9); altar.add(p); const cap = box(0.6, 0.3, 0.6, '#d4a832'); cap.position.set(p.position.x, 3.3, p.position.z); altar.add(cap); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), new THREE.MeshBasicMaterial({ map: textTex([['ALTAR DE ROLAGEM', 74, 80, '#ffe066']], 1024, 160, '#3a2a6a', '#fff') }));
  sign.position.set(0, 6.1, 0); altar.add(sign); altar.userData.sign = sign;
}
const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: '#4ab8ff', emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.1 }));
crystal.position.set(0, 4.3, 0); crystal.castShadow = true; altar.add(crystal);
const altarRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.09, 6, 36), glowMat('#9fe8ff', 0.8)); altarRing.rotation.x = Math.PI / 2; altarRing.position.y = 4.3; altar.add(altarRing);

/* ---------- espaços (pads) ---------- */
function padTex(locked) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = locked ? '#4a4d58' : '#c8ccd6'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = locked ? '#2a2c34' : '#ffffff'; g.font = '900 90px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(locked ? '🔒' : '+', 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const padTop = { open: new THREE.MeshStandardMaterial({ map: padTex(false), roughness: 0.6 }), locked: new THREE.MeshStandardMaterial({ map: padTex(true), roughness: 0.6 }) };
const PADM = {};
for (const k in T.PADS) {
  const P = T.PADS[k];
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.35, 8), [mat(P.locked ? '#3a3d48' : '#8a90a0'), P.locked ? padTop.locked : padTop.open, mat('#5a5f6a')]);
  m.position.set(P.x, 0.18, P.z); m.castShadow = m.receiveShadow = true; scene.add(m); PADM[k] = m;
}

/* ---------- castelo (base) e portal ---------- */
const castle = new THREE.Group(); castle.position.set(T.BASE.x, 0, T.BASE.z); scene.add(castle);
{
  const b = box(5, 3.4, 5.2, '#b8b4aa'); b.position.y = 1.7; castle.add(b);
  for (const [x, z] of [[-2.4, -2.5], [2.4, -2.5], [-2.4, 2.5], [2.4, 2.5]]) { const t = box(1.5, 5, 1.5, '#cfcbc0'); t.position.set(x, 2.5, z); castle.add(t); const r = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.6, 4), mat('#3d6aff')); r.rotation.y = Math.PI / 4; r.position.set(x, 5.8, z); r.castShadow = true; castle.add(r); }
  for (let i = -2; i <= 2; i++) { const c = box(0.6, 0.6, 0.6, '#cfcbc0'); c.position.set(i * 0.95, 3.7, -2.6); castle.add(c); const c2 = c.clone(); c2.position.z = 2.6; castle.add(c2); }
  const door = box(0.2, 1.8, 1.4, '#5a3a22'); door.position.set(-2.55, 0.9, 0); castle.add(door);
  const pole = box(0.12, 3, 0.12, '#444'); pole.position.set(0, 4.9, 0); castle.add(pole);
  const flag = box(0.05, 0.9, 1.4, '#ff3d5a'); flag.position.set(0, 5.9, 0.7); castle.add(flag); castle.userData.flag = flag;
}
const portal = new THREE.Group(); portal.position.set(T.PATH[0][0] - 1.2, 0, T.PATH[0][1]); scene.add(portal);
{
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.38, 8, 24), mat('#3a2a5a', { emissive: '#7a3aff', emissiveIntensity: 0.6 })); ring.rotation.y = Math.PI / 2; ring.position.y = 2.6; ring.castShadow = true; portal.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), glowMat('#b45cff', 0.55)); disc.rotation.y = Math.PI / 2; disc.position.y = 2.6; portal.add(disc); portal.userData.disc = disc;
  const base = box(1.6, 0.5, 5.6, '#4a4f5a'); base.position.y = 0.25; portal.add(base);
}

/* ---------- decoração ---------- */
{
  const R = rng(23);
  const tree = (x, z, s) => { const g = new THREE.Group(); const tr = box(0.7, 2.2, 0.7, '#6b4426'); tr.position.y = 1.1; g.add(tr); const c1 = ['#2f9a3a', '#3fb84a', '#268a30'][Math.floor(R() * 3)]; const l1 = box(2.8, 1.6, 2.8, c1); l1.position.y = 2.8; g.add(l1); const l2 = box(1.9, 1.2, 1.9, c1); l2.position.y = 4.1; g.add(l2); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = R() * 1.5; scene.add(g); };
  const house = (x, z, rot) => { const g = new THREE.Group(); const b = box(4, 2.6, 3.4, '#f0e2c4'); b.position.y = 1.3; g.add(b); const r = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.8, 4), mat(['#d0402a', '#3a7ad0', '#e08a2a'][Math.floor(R() * 3)])); r.rotation.y = Math.PI / 4; r.position.y = 3.5; r.scale.set(1, 1, 0.85); r.castShadow = true; g.add(r); const d = box(0.9, 1.5, 0.1, '#6b4426'); d.position.set(0, 0.75, 1.72); g.add(d); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); };
  const ok = (x, z, m) => distToPath(x, z) > m && Math.hypot(x - T.ALTAR.x, z - T.ALTAR.z) > 5 && Object.values(T.PADS).every(p => Math.hypot(p.x - x, p.z - z) > 3) && Math.hypot(x - T.BASE.x, z - T.BASE.z) > 5;
  let n = 0; for (let i = 0; i < 400 && n < 44; i++) { const x = -42 + R() * 84, z = -28 + R() * 52; if (ok(x, z, 3.6)) { tree(x, z, 0.8 + R() * 0.5); n++; } }
  for (const [x, z, r] of [[-30, 14, 0.3], [-22, 16, -0.2], [12, -16, 0.4], [24, -14, -0.3], [34, 18, 0.2], [-36, -2, 0.6]]) if (ok(x, z, 4)) house(x, z, r);
  const fl = new THREE.InstancedMesh(BOX, mat('#ffffff'), 45), m4 = new THREE.Matrix4(), col = new THREE.Color(); let k = 0;
  for (let i = 0; i < 600 && k < 45; i++) { const x = -40 + R() * 80, z = -28 + R() * 52; if (!ok(x, z, 2.4)) continue; m4.makeScale(0.45, 0.12, 0.45); m4.setPosition(x, 0.05, z); fl.setMatrixAt(k, m4); col.set(['#ff5a8a', '#ffe066', '#ffffff', '#b45cff'][k % 4]); fl.setColorAt(k, col); k++; }
  fl.count = k; scene.add(fl);
}

/* =========================================================
   Personagens de blocos
   ========================================================= */
const FACE = {};
function faceTex(L) {
  const key = L.skin + L.eye + (L.angry ? 'a' : '') + (L.glowEye ? 'g' : '');
  if (FACE[key]) return FACE[key];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = L.skin; g.fillRect(0, 0, 128, 128);
  for (const s of [-1, 1]) {
    const x = 64 + s * 24;
    if (L.glowEye) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, 66, 11, 6, s * 0.3, 0, 7); g.fill(); continue; }
    g.fillStyle = '#1a1020'; g.beginPath(); g.ellipse(x, 64, 13, 17, 0, 0, 7); g.fill();
    g.fillStyle = L.eye; g.beginPath(); g.ellipse(x, 68, 10, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 4, 59, 4.5, 5.5, 0, 0, 7); g.fill();
    g.strokeStyle = '#1a1020'; g.lineWidth = 5; g.beginPath();
    if (L.angry) { g.moveTo(x - s * 14, 40); g.lineTo(x + s * 12, 47); } else { g.moveTo(x - 12, 42); g.quadraticCurveTo(x, 37, x + 12, 42); } g.stroke();
  }
  g.strokeStyle = '#3a1a1a'; g.lineWidth = 4; g.beginPath(); if (L.angry) { g.moveTo(54, 100); g.lineTo(74, 98); } else { g.arc(64, 94, 8, 0.2, Math.PI - 0.2); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (FACE[key] = t);
}
function buildChar(L, scale = 0.55) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = mat(L.skin), shirt = mat(L.shirt), pants = mat(L.pants);
  const legL = new THREE.Group(), legR = new THREE.Group();
  for (const [lg, x] of [[legL, -0.4], [legR, 0.4]]) { lg.position.set(x, 1.5, 0); const m = box(0.74, 1.5, 0.74, pants); m.position.y = -0.75; lg.add(m); body.add(lg); }
  const torso = box(1.62, 1.5, 0.86, shirt); torso.position.y = 2.25; body.add(torso);
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [ar, x] of [[armL, -1.13], [armR, 1.13]]) { ar.position.set(x, 2.9, 0); const m = box(0.58, 1.45, 0.58, shirt); m.position.y = -0.55; ar.add(m); const h = box(0.56, 0.4, 0.56, skin); h.position.y = -1.32; ar.add(h); body.add(ar); }
  const faceM = new THREE.MeshStandardMaterial({ map: faceTex(L), roughness: 0.7, emissive: L.glowEye ? '#222222' : '#000000' });
  const head = box(1.26, 1.2, 1.16, [skin, skin, skin, skin, faceM, skin]); head.position.y = 3.62; body.add(head);
  const hairM = mat(L.hair), H = L.hairStyle;
  const add = (w, h, d, c, x, y, z, rx = 0, rz = 0, parent = body) => { const m = box(w, h, d, c); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); parent.add(m); return m; };
  if (H === 'spiky') { add(1.36, 0.36, 1.26, hairM, 0, 4.3, 0); for (const [x, z, r] of [[-0.45, 0.2, 0.45], [0, 0.25, 0], [0.45, 0.2, -0.45], [-0.3, -0.35, 0.3], [0.3, -0.35, -0.3]]) add(0.42, 0.8, 0.42, hairM, x, 4.7, z, z < 0 ? -0.35 : 0.1, r); add(1.3, 0.7, 0.22, hairM, 0, 3.95, -0.6); }
  if (H === 'bob' || H === 'hood') { add(1.4, 0.42, 1.32, hairM, 0, 4.28, 0); add(0.2, 0.85, 1.22, hairM, -0.72, 3.85, 0); add(0.2, 0.85, 1.22, hairM, 0.72, 3.85, 0); add(1.4, 0.95, 0.2, hairM, 0, 3.85, -0.66); }
  if (H === 'long') { add(1.4, 0.42, 1.32, hairM, 0, 4.28, 0); add(1.4, 2.1, 0.26, hairM, 0, 3.3, -0.66); add(0.22, 1.5, 0.9, hairM, -0.72, 3.6, 0.05); add(0.22, 1.5, 0.9, hairM, 0.72, 3.6, 0.05); }
  const A = L.acc || [];
  if (A.includes('headband')) { add(1.32, 0.2, 1.22, '#1f2a6a', 0, 4.02, 0); add(0.5, 0.24, 0.06, '#d8dde8', 0, 4.02, 0.62); }
  if (A.includes('scarf')) add(1.3, 0.32, 1.0, '#e83a3a', 0, 3.02, 0);
  if (A.includes('belt')) add(1.66, 0.24, 0.9, '#1a1a1a', 0, 1.62, 0);
  if (A.includes('gloves')) for (const ar of [armL, armR]) add(0.78, 0.55, 0.78, '#ff5a2a', 0, -1.3, 0, 0, 0, ar);
  if (A.includes('mask')) add(1.28, 0.42, 0.06, '#1a1a1a', 0, 3.38, 0.6);
  if (A.includes('horns')) { add(0.22, 0.6, 0.22, '#f4f0e0', -0.4, 4.55, 0.1, 0, 0.3); add(0.22, 0.6, 0.22, '#f4f0e0', 0.4, 4.55, 0.1, 0, -0.3); }
  if (A.includes('hat')) { add(1.9, 0.14, 1.9, '#3a1a7a', 0, 4.5, 0); const c = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 4), mat('#3a1a7a')); c.position.set(0, 5.3, 0); c.rotation.set(-0.15, Math.PI / 4, 0); c.castShadow = true; body.add(c); }
  if (A.includes('hood')) { add(1.5, 0.5, 1.4, '#0b0b0e', 0, 4.36, -0.04); add(0.18, 1.2, 1.3, '#0b0b0e', -0.78, 3.7, -0.02); add(0.18, 1.2, 1.3, '#0b0b0e', 0.78, 3.7, -0.02); add(1.5, 1.3, 0.2, '#0b0b0e', 0, 3.7, -0.72); }
  if (A.includes('cape')) { const c = add(1.55, 2.3, 0.12, L.rar === 'secreto' ? '#050507' : '#2a3a8a', 0, 2.0, -0.52, 0.12); g.userData.cape = c; }
  let weapon = null;
  if (A.includes('katana')) { weapon = new THREE.Group(); const blade = box(0.12, 2.6, 0.26, mat('#e8f4ff', { emissive: '#6aa8ff', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.25 })); blade.position.y = 1.4; weapon.add(blade); const hilt = box(0.16, 0.7, 0.16, '#1a1a2a'); hilt.position.y = -0.1; weapon.add(hilt); const guard = box(0.5, 0.1, 0.5, '#d4a832'); guard.position.y = 0.25; weapon.add(guard); }
  if (A.includes('sword')) { weapon = new THREE.Group(); const blade = box(0.14, 1.7, 0.32, mat('#c8ccd6', { metalness: 0.5, roughness: 0.3 })); blade.position.y = 1.0; weapon.add(blade); const hilt = box(0.18, 0.5, 0.18, '#6b4426'); weapon.add(hilt); }
  if (A.includes('staff')) { weapon = new THREE.Group(); const s = box(0.16, 3.0, 0.16, '#6b4426'); s.position.y = 0.9; weapon.add(s); const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), new THREE.MeshStandardMaterial({ color: '#e6c8ff', emissive: '#b45cff', emissiveIntensity: 1.6 })); orb.position.y = 2.6; weapon.add(orb); }
  if (weapon) { weapon.position.set(0, -1.35, 0.15); weapon.rotation.x = Math.PI / 2 - 0.2; armR.add(weapon); }
  g.scale.setScalar(scale);
  g.userData = Object.assign(g.userData, { body, legL, legR, armL, armR, head, torso, weapon });
  return g;
}
function pose(ch, o) {
  const u = ch.userData, wk = o.walk || 0, t = o.t || 0, at = o.atk || 0;
  const sw = Math.sin(t * 9) * 0.7 * wk;
  u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
  u.armL.rotation.x = -sw * 0.9; u.armR.rotation.x = sw * 0.9;
  u.body.position.y = (o.bob || 0) * Math.abs(Math.sin(t * 9)) * 0.12 * wk + Math.sin(t * 2.2 + (o.ph || 0)) * 0.04;
  if (at > 0) { const k = Math.sin(at * Math.PI); u.armR.rotation.x = -1.9 * k - 0.4 * (at < 0.5 ? at * 2 : 1); u.armR.rotation.z = 0.2 * k; u.body.rotation.x = 0.12 * k; u.armL.rotation.x = 0.5 * k; }
  else { u.armR.rotation.z = 0; u.body.rotation.x = 0; }
  if (o.raise) { u.armR.rotation.x = -2.8; u.armL.rotation.x = -0.3; }
  if (u.cape) u.cape.rotation.x = 0.12 + Math.abs(Math.sin(t * 3)) * 0.1 + wk * 0.3;
}

/* ---------- unidades no mapa ---------- */
const UNIT = {};   // key -> grupo
for (const p of T.PLACE) { const def = T.UNITS[p.key]; const L = Object.assign({ rar: def.rar }, def.look); const c = buildChar(L, 0.56); c.visible = false; scene.add(c); UNIT[p.key] = c; }
// aura de raridade e visuais de nível (presos no personagem)
function addAura(ch, color, dark) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.1, 6, 40), glowMat(color, 0.75)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; ch.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.06, 6, 40), dark ? flatMat('#000000', 0.8) : glowMat(color, 0.5)); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.9; ch.add(ring2);
  const sp = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(BOX, dark ? (i % 2 ? flatMat('#000000', 0.9) : glowMat('#ffffff', 0.9)) : glowMat(color, 0.9)); m.scale.setScalar(0.28); ch.add(m); sp.push(m); }
  ch.userData.aura = { ring, ring2, sp };
}
addAura(UNIT.espadachim, '#ffd23d'); addAura(UNIT.sombra, '#ffffff', true); addAura(UNIT.maga, '#b45cff');
{ // visuais de nível do Espadachim (Nv1 anel · Nv2 runas · Nv3 aura · Nv4 partículas · Nv5 coroa)
  const ch = UNIT.espadachim, L = {};
  L.ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 6, 40), glowMat('#7df9ff', 0.9)); L.ring.rotation.x = Math.PI / 2; L.ring.position.y = 0.15; ch.add(L.ring);
  L.runes = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(BOX, glowMat('#4be07f', 0.95)); m.scale.set(0.35, 0.12, 0.35); ch.add(m); L.runes.push(m); }
  L.aura = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 6.5, 16, 1, true), glowMat('#b45cff', 0.22)); L.aura.position.y = 3; ch.add(L.aura);
  L.parts = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(BOX, glowMat('#ff8ad0', 0.95)); m.scale.setScalar(0.22); ch.add(m); L.parts.push(m); }
  L.crown = new THREE.Group(); const gm = mat('#ffd23d', { metalness: 0.7, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.5 });
  const cb = box(1.5, 0.35, 1.4, gm); cb.position.y = 0; L.crown.add(cb); for (const [x, z] of [[-0.6, 0.55], [0, 0.55], [0.6, 0.55], [-0.6, -0.55], [0.6, -0.55]]) { const p = box(0.3, 0.5, 0.3, gm); p.position.set(x, 0.4, z); L.crown.add(p); }
  const gem = box(0.3, 0.3, 0.1, mat('#ff3d5a', { emissive: '#ff3d5a', emissiveIntensity: 0.8 })); gem.position.set(0, 0.05, 0.72); L.crown.add(gem);
  L.crown.position.y = 4.75; ch.userData.body.add(L.crown);
  ch.userData.lvl = L;
}
// avatar do jogador
const avatar = buildChar({ skin: '#ffd9b8', shirt: '#3aa8ff', pants: '#2a3a5a', hair: '#3a2a1a', hairStyle: 'bob', eye: '#2a1a0a', acc: [] }, 0.6);
{ const cap = box(1.45, 0.3, 1.4, '#ff3d5a'); cap.position.set(0, 4.45, 0.05); avatar.userData.body.add(cap); const brim = box(1.3, 0.12, 0.7, '#ff3d5a'); brim.position.set(0, 4.35, 0.85); avatar.userData.body.add(brim); }
scene.add(avatar);
// unidades que aparecem nas cutscenes (em cima do altar)
const CUTU = { espadachim: buildChar(Object.assign({ rar: 'lendario' }, T.UNITS.espadachim.look), 0.62), sombra: buildChar(Object.assign({ rar: 'secreto' }, T.UNITS.sombra.look), 0.62) };
addAura(CUTU.espadachim, '#ffd23d'); addAura(CUTU.sombra, '#ffffff', true);
for (const k in CUTU) { CUTU[k].visible = false; scene.add(CUTU[k]); }

/* ---------- inimigos ---------- */
const ENEMYM = T.ENEMIES.map(e => {
  if (e.boss) return null;
  const c = buildChar(T.ENEMY[e.type].look, 0.5 * (T.ENEMY[e.type].scale || 1)); c.visible = false; scene.add(c); return c;
});
/* chefão: Rei Serpente (cobra de blocos que segue o caminho) */
const boss = new THREE.Group(); scene.add(boss); boss.visible = false;
const bossSegs = [];
{
  for (let i = 0; i < 16; i++) { const s = 1.9 - i * 0.07; const seg = box(s, s * 0.85, s, i % 2 ? '#5a2a9a' : '#7a3ac8'); const belly = box(s * 0.7, s * 0.2, s * 1.02, '#ffd23d'); belly.position.y = -s * 0.36; seg.add(belly); belly.scale.set(1 / s * s * 0.7 / s, 0.2, 1.02); boss.add(seg); bossSegs.push(seg); }
  const head = new THREE.Group(); boss.add(head); boss.userData.head = head;
  const hb = box(2.4, 1.5, 2.8, '#7a3ac8'); head.add(hb);
  for (const s of [-1, 1]) { const hood = box(1.6, 2.6, 0.2, '#5a2a9a'); hood.position.set(s * 1.5, 0.7, -0.6); hood.rotation.set(0, s * 0.5, s * 0.3); head.add(hood); const eye = box(0.5, 0.35, 0.1, mat('#ff2a3a', { emissive: '#ff2a3a', emissiveIntensity: 1.5 })); eye.position.set(s * 0.6, 0.35, 1.42); head.add(eye); const fang = box(0.18, 0.5, 0.18, '#ffffff'); fang.position.set(s * 0.45, -0.85, 1.2); head.add(fang); }
  const gm = mat('#ffd23d', { metalness: 0.7, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.4 });
  const crown = box(1.8, 0.45, 1.8, gm); crown.position.y = 1.05; head.add(crown);
  for (const [x, z] of [[-0.7, 0.7], [0, 0.7], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]]) { const p = box(0.35, 0.65, 0.35, gm); p.position.set(x, 1.55, z); head.add(p); }
  const tongue = box(0.16, 0.08, 1.1, '#ff3d5a'); tongue.position.set(0, -0.6, 1.8); head.add(tongue); boss.userData.tongue = tongue;
}
const barrier = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), new THREE.MeshBasicMaterial({ color: '#7ad8ff', transparent: true, opacity: 0.25, depthWrite: false, wireframe: false }));
const barrierWire = new THREE.Mesh(new THREE.IcosahedronGeometry(3.45, 1), new THREE.MeshBasicMaterial({ color: '#c8f4ff', wireframe: true, transparent: true, opacity: 0.7 }));
scene.add(barrier, barrierWire);

/* =========================================================
   Efeitos (pools de objetos reaproveitados a cada quadro)
   ========================================================= */
class Pool { constructor(make) { this.make = make; this.items = []; this.i = 0; } begin() { this.i = 0; } get() { if (this.i >= this.items.length) { const o = this.make(); scene.add(o); this.items.push(o); } const o = this.items[this.i++]; o.visible = true; return o; } end() { for (let k = this.i; k < this.items.length; k++) this.items[k].visible = false; } }
const P = {
  kunai: new Pool(() => { const g = new THREE.Group(); const b = box(0.12, 0.12, 0.9, '#3a3f4a'); g.add(b); const r = box(0.18, 0.18, 0.18, '#ff8a1f'); r.position.z = -0.5; g.add(r); return g; }),
  orb: new Pool(() => new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), glowMat('#d69bff', 1))),
  slash: new Pool(() => new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.13, 4, 24, Math.PI * 1.2), glowMat('#ffffff', 1))),
  ring: new Pool(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), glowMat('#ffffff', 1)); m.rotation.x = -Math.PI / 2; return m; }),
  ball: new Pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), glowMat('#ffffff', 1))),
  dark: new Pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 1 }))),
  cube: new Pool(() => new THREE.Mesh(BOX, glowMat('#ffffff', 1))),
  solid: new Pool(() => { const m = new THREE.Mesh(BOX, new THREE.MeshStandardMaterial({ color: '#aaaaaa', transparent: true })); m.castShadow = true; return m; }),
  coin: new Pool(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#ffd23d', metalness: 0.8, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.5 })); m.castShadow = true; return m; }),
  beam: new Pool(() => new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), glowMat('#ffffff', 0.5))),
  bolt: new Pool(() => new THREE.Mesh(BOX, glowMat('#cfe8ff', 1))),
  disc: new Pool(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.15, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; })
};
const pools = Object.values(P);
const setC = (m, c, op) => { m.material.color.set(c); if (op != null) m.material.opacity = op; };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- camadas HTML (números, barras) ---------- */
const fx2d = $('fx2d');
class HPool { constructor(cls) { this.cls = cls; this.items = []; this.i = 0; } begin() { this.i = 0; } get() { if (this.i >= this.items.length) { const d = document.createElement('div'); d.className = this.cls; fx2d.appendChild(d); this.items.push(d); } const d = this.items[this.i++]; d.style.display = 'block'; return d; } end() { for (let k = this.i; k < this.items.length; k++) this.items[k].style.display = 'none'; } }
const HP = { dmg: new HPool('dmg'), hp: new HPool('hpb'), g: new HPool('gtxt'), tag: new HPool('tag3d') };
const proj = (x, y, z) => { const v = v3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, ok: v.z < 1 }; };

/* =========================================================
   Câmera
   ========================================================= */
const OVER = { p: [2, 35, 30], l: [1.5, 0, 0] };
const ALT_VIEW = { p: [-4, 5.8, 9.4], l: [-4, 2.6, -1.5] };
const BOSS_VIEW = { p: [-4, 15, 9], l: [-13.5, 0.5, -5.5] };
const KEYS = [
  [5.0, [0, 40, 40], [0, 0, 0]], [7.2, [8, 13, 26], [6, 1.5, 10]]
];
function camAt(t) {
  let p, l, fov = 45, shake = 0;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const ov = (A, B, t0, t1) => mix(A, B, smooth((t - t0) / (t1 - t0)));
  if (t < 5) { const a = 0.4 + t * 0.07; p = [Math.sin(a) * 46, 30, Math.cos(a) * 46]; l = [2, 0, 0]; }
  else if (t < 12) {
    const av = avatarPos(t);
    const follow = [av.x + 1.5, 6.2, av.z + 8.5], fl = [av.x - 0.5, 2.2, av.z - 4];
    if (t < 7.5) { p = ov([0, 40, 40], follow, 5, 7.5); l = ov([0, 0, 0], fl, 5, 7.5); }
    else if (t < 10.4) { p = follow; l = fl; }
    else { p = ov(follow, ALT_VIEW.p, 10.4, 11.8); l = ov(fl, ALT_VIEW.l, 10.4, 11.8); }
  }
  else if (t < 33.2) {
    p = ALT_VIEW.p; l = ALT_VIEW.l;
    const cut = (a, b) => t >= a && t < b;
    if (cut(22.6, 27.6)) { const k = (t - 22.6) / 5; const ang = lerp(0.55, -0.55, smooth(k)); const r = lerp(9.5, 7.5, smooth(k)); p = [T.ALTAR.x + Math.sin(ang) * r, 4.4 + k * 0.6, T.ALTAR.z + Math.cos(ang) * r]; l = [T.ALTAR.x, 3.9, T.ALTAR.z]; fov = 42; }
    if (t >= 21.9 && t < 22.6) shake = (t - 21.9) * 0.35;
  }
  else if (t < 58) {
    p = OVER.p; l = OVER.l;
    if (t < 33.7) { p = ov(ALT_VIEW.p, OVER.p, 33.2, 33.7); l = ov(ALT_VIEW.l, OVER.l, 33.2, 33.7); }
    if (t >= 40 && t < 49.2) { p = ov(OVER.p, [1, 31, 26], 40, 49.2); l = OVER.l; }
    if (t >= 49.2 && t < 52.8) { const A = [1, 31, 26], B = [-11, 12, 9], LB = [-10.5, 0.5, -3.5]; p = t < 49.8 ? ov(A, B, 49.2, 49.8) : (t < 52.3 ? mix(B, [-8, 12, 9], (t - 49.8) / 2.5) : ov([-8, 12, 9], OVER.p, 52.3, 52.8)); l = t < 49.8 ? ov(OVER.l, LB, 49.2, 49.8) : (t < 52.3 ? LB : ov(LB, OVER.l, 52.3, 52.8)); }
    if (t >= 52.8 && t < 54.5) { p = OVER.p; l = OVER.l; fov = 45 + Math.sin(clamp((t - 53.2) / 1.3, 0, 1) * Math.PI) * 6; }
    if (t >= 54.5) { p = ov(OVER.p, [8, 24, 24], 54.5, 58); l = ov(OVER.l, [3, 0, 0], 54.5, 58); }
  }
  else if (t < 65.5) {
    const A = T.PADS.A, ang = -1.0 - (t - 58) * 0.05, r = 9;
    const close = [A.x + Math.sin(ang) * r, 6.8, A.z + Math.cos(ang) * r], cl = [A.x, 2.2, A.z];
    if (t < 58.6) { p = ov([8, 24, 24], close, 58, 58.6); l = ov([3, 0, 0], cl, 58, 58.6); }
    else if (t < 64.4) { p = close; l = cl; }
    else { p = ov(close, BOSS_VIEW.p, 64.4, 65.4); l = ov(cl, BOSS_VIEW.l, 64.4, 65.4); }
  }
  else if (t < 80) {
    p = BOSS_VIEW.p; l = BOSS_VIEW.l;
    if (t >= 70.9 && t < 73.6) { const k = (t - 70.9) / 2.7; const ang = lerp(-0.5, 0.5, smooth(k)); p = [T.ALTAR.x + Math.sin(ang) * 7.5, 4.6, T.ALTAR.z + Math.cos(ang) * 7.5]; l = [T.ALTAR.x, 3.9, T.ALTAR.z]; fov = 42; }
    if (t >= 73.6 && t < 73.9) { p = BOSS_VIEW.p; l = BOSS_VIEW.l; }
    if (t >= T.SPECIAL_T && t < T.SPECIAL_T + 0.8) shake = 0.5 * (1 - (t - T.SPECIAL_T) / 0.8);
    if (t >= T.BOSS_DEATH - 0.6 && t < T.BOSS_DEATH + 0.8) shake = 0.45;
    if (t >= 75.2) { p = ov(BOSS_VIEW.p, [-2, 19, 14], 75.2, 78); l = BOSS_VIEW.l; }
  }
  else { const a = -0.3 + (t - 80) * 0.08; p = [Math.sin(a) * 46, 28, Math.cos(a) * 46]; l = [2, 0, 0]; }
  if (shake) { const s = shake; p = [p[0] + Math.sin(t * 87) * s, p[1] + Math.sin(t * 71) * s, p[2] + Math.cos(t * 93) * s]; }
  return { p, l, fov };
}
const AV_PATH = [[5.0, 10, 13], [7.6, 3.5, 9.6], [9.6, -0.5, 5.6], [11.3, -1.6, 3.0]];
function avatarPos(t) {
  if (t <= AV_PATH[0][0]) return { x: AV_PATH[0][1], z: AV_PATH[0][2], ang: Math.PI, walk: 0 };
  for (let i = 0; i < AV_PATH.length - 1; i++) { const a = AV_PATH[i], b = AV_PATH[i + 1]; if (t <= b[0]) { const k = (t - a[0]) / (b[0] - a[0]); return { x: lerp(a[1], b[1], k), z: lerp(a[2], b[2], k), ang: Math.atan2(b[1] - a[1], b[2] - a[2]), walk: 1 }; } }
  const e = AV_PATH[AV_PATH.length - 1]; return { x: e[1], z: e[2], ang: Math.PI, walk: 0 };
}

/* =========================================================
   Retratos 2D das unidades (para cartas e HUD)
   ========================================================= */
const PORTRAIT = {};
function makePortraits() {
  const r2 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r2.setSize(256, 256, false); r2.outputColorSpace = THREE.SRGBColorSpace;
  const s2 = new THREE.Scene(); s2.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.0)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 4, 5); s2.add(dl);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(1.1, 2.2, 6.2); cam.lookAt(0, 1.45, 0);
  for (const k in T.UNITS) { const c = buildChar(Object.assign({ rar: T.UNITS[k].rar }, T.UNITS[k].look), 0.55); c.rotation.y = 0.35; pose(c, { t: 0 }); s2.add(c); r2.render(s2, cam); PORTRAIT[k] = r2.domElement.toDataURL('image/png'); s2.remove(c); }
  r2.dispose();
}

/* =========================================================
   HUD
   ========================================================= */
const show = (el, op) => { el.style.opacity = op; };
const setTxt = (id, v) => { const e = $(id); if (e._v !== v) { e._v = v; e.textContent = v; } };
const setHTML = (el, v) => { if (el._v !== v) { el._v = v; el.innerHTML = v; } };
const fadeWin = (t, a, b, f = 0.25) => t < a || t > b ? 0 : Math.min(1, (t - a) / f, (b - t) / f);
const RC = k => T.RAR[T.UNITS[k].rar];
const rarStyle = r => r.dark ? 'color:#fff;background:#000;border-color:#fff' : 'background:' + r.c;

function rollState(t, kind) {
  for (const r of T.ROLLS) {
    if (r.kind !== kind) continue;
    const end = r.t + r.dur, hold = end + (r.hold || 0);
    if (t < r.t || t > hold + (r.cut ? 0 : 0.25)) continue;
    if (t < end) { const ft = T.flickerTimes(r); let i = 0; while (i < ft.length - 1 && ft[i + 1] <= t) i++; const f = T.FLICKER[(i * 7 + Math.floor(r.t * 3)) % T.FLICKER.length]; const ch = t - ft[i]; return { r, spin: true, name: f[0], rar: T.RAR[f[1]], odds: f[2], pop: Math.max(0, 1 - ch / 0.06) }; }
    const u = T.UNITS[r.res]; return { r, spin: false, name: u.name, rar: T.RAR[u.rar], odds: u.odds, since: t - end, out: hold > end ? clamp((hold + 0.25 - t) / 0.25, 0, 1) : 1 };
  }
  return null;
}
function teamAt(t) { return T.PLACE.filter(p => p.t <= t + 0.0001); }

const cutOnG = t => (t >= 22.6 && t < 27.55) || (t >= 70.9 && t < 73.55);
function updateHUD(t) {
  // topo
  show($('hudTop'), fadeWin(t, 5.4, 77.2, 0.4));
  setTxt('gold', fmt(T.goldAt(t)));
  const luck2 = t >= 16.45; setTxt('luck', luck2 ? 'x2.0' : 'x1.0'); $('hudTop').children[1].classList.toggle('x2', luck2 && t < 19);
  setTxt('rolls', fmt(1203 + T.ROLLS.filter(r => r.t <= t).length + (t > 53.2 ? 41 : 0)));
  show($('hudWave'), cutOnG(t) ? 0 : fadeWin(t, 33.6, 77.2, 0.3));
  setTxt('wave', String(T.waveAt(t)));
  const bh = T.baseHp(t); setTxt('baseTxt', bh + '/20'); $('baseFill').style.width = (bh / 20 * 100) + '%';
  $('hudWave').querySelector('.basebar').classList.toggle('hit', T.LEAKS.some(l => t >= l && t < l + 0.5));
  // chefão
  const bossOn = t >= T.BOSS_T0 && t < T.BOSS_DEATH + 0.6 && !(t >= 70.9 && t < 73.6);
  show($('bossBox'), bossOn ? 1 : 0);
  if (bossOn) { const k = T.bossHp(t); $('bossFill').style.width = (k * 100) + '%'; setTxt('bossHp', fmt(k * T.BOSS_MAX) + ' / ' + fmt(T.BOSS_MAX)); const br = t >= T.BARRIER[0] && t < T.BARRIER[1]; $('bossBox').querySelector('.bbar').classList.toggle('barrier', br); setTxt('bossSkill', br ? '🛡️ Barreira ativa!' : t < T.BARRIER[0] ? 'Próximo poder: Barreira' : 'Próximo poder: Investida'); }
  // chat
  const msgs = T.CHAT.filter(m => t >= m[0] && t < m[0] + 7 && !(t >= 22.6 && t < 27.55) && !(t >= 70.9 && t < 73.55)).slice(-4);
  setHTML($('chat'), msgs.map(m => '<div class="msg' + (m[4] ? ' sys' : '') + '" style="' + (m[4] ? 'color:' + m[3] : '') + ';opacity:' + clamp(Math.min((t - m[0]) / 0.2, (m[0] + 7 - t) / 0.5), 0, 1).toFixed(2) + '"><b style="color:' + m[3] + '">' + m[1] + (m[4] ? '' : ':') + '</b>' + m[2] + '</div>').join(''));
  show($('chat'), fadeWin(t, 7.8, 75.3, 0.3) * (t >= 22.6 && t < 27.55 || t >= 70.9 && t < 73.55 || t >= 30.2 && t < 33.1 ? 0 : 1));
  // rolagem (centro)
  const cutOn = (t >= 22.6 && t < 27.55) || (t >= 70.9 && t < 73.55);
  show($('rollHud'), cutOn ? 0 : fadeWin(t, 12.0, 30.2, 0.35));
  const autoOn = t >= 16.95 && t < 33; $('btnAuto').classList.toggle('on', autoOn); setTxt('autoTxt', autoOn ? 'LIGADO' : 'DESLIGADO');
  $('btnRoll').classList.toggle('press', t >= 12.85 && t < 13.0);
  $('btnAuto').classList.toggle('press', t >= 16.95 && t < 17.1);
  const pity = Math.min(100, 88 + T.ROLLS.filter(r => r.kind === 'big' && r.t <= t).length * 2); $('pityFill').style.width = pity + '%'; setTxt('pityTxt', pity + '/100');
  const rs = rollState(t, 'big');
  if (rs && !cutOn) {
    const n = $('rName'), o = $('rOdds'), rr = $('rRar');
    setTxt('rName', rs.name); setTxt('rOdds', T.oddsTxt(rs.odds)); setTxt('rRar', rs.rar.n);
    n.style.color = rs.rar.dark ? '#fff' : rs.rar.c; rr.setAttribute('style', rarStyle(rs.rar));
    const sc = rs.spin ? 1 + rs.pop * 0.08 : (rs.since < 0.25 ? easeBack(rs.since / 0.25) * 1.15 : 1.15 - Math.min(0.15, (rs.since - 0.25) * 0.6));
    $('rollCenter').style.transform = 'scale(' + sc.toFixed(3) + ')';
    $('rollCenter').style.opacity = rs.spin ? 0.95 : rs.out;
    rr.style.opacity = rs.spin ? 0.5 : 1;
  } else show($('rollCenter'), 0);
  // batalha
  show($('battleHud'), cutOn ? 0 : fadeWin(t, 33.4, 77.2, 0.3));
  const team = teamAt(t), slots = [];
  const nSlots = t >= 73.5 ? 5 : t >= 47 ? 4 : 3, total = 5;
  for (let i = 0; i < total; i++) {
    const p = team[i];
    if (i >= nSlots) { slots.push('<div class="slot locked">🔒</div>'); continue; }
    if (!p) { slots.push('<div class="slot empty">+</div>'); continue; }
    const r = RC(p.key), lv = T.lvlOf(p.key, t);
    const glow = t - p.t < 0.6;
    slots.push('<div class="slot' + (glow ? ' glow' : '') + '" style="border-color:' + (r.dark ? '#fff' : r.c) + ';background:' + (r.dark ? '#000' : '#2a2e44') + '"><img src="' + PORTRAIT[p.key] + '"><span class="lv">' + (lv >= 5 ? 'MÁX' : 'Nv ' + lv) + '</span></div>');
  }
  // espadachim já na equipe desde o "Equipar" (antes de ir para o mapa)
  if (t >= 31.55 && t < T.PLACE[0].t) slots[0] = '<div class="slot' + (t < 32.1 ? ' glow' : '') + '" style="border-color:#ffc23d"><img src="' + PORTRAIT.espadachim + '"><span class="lv">Nv 0</span></div>';
  setHTML($('team'), slots.join(''));
  $('btnTop').classList.toggle('press', t >= 36.05 && t < 36.2);
  const fury = t < 40 ? 0 : t < T.FURY_T ? clamp((t - 40) / 26, 0, 1) : clamp((t - T.FURY_T - 0.3) / 20, 0, 1);
  $('furyFill').style.height = (fury * 100) + '%'; $('btnFury').classList.toggle('ready', fury >= 0.999 || (t > 66 && t < T.FURY_T));
  $('btnFury').classList.toggle('press', t >= T.FURY_T - 0.05 && t < T.FURY_T + 0.1);
  const ms = rollState(t, 'mini');
  if (ms) { setTxt('mName', ms.name); setTxt('mOdds', T.oddsTxt(ms.odds) + ' · ' + ms.rar.n); $('mName').style.color = ms.rar.dark ? '#fff' : ms.rar.c; $('mName').style.transform = 'scale(' + (ms.spin ? 1 : 1 + Math.max(0, 0.25 - ms.since) * 1.2).toFixed(3) + ')'; }
  else { setTxt('mName', '…'); setTxt('mOdds', ''); $('mName').style.color = '#888'; }
  // inventário (Equipar)
  const inv = $('inv');
  show(inv, fadeWin(t, 30.25, 33.1, 0.2)); inv.style.transform = 'scale(' + (0.85 + 0.15 * easeBack((t - 30.25) / 0.3)).toFixed(3) + ')';
  if (!inv._built) { inv._built = 1; const cards = [['espadachim', 1], ['lutador', 1], ['ninja', 1], ['aprendiz', 3]]; $('invGrid').innerHTML = cards.map(([k, n], i) => { const u = T.UNITS[k], r = T.RAR[u.rar]; return '<div class="card" id="card' + i + '" style="border-color:' + r.c + '"><img src="' + PORTRAIT[k] + '"><div class="cn o">' + u.name + '</div><div class="co o" style="color:' + r.c + '">' + T.oddsTxt(u.odds) + '</div>' + (n > 1 ? '<div class="eq" style="background:#5a6080">x' + n + '</div>' : '') + '</div>'; }).join('') + ['', ''].map(() => '<div class="card" style="opacity:.35"></div>').join(''); }
  const c0 = $('card0'); if (c0) { c0.classList.toggle('sel', t >= 31.55); c0.querySelector('.eq') || (t >= 31.55 && c0.insertAdjacentHTML('beforeend', '<div class="eq">EQUIPADO</div>')); }
  const c1 = $('card1'), c2 = $('card2'); for (const c of [c1, c2]) if (c && t >= 32.65 && !c.querySelector('.eq')) c.insertAdjacentHTML('beforeend', '<div class="eq">EQUIPADO</div>');
  $('btnInvTop').classList.toggle('press', t >= 32.65 && t < 32.8);
  // melhorar
  const upg = $('upg'); show(upg, fadeWin(t, 58.8, 63.9, 0.2)); upg.style.transform = 'translateX(' + ((1 - easeOut((t - 58.8) / 0.3)) * 120).toFixed(1) + 'px)';
  if (!upg._img) { upg._img = 1; $('upgImg').src = PORTRAIT.espadachim; }
  const lv = T.lvlOf('espadachim', t), d = T.UNITS.espadachim, dps = k => Math.round(d.dmg * (1 + T.FIELD_DMG * k) * d.rate * 1.25);
  setTxt('upgLvl', String(lv)); setTxt('upgDps', fmt(dps(lv))); setTxt('upgNext', lv < 5 ? '→ ' + fmt(dps(lv + 1)) : '');
  setHTML($('upgPips'), [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= lv ? 'on' : '') + '"></i>').join(''));
  $('btnUpg').classList.toggle('max', lv >= 5); setHTML($('btnUpg'), lv >= 5 ? '⭐ NÍVEL MÁXIMO' : '⬆ MELHORAR <small>💰 ' + fmt(T.UPG_COST[lv]) + '</small>');
  $('btnUpg').classList.toggle('press', T.UPG_CLICKS.some(c => t >= c && t < c + 0.12));
  // legenda
  const cap = T.capAt(t);
  if (cap) { setTxt('capT', cap[2]); setTxt('capS', cap[3]); $('capS').style.display = cap[3] ? '' : 'none'; show($('caption'), clamp(Math.min((t - cap[0]) / 0.25, (cap[1] - t) / 0.25), 0, 1)); $('caption').style.transform = 'translateX(-50%) translateY(' + ((1 - easeOut((t - cap[0]) / 0.3)) * 20).toFixed(1) + 'px)'; }
  else show($('caption'), 0);
  // banner chefão / onda
  const ban = $('banner');
  if (t >= 65.0 && t < 66.6) { setHTML(ban, '<span class="o" style="color:#ff4d5a">⚠ ONDA 10 · CHEFÃO ⚠</span>'); show(ban, fadeWin(t, 65.0, 66.6, 0.2)); ban.style.transform = 'scale(' + (1 + Math.sin(t * 20) * 0.03).toFixed(3) + ')'; }
  else if (t >= 38.2 && t < 40.2) { const n = 3 - Math.floor((t - 38.2) / 0.5); setHTML(ban, '<span class="o" style="color:#ffe066">' + (n > 0 ? n : 'ONDA 1!') + '</span>'); show(ban, 1); ban.style.transform = 'scale(' + (1.3 - ((t - 38.2) % 0.5) * 0.6).toFixed(3) + ')'; }
  else if (t >= 53.2 && t < 54.5) { setHTML(ban, '<span class="o" style="color:#7df9ff">⏩ ONDA ' + T.waveAt(t) + '</span>'); show(ban, fadeWin(t, 53.2, 54.5, 0.15)); ban.style.transform = 'scale(1)'; }
  else show(ban, 0);
  // especial (cut-in)
  const ci = $('cutin'); if (!ci._img) { ci._img = 1; $('cutImg').src = PORTRAIT.espadachim; }
  const ck = (t - T.SPECIAL_T + 0.25) / 1.0; show(ci, ck > 0 && ck < 1 ? Math.min(1, ck * 6, (1 - ck) * 6) : 0); ci.style.transform = 'translateX(' + ((ck < 0.15 ? (1 - ck / 0.15) * 1200 : ck > 0.85 ? -(ck - 0.85) / 0.15 * 1200 : -(ck - 0.15) * 60)).toFixed(0) + 'px)';
  // textos das cutscenes
  const ct = $('cutText');
  if (t >= 22.75 && t < 27.55) cutText(t - 22.75, 'LENDÁRIO', '1 em 111', 'Espadachim do Trovão', '#ffd23d', false);
  else if (t >= 70.95 && t < 73.55) cutText(t - 70.95, 'SECRETO', '1 em 2.500', 'Sombra Absoluta', '#ffffff', true);
  else show(ct, 0);
  // vitória
  const vk = t - 75.3; show($('victory'), vk > 0 && t < 77.2 ? Math.min(1, vk * 5, (77.2 - t) * 4) : 0);
  if (vk > 0) { $('victory').querySelector('.vt').style.transform = 'scale(' + easeBack(vk / 0.35).toFixed(3) + ')'; [...$('victory').querySelectorAll('.stars i')].forEach((s, i) => { const k = (vk - 0.35 - i * 0.22) / 0.3; s.style.transform = 'scale(' + (k <= 0 ? 0 : easeBack(k)).toFixed(3) + ') rotate(' + ((1 - clamp(k, 0, 1)) * -90).toFixed(0) + 'deg)'; }); }
  // recompensas
  const rw = $('rewards'); show(rw, fadeWin(t, 77.0, 80.3, 0.25)); rw.style.transform = 'translateX(-50%) scale(' + (0.9 + 0.1 * easeBack((t - 77) / 0.3)).toFixed(3) + ')';
  const REW = [['💰', 'Ouro', '+2.500'], ['💎', 'Fragmentos de Traço', '+5'], ['⭐', 'XP de conta', '+500'], ['🏴‍☠️', 'Nova ilha liberada', 'Arquipélago']];
  setHTML($('rewList'), REW.map((r, i) => { const k = clamp((t - 77.2 - i * 0.8) / 0.3, 0, 1); return '<div class="rew o" style="opacity:' + k.toFixed(2) + ';transform:translateX(' + ((1 - easeOut(k)) * -60).toFixed(0) + 'px)"><span class="ri">' + r[0] + '</span>' + r[1] + '<b>' + r[2] + '</b></div>'; }).join(''));
  // título
  titleScreen(t);
  // flashes, vinheta e fade
  let fl = 0, flc = '#ffffff';
  const flashAt = (a, d, c, s = 1) => { if (t >= a && t < a + d) { fl = Math.max(fl, (1 - (t - a) / d) * s); flc = c; } };
  flashAt(22.6, 0.5, '#fff6c8', 0.9); flashAt(27.5, 0.35, '#ffffff', 0.6); flashAt(T.FURY_T + 0.2, 0.4, '#ff8a1f', 0.55); flashAt(T.SPECIAL_T + 0.25, 0.3, '#cfe8ff', 0.8);
  flashAt(73.55, 0.4, '#ffffff', 0.7); flashAt(T.BOSS_DEATH, 0.5, '#ffffff', 0.8); flashAt(53.2, 0.25, '#ffffff', 0.5);
  for (const p of T.PLACE) flashAt(p.t, 0.18, '#ffffff', 0.25);
  T.LEAKS.forEach(l => flashAt(l, 0.35, '#ff2a3a', 0.35));
  $('flash').style.opacity = fl.toFixed(3); $('flash').style.background = flc;
  show($('vign'), (t < 5 || t > 80) ? 0.9 : cutOn ? 1 : 0.55);
  const fade = t < 0.4 ? 1 - t / 0.4 : t > 82.3 ? (t - 82.3) / 0.7 : 0; $('fade').style.opacity = clamp(fade, 0, 1).toFixed(3);
  cursorAt(t);
}
function cutText(k, big, odds, who, color, dark) {
  const ct = $('cutText'); show(ct, clamp(Math.min(k / 0.2, (2.6 - k) / 0.3), 0, 1));
  if (ct._k !== big) { ct._k = big; $('cutBig').innerHTML = [...big].map(ch => '<span>' + ch + '</span>').join(''); }
  [...$('cutBig').children].forEach((s, i) => { const kk = clamp((k - 0.35 - i * 0.07) / 0.25, 0, 1); s.style.transform = 'translateY(' + ((1 - easeBack(kk)) * -80).toFixed(0) + 'px) scale(' + (0.4 + 0.6 * easeBack(kk)).toFixed(3) + ')'; s.style.opacity = kk; s.style.color = dark ? '#000' : color; s.style.textShadow = dark ? '-4px -4px 0 #fff,4px -4px 0 #fff,-4px 4px 0 #fff,4px 4px 0 #fff,0 0 40px #fff' : '-5px -5px 0 #111,5px -5px 0 #111,-5px 5px 0 #111,5px 5px 0 #111,0 10px 0 #8a5200,0 0 50px ' + color; if (dark && Math.sin(k * 40 + i) > 0.9) s.style.transform += ' translateX(' + (Math.sin(k * 77 + i) * 10).toFixed(0) + 'px)'; });
  const ok = clamp((k - 1.2) / 0.3, 0, 1); $('cutOdds').textContent = odds; $('cutOdds').style.opacity = ok; $('cutOdds').style.color = '#fff'; $('cutOdds').style.textShadow = '-4px -4px 0 #000,4px -4px 0 #000,-4px 4px 0 #000,4px 4px 0 #000,0 0 30px #000,0 0 18px #000'; $('cutOdds').style.transform = 'scale(' + (0.6 + 0.4 * easeBack(ok)).toFixed(3) + ')';
  const wk = clamp((k - 1.6) / 0.3, 0, 1); $('cutWho').textContent = who; $('cutWho').style.opacity = wk; $('cutWho').style.color = dark ? '#fff' : color; $('cutWho').style.textShadow = '-4px -4px 0 #111,4px -4px 0 #111,-4px 4px 0 #111,4px 4px 0 #111';
}
function titleScreen(t) {
  const tt = $('title');
  const on = t < 5.2 ? Math.min(1, (5.2 - t) / 0.4) : t > 80.2 ? Math.min(1, (t - 80.2) / 0.3) : 0;
  show(tt, on); if (!on) return;
  const t0 = t < 6 ? 0.25 : 80.3;
  if (!tt._b) { tt._b = 1; $('t1').innerHTML = [...'ROLAGEM ANIME'].map(c => '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>').join(''); $('t2').innerHTML = [...'DEFESA'].map(c => '<span>' + c + '</span>').join(''); }
  [...$('t1').children, ...$('t2').children].forEach((s, i) => { const k = clamp((t - t0 - i * 0.05) / 0.35, 0, 1); s.style.transform = 'translateY(' + ((1 - easeBack(k)) * -260).toFixed(0) + 'px) rotate(' + ((1 - k) * (i % 2 ? 12 : -12)).toFixed(0) + 'deg)'; s.style.opacity = k; });
  const k3 = clamp((t - t0 - 1.3) / 0.35, 0, 1); const t3 = $('t3'); t3.textContent = t < 6 ? 'Conceito para Roblox' : 'Em breve no Roblox?'; t3.style.opacity = k3; t3.style.transform = 'scale(' + (0.5 + 0.5 * easeBack(k3)).toFixed(3) + ')';
}
function cursorAt(t) {
  const cur = $('cursor'), on = T.CURSOR_SHOW.some(([a, b]) => t >= a && t < b);
  show(cur, on ? 1 : 0); if (!on) { show($('drag'), 0); return; }
  const K = T.CURSOR; const padA = proj(T.PADS.A.x, 0.3, T.PADS.A.z);
  const pt = k => K[k][1] == null ? [padA.x, padA.y] : [K[k][1], K[k][2]];
  let x = pt(0)[0], y = pt(0)[1];
  for (let i = 0; i < K.length; i++) { if (K[i][0] <= t) { [x, y] = pt(i); const n = K[i + 1]; if (n && n[0] > t) { const [nx, ny] = pt(i + 1); const k = smooth((t - K[i][0]) / (n[0] - K[i][0])); x = lerp(x, nx, k); y = lerp(y, ny, k); } } }
  cur.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
  const last = [...K].reverse().find(c => c[0] <= t && (c[3] === 'click' || c[3] === 'down'));
  const rk = last ? (t - last[0]) / 0.35 : 1; const rp = $('ripple'); rp.style.opacity = rk < 1 ? (1 - rk).toFixed(2) : 0; rp.style.transform = 'scale(' + (0.4 + rk).toFixed(2) + ')';
  const dragging = t >= 33.55 && t < 35.3; show($('drag'), dragging ? 0.9 : 0);
  if (dragging) { $('drag').style.transform = 'translate(' + (x - 50).toFixed(0) + 'px,' + (y - 50).toFixed(0) + 'px) rotate(-6deg)'; if (!$('dragImg')._s) { $('dragImg')._s = 1; $('dragImg').src = PORTRAIT.espadachim; } }
}

/* =========================================================
   Quadro
   ========================================================= */
function updateWorld(t) {
  pools.forEach(p => p.begin()); Object.values(HP).forEach(p => p.begin());
  const cam = camAt(t); camera.position.set(...cam.p); camera.lookAt(...cam.l); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  // escurecer nas cutscenes
  const dimL = (t >= 22.6 && t < 27.55) ? 0.35 : 1, dimS = (t >= 70.9 && t < 73.6) ? 0.06 : 1, dim = Math.min(dimL, dimS);
  hemi.intensity = 1.15 * dim; sun.intensity = 2.2 * dim;
  scene.background = dimS < 1 ? new THREE.Color('#050505') : dimL < 1 ? new THREE.Color('#1a1408') : SKY;
  scene.fog.color.set(dimS < 1 ? '#050505' : dimL < 1 ? '#1a1408' : '#cfeaff');
  // altar
  const inCut = (t >= 22.6 && t < 27.6) || (t >= 70.9 && t < 73.6); crystal.visible = altarRing.visible = altar.userData.sign.visible = !inCut; crystal.rotation.y = t * 1.4; crystal.position.y = 4.3 + Math.sin(t * 2) * 0.2; altarRing.rotation.z = t * 0.8;
  const rsB = rollState(t, 'big') || rollState(t, 'mini');
  const crCol = rsB ? (rsB.rar.dark ? '#ffffff' : rsB.rar.c) : '#4ab8ff';
  crystal.material.emissive.set(crCol); crystal.material.emissiveIntensity = rsB && rsB.spin ? 1.5 + Math.sin(t * 40) * 0.5 : 1.2;
  altarRing.material.color.set(crCol);
  altarLight.intensity = rsB ? 30 : 0; altarLight.color.set(crCol);
  if ((t >= 22.6 && t < 27.55) || (t >= 70.95 && t < 73.55)) { altarLight.intensity = t < 30 ? 90 : 25; altarLight.color.set(t < 30 ? '#ffe6a0' : '#ffffff'); altarLight.position.set(T.ALTAR.x + 2.5, 5, T.ALTAR.z + 3); } else altarLight.position.set(T.ALTAR.x, 4, T.ALTAR.z);
  // feixe de rolagem no altar
  const beamAt = (a, b, color, rad, op) => { if (t < a || t > b) return; const k = (t - a) / (b - a); const m = P.beam.get(); setC(m, color, op * Math.min(1, k * 6, (1 - k) * 5)); m.scale.set(rad * (1 + Math.sin(t * 30) * 0.05), 60, rad); m.position.set(T.ALTAR.x, 30, T.ALTAR.z); };
  for (const r of T.ROLLS) { const end = r.t + r.dur; const c = T.RAR[T.UNITS[r.res].rar]; if (r.res !== 'aprendiz') beamAt(end - 0.05, end + (r.cut ? 0.4 : 0.9), c.dark ? '#ffffff' : c.c, r.cut ? 2.2 : 1.1, 0.55); }
  beamAt(22.6, 23.4, '#ffd23d', 2.0, 0.55); beamAt(23.4, 27.55, '#ffd23d', 2.6, 0.12); beamAt(70.95, 71.6, '#ffffff', 1.8, 0.45);
  // castelo e portal
  castle.userData.flag.rotation.y = Math.sin(t * 3) * 0.25; portal.userData.disc.material.opacity = 0.45 + Math.sin(t * 4) * 0.15; portal.rotation.x = 0;
  // avatar
  const av = avatarPos(t); avatar.visible = t >= 4.9 && t < 33.3 && !(t >= 22.6 && t < 27.6); avatar.position.set(av.x, 0, av.z); avatar.rotation.y = av.ang; pose(avatar, { t, walk: av.walk, bob: 1, raise: (t >= 12.8 && t < 13.3) || (t >= 16.9 && t < 17.2) });
  // cutscenes: unidade em cima do altar
  const cutUnit = (ch, a, b) => { const on = t >= a && t < b; ch.visible = on; if (!on) return; const k = t - a; ch.position.set(T.ALTAR.x, 1.7 + Math.max(0, 1.6 - k * 1.4) * -1 + Math.min(1.6, k * 1.4) * 0 , T.ALTAR.z); ch.position.y = lerp(-0.5, 2.9, easeOut(k / 1.0)) + Math.sin(k * 2.5) * 0.15; ch.rotation.y = Math.atan2(camera.position.x - T.ALTAR.x, camera.position.z - T.ALTAR.z) + Math.sin(k * 2.2) * 0.35; pose(ch, { t, atk: k > 1.4 && k < 2.0 ? (k - 1.4) / 0.6 : 0 }); auraUpdate(ch, t, 1); };
  cutUnit(CUTU.espadachim, 22.75, 27.55); cutUnit(CUTU.sombra, 70.95, 73.55);
  for (const [a, b, c1, c2] of [[22.75, 27.55, '#ffe066', '#ffffff'], [70.95, 73.55, '#ffffff', '#000000']]) if (t >= a && t < b) for (let j = 0; j < 18; j++) { const ph = ((t - a) * 0.5 + j / 18) % 1, an = j * 2.4 + t * 0.8; const m = (c2 === '#000000' && j % 2) ? P.solid.get() : P.cube.get(); if (m.material.blending !== undefined && P.cube.items.includes(m)) setC(m, j % 2 ? c2 : c1, 1 - ph); else { m.material.color.set('#000000'); m.material.opacity = 1 - ph; } m.scale.setScalar(0.18); m.position.set(T.ALTAR.x + Math.cos(an) * (1.6 + ph), 1.8 + ph * 5, T.ALTAR.z + Math.sin(an) * (1.6 + ph)); m.rotation.set(t * 3 + j, t * 2, 0); }
  if (false) bolt(T.ALTAR.x + Math.sin(i * 2.4 + Math.floor(t * 12)) * 4, 7, T.ALTAR.z - 2 + Math.cos(i * 1.7) * 1.5, T.ALTAR.x + Math.sin(i * 2.4) * 2.4, 1.8, T.ALTAR.z - 1 + Math.cos(i * 1.7), '#fff6a0', 0.035, Math.floor(t * 12) + i);
  if (t >= 70.95 && t < 73.55) { const k = t - 70.95; for (let i = 0; i < 3; i++) { const rr = ((k * 0.9 + i / 3) % 1); const m = P.ring.get(); setC(m, i % 2 ? '#000000' : '#ffffff', (1 - rr) * 0.9); m.material.blending = THREE.NormalBlending; m.scale.setScalar(1 + rr * 7); m.position.set(T.ALTAR.x, 1.8, T.ALTAR.z); } }
  // unidades no mapa
  for (const p of T.PLACE) {
    const ch = UNIT[p.key], pad = T.PADS[p.pad], fall = 0.45;
    const on = t >= p.t - fall && !(t >= 70.9 && t < 73.6 && p.key !== 'sombra');
    ch.visible = on && t < 80.5; if (!ch.visible) continue;
    const kf = clamp((t - (p.t - fall)) / fall, 0, 1);
    const lv = T.lvlOf(p.key, t);
    ch.scale.setScalar(0.56 * (1 + lv * 0.05));
    ch.position.set(pad.x, 0.35 + (1 - kf * kf) * 18, pad.z);
    // ataque mais recente
    let atk = 0, face = null, lunge = 0;
    for (let i = T.ATKS.length - 1; i >= 0; i--) { const a = T.ATKS[i]; if (a.t > t) continue; if (t - a.t > 1.2) break; if (a.key === p.key) { if (face == null) face = Math.atan2(a.tx - pad.x, a.tz - pad.z); if (t - a.t < 0.32) { atk = (t - a.t) / 0.32; if (a.kind === 'punch') lunge = Math.sin(atk * Math.PI) * 1.4; } break; } }
    if (face == null) face = p.key === 'espadachim' && t >= 58 && t < 65 ? 0.3 : Math.atan2(T.ALTAR.x - pad.x, T.ALTAR.z - pad.z) + Math.PI;
    if (p.key === 'espadachim' && t >= T.SPECIAL_T - 0.3 && t < T.SPECIAL_T + 0.8) { atk = clamp((t - T.SPECIAL_T + 0.3) / 0.6, 0, 1); }
    if (p.key === 'sombra' && t >= T.VOID_T - 0.2 && t < T.VOID_T + 0.6) atk = clamp((t - T.VOID_T + 0.2) / 0.5, 0, 1);
    ch.rotation.y = face; ch.position.x += Math.sin(face) * lunge; ch.position.z += Math.cos(face) * lunge;
    pose(ch, { t, atk, ph: pad.x });
    if (ch.userData.aura) auraUpdate(ch, t, kf);
    if (ch.userData.lvl) levelUpdate(ch, t, lv);
    // anel de impacto ao cair + feixe da raridade
    const c = T.RAR[T.UNITS[p.key].rar], col = c.dark ? '#ffffff' : c.c;
    if (t >= p.t - fall && t < p.t) { const m = P.beam.get(); setC(m, col, 0.45); m.scale.set(1.1, 40, 1.1); m.position.set(pad.x, 20, pad.z); }
    if (t >= p.t && t < p.t + 0.6) { const k = (t - p.t) / 0.6; for (let j = 0; j < 2; j++) { const m = P.ring.get(); setC(m, j ? '#ffffff' : (c.dark ? '#000000' : col), (1 - k) * 0.6); m.material.blending = c.dark && !j ? THREE.NormalBlending : THREE.AdditiveBlending; m.scale.setScalar(1 + k * (3 + j * 1.2)); m.position.set(pad.x, 0.42, pad.z); }
      for (let j = 0; j < 10; j++) { const m = P.solid.get(); m.material.color.set(j % 2 ? '#8a6a4a' : '#5a8a3a'); m.material.opacity = 1 - k; const a = j * 0.63; m.scale.setScalar(0.3); m.position.set(pad.x + Math.cos(a) * k * 3.2, 0.3 + Math.sin(k * Math.PI) * 1.6, pad.z + Math.sin(a) * k * 3.2); m.rotation.set(k * 5, j, 0); } }
    // círculo de alcance
    const rngOn = (t >= p.t && t < p.t + 2.4 && t < 40) || (p.key === 'espadachim' && t >= 34.0 && t < 35.4) || (p.key === 'maga' && t >= 47.6 && t < 49) || (p.key === 'espadachim' && t >= 58.8 && t < 63.9);
    if (rngOn) { const m = P.disc.get(); m.material.color.set(col); m.material.opacity = 0.16; m.scale.setScalar(T.UNITS[p.key].range); m.position.set(pad.x, 0.4, pad.z); const r = P.ring.get(); setC(r, col, 0.7); r.material.blending = THREE.AdditiveBlending; r.scale.setScalar(T.UNITS[p.key].range * 1.0); r.position.set(pad.x, 0.42, pad.z); }
  }
  // "fantasma" do Espadachim enquanto arrasta (mostra onde vai cair)
  if (t >= 33.9 && t < 34.95) { const m = P.disc.get(); m.material.color.set('#ffc23d'); m.material.opacity = 0.32; m.scale.setScalar(T.UNITS.espadachim.range); const rr = P.ring.get(); setC(rr, '#ffc23d', 0.9); rr.material.blending = THREE.AdditiveBlending; rr.scale.setScalar(T.UNITS.espadachim.range); rr.position.set(T.PADS.A.x, 0.42, T.PADS.A.z); m.position.set(T.PADS.A.x, 0.4, T.PADS.A.z); }
  // orbe da Maga voando do altar até o espaço D
  if (t >= 46.95 && t < 47.1 + 0.45) { const k = clamp((t - 46.95) / 0.6, 0, 1); const a = T.ALTAR, d = T.PADS.D; const m = P.orb.get(); setC(m, '#d69bff', 1); m.scale.setScalar(0.8); m.position.set(lerp(a.x, d.x, k), 5 + Math.sin(k * Math.PI) * 8, lerp(a.z, d.z, k)); }
  // inimigos
  T.ENEMIES.forEach((e, i) => {
    if (e.boss) return;
    const ch = ENEMYM[i]; const dead = e.dead != null && t >= e.dead;
    const vis = t >= e.spawn && t < e.until && (!dead || t < e.dead + 0.35) && !(t >= 70.9 && t < 73.6);
    ch.visible = vis; if (!vis) return;
    const p = T.enemyPos(e, Math.min(t, e.dead != null ? e.dead : t));
    ch.position.set(p.x, 0.25, p.z); ch.rotation.y = p.ang;
    const base = 0.5 * (T.ENEMY[e.type].scale || 1);
    const lastHit = e.hits.filter(h => h[0] <= t).pop();
    const hk = lastHit ? clamp((t - lastHit[0]) / 0.12, 0, 1) : 1;
    if (dead) { const k = (t - e.dead) / 0.35; ch.scale.setScalar(base * (1 - k)); ch.position.y = 0.25 + k * 1.2; ch.rotation.y += k * 6; }
    else ch.scale.set(base * (1 + (1 - hk) * 0.18), base * (1 - (1 - hk) * 0.15), base * (1 + (1 - hk) * 0.18));
    pose(ch, { t: t + e.id * 0.37, walk: dead ? 0 : 1, bob: 1 });
    if (!dead && t >= e.spawn && t - e.spawn < 0.4) ch.scale.multiplyScalar(easeOut((t - e.spawn) / 0.4));
    // poeira da morte
    if (dead) { const k = (t - e.dead) / 0.35; for (let j = 0; j < 8; j++) { const m = P.solid.get(); m.material.color.set(j % 2 ? '#ffffff' : '#c8ccd6'); m.material.opacity = 1 - k; m.scale.setScalar(0.35 * (1 - k * 0.5)); const a = j * 0.8; m.position.set(p.x + Math.cos(a) * k * 2, 0.8 + k * 1.5, p.z + Math.sin(a) * k * 2); } }
    // barra de vida
    const hp = T.enemyHp(e, t);
    if (!dead && hp < e.hp0 && e.type !== 'veloz') { const s = proj(p.x, 2.9 * (T.ENEMY[e.type].scale || 1), p.z); if (s.ok) { const d = HP.hp.get(); d.style.left = s.x + 'px'; d.style.top = s.y + 'px'; setHTML(d, '<i style="width:' + (hp / e.hp0 * 100).toFixed(0) + '%;background:' + (hp / e.hp0 > 0.5 ? '#4be07f' : hp / e.hp0 > 0.25 ? '#ffd23d' : '#ff4d5a') + '"></i>'); } }
  });
  // chefão
  const B = T.ENEMIES.find(e => e.boss);
  const bVis = t >= B.spawn - 0.5 && t < T.BOSS_DEATH + 0.5 && !(t >= 70.9 && t < 73.6);
  boss.visible = bVis; barrier.visible = barrierWire.visible = false;
  if (bVis) {
    const dh = B.d0 + (Math.min(t, T.BOSS_DEATH) - B.spawn) * B.speed;
    const ent = clamp((t - (B.spawn - 0.5)) / 0.8, 0, 1);
    const dk = t > T.BOSS_DEATH ? (t - T.BOSS_DEATH) / 0.5 : 0;
    const hp = T.posAt(dh); const head = boss.userData.head;
    head.position.set(hp.x, 2.6 + Math.sin(t * 3) * 0.2, hp.z); head.rotation.y = hp.ang + Math.sin(t * 2) * 0.2; head.scale.setScalar(ent * (1 - dk));
    boss.userData.tongue.scale.z = Math.sin(t * 9) > 0.3 ? 1 : 0.2;
    bossSegs.forEach((s, i) => { const p = T.posAt(dh - 1.4 - i * 1.25); const sw = Math.sin(t * 4 - i * 0.6) * 0.6; s.position.set(p.x + Math.cos(p.ang) * sw, 1.0 + Math.abs(Math.sin(t * 4 - i * 0.6)) * 0.3, p.z - Math.sin(p.ang) * sw); s.rotation.y = p.ang; s.scale.setScalar(ent * (1 - dk) * (1.9 - i * 0.07)); s.visible = dh - 1.4 - i * 1.25 > -3; });
    if (t >= T.BARRIER[0] && t < T.BARRIER[1]) { barrier.visible = barrierWire.visible = true; const k = (t - T.BARRIER[0]) / (T.BARRIER[1] - T.BARRIER[0]); const s = (k < 0.1 ? easeBack(k / 0.1) : k > 0.9 ? (1 - k) / 0.1 : 1) * (1 + Math.sin(t * 8) * 0.03); for (const m of [barrier, barrierWire]) { m.position.set(hp.x, 2.6, hp.z); m.scale.setScalar(s); m.rotation.y = t; } }
    // morte do chefão
    if (t >= T.BOSS_DEATH && t < T.BOSS_DEATH + 1.4) { const k = (t - T.BOSS_DEATH) / 1.4; for (let j = 0; j < 3; j++) { const m = P.ball.get(); setC(m, ['#ffffff', '#ffd23d', '#b45cff'][j], (1 - k) * 0.8); m.scale.setScalar(1 + k * (6 + j * 3)); m.position.set(hp.x, 2.5, hp.z); }
      for (let j = 0; j < 26; j++) { const m = P.solid.get(); m.material.color.set(j % 3 ? '#7a3ac8' : '#ffd23d'); m.material.opacity = 1 - k * 0.6; const a = j * 0.9, sp = 4 + (j % 5) * 2; m.scale.setScalar(0.6); m.position.set(hp.x + Math.cos(a) * k * sp, 2 + Math.sin(k * Math.PI) * (4 + j % 4) - k * 2, hp.z + Math.sin(a) * k * sp); m.rotation.set(k * 9, j, k * 4); } }
  }
  // ataques das unidades
  for (const a of T.ATKS) {
    const age = t - a.t; if (age < 0) continue; if (age > 1.0) continue;
    const from = { x: a.pad.x, y: 2.0, z: a.pad.z };
    const big = 1 + (a.lvl || 0) * 0.12;
    if (a.kind === 'proj' && age < a.travel) { const k = age / a.travel; const m = P.kunai.get(); m.position.set(lerp(from.x, a.tx, k), lerp(2.0, 1.3, k) + Math.sin(k * Math.PI) * 0.8, lerp(from.z, a.tz, k)); m.lookAt(a.tx, 1.3, a.tz); m.rotateY(Math.PI); }
    if (a.kind === 'boom') {
      if (age < a.travel) { const k = age / a.travel; const m = P.orb.get(); setC(m, '#d69bff', 1); m.scale.setScalar(0.55); m.position.set(lerp(from.x, a.tx, k), 2.6 + Math.sin(k * Math.PI) * 3, lerp(from.z, a.tz, k)); m.rotation.set(t * 6, t * 4, 0); }
      else if (age < a.travel + 0.4) { const k = (age - a.travel) / 0.4; const m = P.ball.get(); setC(m, '#c88aff', (1 - k) * 0.8); m.scale.setScalar(0.6 + k * 2.6); m.position.set(a.tx, 1.2, a.tz); for (let j = 0; j < 6; j++) { const c = P.cube.get(); setC(c, j % 2 ? '#ffffff' : '#ff8ad0', 1 - k); c.scale.setScalar(0.25); const an = j * 1.05; c.position.set(a.tx + Math.cos(an) * k * 2.6, 1.2 + k * 2, a.tz + Math.sin(an) * k * 2.6); } }
    }
    if (a.kind === 'slash' && age >= a.travel && age < a.travel + 0.28) { const k = (age - a.travel) / 0.28; for (let j = 0; j < (a.lvl >= 3 ? 2 : 1); j++) { const m = P.slash.get(); setC(m, j ? '#7df9ff' : '#ffffff', (1 - k)); m.scale.setScalar(big * (0.9 + k * 0.4) * (j ? 1.25 : 1)); m.position.set(a.tx, 1.4, a.tz); m.rotation.set(Math.PI / 2 - 0.4, 0, -1.2 + k * 2.6 + j * 0.5); } bolt(from.x, 2.4, from.z, a.tx, 1.4, a.tz, '#bfe4ff', 0.06 * (1 - k), t * 30); }
    if (a.kind === 'punch' && age >= a.travel && age < a.travel + 0.35) { const k = (age - a.travel) / 0.35; const m = P.ring.get(); setC(m, '#ff9a3a', 1 - k); m.material.blending = THREE.AdditiveBlending; m.scale.setScalar(0.6 + k * 2.4); m.position.set(a.tx, 0.6, a.tz); const b = P.ball.get(); setC(b, '#ffd23d', (1 - k) * 0.7); b.scale.setScalar(0.4 + k * 0.9); b.position.set(a.tx, 1.4, a.tz); }
    if (a.kind === 'void' && age >= a.travel && age < a.travel + 0.5) { const k = (age - a.travel) / 0.5; const d = P.dark.get(); d.material.opacity = 1 - k; d.scale.setScalar(1.6 * Math.sin(k * Math.PI) + 0.2); d.position.set(a.tx, 1.8, a.tz); const r = P.ring.get(); setC(r, '#ffffff', 1 - k); r.material.blending = THREE.AdditiveBlending; r.scale.setScalar(3 - k * 2.5); r.position.set(a.tx, 1.8, a.tz); }
  }
  // fúria: onda laranja pelo mapa
  if (t >= T.FURY_T && t < T.FURY_T + 0.9) { const k = (t - T.FURY_T) / 0.9; for (let j = 0; j < 2; j++) { const m = P.ring.get(); setC(m, j ? '#ffe066' : '#ff6a1a', (1 - k) * 0.9); m.material.blending = THREE.AdditiveBlending; m.scale.setScalar(2 + k * (40 - j * 8)); m.position.set(-13, 0.5, -4); } }
  // especial do Espadachim: raio do céu + cortes
  if (t >= T.SPECIAL_T && t < T.SPECIAL_T + 0.9) {
    const k = (t - T.SPECIAL_T) / 0.9, hp = T.posAt(B.d0 + (t - B.spawn) * B.speed);
    for (let i = 0; i < 4; i++) bolt(hp.x + Math.sin(i * 3 + t * 40) * 1.5, 30, hp.z + Math.cos(i * 2 + t * 40) * 1.5, hp.x, 1.5, hp.z, i % 2 ? '#ffffff' : '#9fd0ff', 0.45 * (1 - k), t * 60 + i);
    const m = P.ball.get(); setC(m, '#cfe8ff', (1 - k) * 0.85); m.scale.setScalar(2 + k * 6); m.position.set(hp.x, 2, hp.z);
    for (let j = 0; j < 3; j++) { const s = P.slash.get(); setC(s, j % 2 ? '#7df9ff' : '#ffffff', 1 - k); s.scale.setScalar(2.4 + j * 0.6); s.position.set(hp.x, 2.2 + j * 0.4, hp.z); s.rotation.set(Math.PI / 2 - 0.5 + j * 0.4, 0, k * 5 + j * 2); }
  }
  // especial da Sombra: buraco negro
  if (t >= T.VOID_T && t < T.BOSS_DEATH + 0.2) {
    const k = (t - T.VOID_T) / (T.BOSS_DEATH + 0.2 - T.VOID_T), hp = T.posAt(B.d0 + (Math.min(t, T.BOSS_DEATH) - B.spawn) * B.speed);
    const d = P.dark.get(); d.material.opacity = 1; d.scale.setScalar(0.5 + k * 3.8); d.position.set(hp.x, 2.6, hp.z);
    for (let j = 0; j < 4; j++) { const rr = ((k * 2 + j / 4) % 1); const r = P.ring.get(); setC(r, j % 2 ? '#ffffff' : '#bbbbbb', 1 - rr); r.material.blending = THREE.AdditiveBlending; r.scale.setScalar(9 - rr * 8); r.position.set(hp.x, 2.6, hp.z); r.rotation.x = -Math.PI / 2 + j * 0.4; }
  }
  // moedas
  for (const c of T.COINS) {
    const age = t - c.t; if (age < 0 || age > 1.1) continue;
    const n = c.big ? 18 : 3;
    for (let j = 0; j < n; j++) { const m = P.coin.get(); const a = j * 2.1 + c.x, sp = c.big ? 1.5 + (j % 4) : 0.9; const k = age / 1.1; m.position.set(c.x + Math.cos(a) * sp * k * 2, 1.0 + Math.sin(Math.min(1, k * 1.6) * Math.PI) * (2.2 + (j % 3) * 0.6) + (k > 0.6 ? (k - 0.6) * 6 : 0), c.z + Math.sin(a) * sp * k * 2); m.rotation.set(Math.PI / 2, 0, age * 12 + j); m.scale.setScalar(c.big ? 1.3 : 1); m.material.opacity = 1; }
    if (age < 0.9) { const s = proj(c.x, 3.3 + age * 2, c.z); if (s.ok) { const d = HP.g.get(); d.style.left = s.x + 'px'; d.style.top = s.y + 'px'; d.style.opacity = (1 - age / 0.9).toFixed(2); d.style.fontSize = (c.big ? 54 : 28) + 'px'; d.textContent = '+' + fmt(c.v) + ' 💰'; } }
  }
  // números de dano
  for (const h of T.HITS) {
    const age = t - h.t; if (age < 0 || age > 0.75) continue;
    const s = proj(h.x + Math.sin(h.t * 50) * 0.5, 2.6 + age * 2.4, h.z); if (!s.ok) continue;
    const d = HP.dmg.get(); d.className = 'dmg' + (h.crit ? ' crit' : ''); d.style.left = s.x + 'px'; d.style.top = s.y + 'px';
    d.style.opacity = (age < 0.55 ? 1 : 1 - (age - 0.55) / 0.2).toFixed(2); d.style.color = h.col === '#f4f4f4' ? '#ffffff' : h.col;
    d.style.transform = 'translate(-50%,-50%) scale(' + (age < 0.12 ? 0.5 + age / 0.12 * 0.9 : 1.4 - Math.min(0.4, (age - 0.12) * 1.5)).toFixed(2) + ')';
    d.textContent = (h.crit ? 'CRÍTICO! ' : '') + fmt(h.dmg);
  }
  // etiquetas 3D
  const tag = (x, y, z, txt, bg, a, b) => { if (t < a || t > b) return; const s = proj(x, y, z); if (!s.ok) return; const d = HP.tag.get(); d.style.left = s.x + 'px'; d.style.top = s.y + 'px'; d.style.background = bg; d.style.opacity = Math.min(1, (t - a) / 0.2, (b - t) / 0.2).toFixed(2); d.textContent = txt; };
  tag(T.PADS.L1.x, 1.6, T.PADS.L1.z, '🔒 Espaço · 💰 25.000', '#3a3d48', 36.4, 39.8);
  tag(T.BASE.x, 7.5, T.BASE.z, '🏰 Base: 20 vidas', '#c41e3a', 7.0, 10.4);
  tag(portal.position.x, 5.8, portal.position.z, 'Inimigos saem daqui', '#5a2a9a', 7.0, 10.4);
  tag(T.PADS.D.x, 3.4, T.PADS.D.z, 'Maga Estelar · Épico', '#b45cff', 47.6, 49.2);
  tag(T.PADS.E.x, 3.6, T.PADS.E.z, 'Sombra Absoluta · SECRETO', '#000000', 73.9, 75.6);
  // confete de vitória
  if (t >= 75.3 && t < 77.4) { const k = t - 75.3; for (let j = 0; j < 60; j++) { const m = P.cube.get(); setC(m, ['#ff5a8a', '#ffe066', '#4be07f', '#3d9bff', '#b45cff'][j % 5], 1); m.material.blending = THREE.NormalBlending; m.scale.set(0.35, 0.08, 0.25); const x0 = -24 + (j * 37 % 32), z0 = -14 + (j * 53 % 16); m.position.set(x0 + Math.sin(k * 2 + j) * 1.5, 22 - k * (6 + j % 5) , z0); m.rotation.set(k * 5 + j, k * 3, j); } }
  pools.forEach(p => p.end()); Object.values(HP).forEach(p => p.end());
}
function auraUpdate(ch, t, k) {
  const A = ch.userData.aura; A.ring.rotation.z = t * 1.5; A.ring2.rotation.z = -t; A.ring.scale.setScalar(k); A.ring2.scale.setScalar(k);
  A.sp.forEach((m, i) => { const a = t * 2 + i * 1.05, ph = (t * 0.7 + i / 6) % 1; m.position.set(Math.cos(a) * 2.2, 0.5 + ph * 6, Math.sin(a) * 2.2); m.rotation.set(t * 3, t * 2, 0); m.visible = k > 0.5; });
}
function levelUpdate(ch, t, lv) {
  const L = ch.userData.lvl;
  L.ring.visible = lv >= 1; L.ring.rotation.z = t; L.ring.material.color.set(['#ffffff', '#7df9ff', '#4be07f', '#b45cff', '#ff8ad0', '#ffd23d'][lv]);
  L.runes.forEach((m, i) => { m.visible = lv >= 2; const a = t * 1.8 + i * Math.PI / 4; m.position.set(Math.cos(a) * 2.6, 0.3, Math.sin(a) * 2.6); m.rotation.y = -a; });
  L.aura.visible = lv >= 3; L.aura.material.opacity = 0.09 + Math.sin(t * 4) * 0.03; L.aura.material.color.set(lv >= 5 ? '#ffd23d' : '#b45cff');
  L.parts.forEach((m, i) => { m.visible = lv >= 4; const ph = (t * 0.8 + i / 10) % 1, a = i * 2.3; m.position.set(Math.cos(a) * 1.8, ph * 7, Math.sin(a) * 1.8); m.material.opacity = 1 - ph; });
  L.crown.visible = lv >= 5;
  // brilho ao subir de nível
  const c = T.UPG_CLICKS.filter(x => x <= t).pop();
  if (c != null && t - c < 0.6) { const k = (t - c) / 0.6; const m = P.ring.get(); setC(m, '#ffe066', 1 - k); m.material.blending = THREE.AdditiveBlending; m.scale.setScalar(1.5 + k * 5); m.position.set(ch.position.x, 0.5, ch.position.z); const b = P.beam.get(); setC(b, '#ffe066', (1 - k) * 0.22); b.scale.set(1.2, 12, 1.2); b.position.set(ch.position.x, 6, ch.position.z); }
}
function bolt(x1, y1, z1, x2, y2, z2, color, thick, seed) {
  if (thick <= 0.005) return;
  let px = x1, py = y1, pz = z1; const n = 6;
  for (let i = 1; i <= n; i++) {
    const k = i / n, j = i === n ? 0 : 1;
    const nx = lerp(x1, x2, k) + Math.sin(seed * 3.1 + i * 7.7) * 0.9 * j, ny = lerp(y1, y2, k) + Math.sin(seed * 2.3 + i * 5.1) * 0.5 * j, nz = lerp(z1, z2, k) + Math.cos(seed * 2.9 + i * 6.3) * 0.9 * j;
    const m = P.bolt.get(); setC(m, color, 1); const len = Math.hypot(nx - px, ny - py, nz - pz);
    m.position.set((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2); m.scale.set(thick * 3, thick * 3, len); m.lookAt(nx, ny, nz);
    px = nx; py = ny; pz = nz;
  }
}

window.renderAt = function (t) { updateWorld(t); updateHUD(t); fx2d.style.opacity = cutOnG(t) ? 0 : 1; renderer.render(scene, camera); return true; };
window.__ready = (async () => { await document.fonts.load('900 40px Inter'); await document.fonts.ready; makePortraits(); window.renderAt(0); return true; })();
