import * as THREE from 'three';
import { Kit, sign } from './kit.js';
import { yizhong } from './yizhong.js';
import { ll } from '../world/places.js';
function trackTex() { const c = document.createElement('canvas'); c.width = 1024; c.height = 548; const g = c.getContext('2d'), rr = (m, s, f, lw) => { g.beginPath(); g.roundRect(m, m, 1024 - m * 2, 548 - m * 2, 274 - m); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1.6; g.stroke(); } }; rr(2, null, '#a9452f'); for (let i = 0; i <= 8; i++) rr(6 + i * 7, '#e9ded4'); rr(66, null, '#4c7a35'); g.save(); g.beginPath(); g.rect(210, 84, 604, 380); g.clip(); for (let i = 0; i < 12; i++) { g.fillStyle = i & 1 ? '#4f8238' : '#467632'; g.fillRect(210 + i * 51, 84, 51, 380); } g.restore(); g.strokeStyle = '#f0f0ea'; g.lineWidth = 3; g.strokeRect(222, 94, 580, 360); g.beginPath(); g.moveTo(512, 94); g.lineTo(512, 454); g.stroke(); g.beginPath(); g.arc(512, 274, 50, 0, 7); g.stroke(); for (const x of [222, 718]) g.strokeRect(x, 184, 84, 180); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function campus(w) {
  const tt = trackTex(), tm = new THREE.MeshStandardMaterial({ map: tt, roughness: .95, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); w.trackMat = tm;
  const oval = (x, z, a, b, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), tm); m.position.set(x, .06, z); m.rotation.y = ry; m.receiveShadow = true; w.scene.add(m); }; w.oval = oval;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#3c4246'; for (let i = 0; i < 16; i++) g.fillRect(i * 8 + 2, 2, 2.6, 62); g.fillRect(0, 6, 128, 4); g.fillRect(0, 54, 128, 4); const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace; const bm = new THREE.MeshStandardMaterial({ map: bt, alphaTest: .4, side: 2, roughness: .6 }), wm = new THREE.MeshStandardMaterial({ map: w.tex.bd, color: new THREE.Color().setScalar(w.gain.bd), roughness: .95 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1);
  for (const s of w.map.schools) {
    const P = []; for (let i = 0; i < s.p.length; i += 2) P.push([s.p[i] / 10, s.p[i + 1] / 10]); const G = s.gate && [s.gate[0] / 10, s.gate[1] / 10, s.gate[2] / 1000], yz = s.id === 888547542, F = [];
    for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 6), a = Math.atan2(-(bz - az), bx - ax); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (G && Math.hypot(x - G[0], z - G[1]) < (yz ? 24 : 11) || w.roadAt(x, z, 2.5) || w.waterAt(x, z)) continue; F.push([x, z, a]); w.box(x, z, 6, .3, a, 2.3); } }
    if (F.length) { const a = new THREE.InstancedMesh(new THREE.BoxGeometry(6, .75, .28).translate(0, .37, 0), wm, F.length), b = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 1.6).translate(0, 1.5, 0), bm, F.length); F.forEach((f, i) => { M.compose(V.set(f[0], 0, f[1]), Q.setFromAxisAngle(U, f[2]), O); a.setMatrixAt(i, M); b.setMatrixAt(i, M); }); a.computeBoundingSphere(); b.computeBoundingSphere(); w.scene.add(a, b); w.chunk(P[0][0], P[0][1]).m.push([a, .45, 0], [b, .45, 0]); }
    if (s.track) oval(s.track[0] / 10, s.track[1] / 10, s.track[2] / 10, s.track[3] / 10, s.track[4] / 1000);
    if (!G) continue; const k = new Kit(w, G[0], G[1], G[2]);
    if (!yz) { for (const x of [-7, 7]) k.box('stone', x, 0, 0, 1.5, 5.4, 1.5, { c: 0xd8cfc0, col: 1 }); k.box('stone', 0, 5.2, 0, 17, 1.7, 1.1, { c: 0xa8483a }); k.box('white', 9.8, 0, -2.5, 3.6, 3, 3.6, { col: 1 }); k.box('glass', 9.8, 1.1, -.68, 3, 1.2, .1); k.box('metal', -3.4, 0, 0, 6, 1.2, .3, { c: 0xc8ccd0, col: 1 }); k.done(); const [x, z] = k.at(0, .58); sign(w, s.n, x, 6.05, z, G[2], Math.min(1.25, 15 / s.n.length * 1.1), { color: '#ffe9b0', glow: .8 }); }
    else { yizhong(w, G, P); track(w); }
  }
}
// 市一中的操场跑道：由地图上的操场轮廓求中心和朝向
function track(w) {
  let best = null, bl = 0; for (const a of w.map.areas) if (a[0] === 'pitch' || a[0] === 'track') { const q = []; for (let i = 1; i < a.length; i += 2) q.push([a[i] / 10, a[i + 1] / 10]); const c = q.reduce((s, v) => [s[0] + v[0] / q.length, s[1] + v[1] / q.length], [0, 0]), [ox, oz] = ll(29.0386, 111.6912); if (Math.hypot(c[0] - ox, c[1] - oz) < 60 && q.length > bl) { bl = q.length; best = [q, c]; } }
  if (best) { const [q, c] = best; let xx = 0, zz = 0, xz = 0; for (const [a, b] of q) { xx += (a - c[0]) ** 2; zz += (b - c[1]) ** 2; xz += (a - c[0]) * (b - c[1]); } w.oval(c[0], c[1], 174, 93, -.5 * Math.atan2(2 * xz, xx - zz)); }
}
