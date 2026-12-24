import * as THREE from 'three';
import { Kit, sign } from './kit.js';
import { place } from '../world/places.js';
const PEACH = ['#f3a8bd', '#ee93ae', '#f7bccb'];
export function station(w) {
  const p = place('station'), k = new Kit(w, p.x, p.z, p.rot), W = 97;
  k.box('pave', 0, 0, 0, 200, .3, 74, { c: 0xe8e4dc }); k.box('glass', 0, .3, -4, 186, 19, 54, { col: 1 }); k.box('white', 0, 9.4, -4, 187, .9, 55);
  for (let i = -15; i <= 15; i++) { if (Math.abs(i) < 4) continue; const x = i * 6.1; k.surf('white', (u, v) => [x + (u - .5) * (.5 + 2.6 * Math.sin(v * Math.PI * .5) ** 3), .3 + v * 20.5, 24.5 + Math.sin(v * 1.6) * 5 + Math.abs(u - .5)], 4, 8); } // 花瓣状立柱
  const top = (u, v, t) => { const a = u * 2 - 1, y = 21 + 9.5 * Math.exp(-((a * 2.5) ** 2)) * (.55 + .45 * v) + 3.6 * Math.abs(a) ** 3 + Math.sin(v * Math.PI) * 1.2; return [a * (W + 5), y - t * 1.8 * (1 - Math.abs(a) ** 8) * (1 - Math.abs(v * 2 - 1) ** 8), -36 + 78 * v]; };
  k.surf('white', (u, v) => top(u, v, 0), 56, 14); k.surf('white', (u, v) => top(u, v, 1), 56, 14, 0xe6e6e2); // 双曲屋面
  for (const a of [-62, -31, 0, 31, 62]) { const r = a * Math.PI / 180, len = a ? 25 : 29, f = (m, dz) => (u, v) => { const q = Math.sin(Math.PI * v ** .72) ** .8 * (10.5 + m), x = (u - .5) * q, y = v * (len + m * .4), z = 31 + v * v * 7 - ((u - .5) * 2) ** 2 * 1.8 + dz + Math.abs(a) * -.02; return [x * Math.cos(r) + y * Math.sin(r), 3 + y * Math.cos(r) - x * Math.sin(r), z]; }; k.surf('glass', f(0, 0), 8, 18, 0xf6b9c9); for (const e of [0, 1]) k.surf('white', (u, v) => f(.7, .12)(e ? 1 - u * .05 : u * .05, v), 1, 18, 0xfff4f4); for (const e of [.33, .67]) k.surf('white', (u, v) => f(0, .1)(e + (u - .5) * .018, v), 1, 18); for (let j = 1; j < 9; j++) k.surf('white', (u, v) => f(0, .1)(u, j / 9 + (v - .5) * .007), 8, 1); } // 玻璃桃花
  k.box('solid', 0, .3, 24, 30, 5, 1, { c: 0x2b3338 }); k.box('white', 0, 0, 29, 34, .5, 9);
  for (let i = -5; i <= 5; i++) k.box('white', i * 22 / 2, 10, -90, 1.1, 10, 116, { c: 0xeeeeea }); k.box('glass', 0, 10.5, -90, 118, 8, 116); k.box('white', 0, 18.5, -90, 124, 1, 122); k.box('white', 0, 9.6, -90, 120, .9, 118); // 跨线候车厅
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) k.cyl('stone', i * 27, 0, -48 - j * 23, .8, .8, 9.7, 10, { c: 0xdddcd6 });
  k.box('pave', 0, .02, 112, 170, .08, 96, { c: 0xd9d2c6 }); for (let i = -3; i <= 3; i++) k.box('stone', i * 22, .1, 112, .5, .03, 92, { c: 0x9a8f86 }); k.cyl('stone', 0, .1, 112, 13, 13, .7, 40, { c: 0xe8dcd6 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.surf('white', (u, v) => { const q = Math.sin(Math.PI * v ** .8) * 5, r = 1 + v * 9; return [Math.sin(a) * r + Math.cos(a) * (u - .5) * q, .8 + v * v * 5, 112 + Math.cos(a) * r - Math.sin(a) * (u - .5) * q]; }, 5, 8, 0xf0a9bb); } // 广场花形雕塑
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const [x, z] = k.at(s * (46 + j * 14), 72 + i * 9.5); w.pink.push([x, z, 6 + (i * 7 % 3), PEACH[(i + j) % 3]]); }
  k.done(); const [sx, sz] = k.at(0, 43); sign(w, '常德站', sx, 34.5, sz, p.rot, 7, { color: '#d8201c', font: '"Microsoft YaHei",sans-serif', glow: 2.2 });
  // 站台、雨棚、列车
  const q = new Kit(w, 0, 0), info = [];
  for (const a of w.map.plats) { const P = []; for (let i = 0; i < a.length - 2; i += 2) P.push([a[i] / 10, a[i + 1] / 10]); let bl = 0, A = 0, e = null; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const l = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (l > bl) { bl = l; e = [P[i], P[j]]; } } for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1]; const wd = Math.min(12, Math.max(6, Math.abs(A) / 2 / bl)), cx = P.reduce((s, v) => s + v[0], 0) / P.length, cz = P.reduce((s, v) => s + v[1], 0) / P.length, mx = (e[0][0] + e[1][0]) / 2, mz = (e[0][1] + e[1][1]) / 2, ry = Math.atan2(-(e[1][1] - e[0][1]), e[1][0] - e[0][0]); if (Math.hypot(mx - p.x, mz - p.z) > 500) continue;
    const d = new Kit(w, mx, mz, ry); d.box('pave', 0, 0, 0, bl, 1.15, wd, { col: 1, walk: true, c: 0xdedad2 }); for (const s of [-1, 1]) d.box('solid', 0, 1.15, s * (wd / 2 - .7), bl, .02, .25, { c: 0xe0b020 }); d.box('white', 0, 7, 0, bl * .9, .35, wd + 2.4); for (let x = -bl * .44; x < bl * .44; x += 18) d.cyl('white', x, 1.15, 0, .3, .3, 5.9, 8, { col: 1 }); d.done(); info.push({ mx, mz, ry, wd, bl }); }
  info.sort((a, b) => a.mz - b.mz); for (const i of [1, 4, 6]) { const o = info[i]; if (!o) continue; const c = Math.cos(o.ry), s = Math.sin(o.ry), off = o.wd / 2 + 2.1; train(w, o.mx + s * off, o.mz + c * off, o.ry, i === 4 ? 0x1f7a70 : 0xb5402f); }
}
function train(w, x, z, ry, col) { // 原创涂装动车
  const k = new Kit(w, x, z, ry), N = 8, LN = 25.2;
  for (let i = 0; i < N; i++) { const cx = (i - (N - 1) / 2) * LN, end = i === 0 ? -1 : i === N - 1 ? 1 : 0, sec = (u, t) => { const f = end ? Math.max(0, (end * (t - .5) * LN - (LN / 2 - 9)) / 9) : 0, n = 1 - f * f * .72, a = u * 6.283, C = Math.cos(a), S = Math.sin(a), sx = Math.sign(C) * Math.abs(C) ** .45, sy = Math.sign(S) * Math.abs(S) ** .5; return [cx + (t - .5) * (LN - .3), 1 + (sy + 1) * 1.45 * n, sx * 1.62 * (1 - f * f * .45)]; }; k.surf('white', sec, 22, end ? 14 : 1); k.box('solid', cx - end * 4, 2.55, 0, LN - (end ? 10 : 2), .85, 3.29, { c: 0x1b2329 }); k.box('solid', cx - end * 4, 1.75, 0, LN - (end ? 8 : .5), .22, 3.3, { c: col }); k.box('solid', cx, .4, 0, LN - 3, .7, 2.6, { c: 0x3a3d40 }); }
  k.done(); w.box(x, z, N * LN, 3.3, ry, 4);
}
