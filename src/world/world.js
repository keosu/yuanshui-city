import * as THREE from 'three';
import { BOUND as B, PLACES } from './places.js';
import { buildFacades, facadeMaterial, L, FH, BW, uni } from './facade.js';
const CH = 400, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const hash = i => { let t = Math.imul(i + 0x6D2B79F5 ^ i >>> 15, 1 | i); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const RIVER_Y = -6.5, LAKE_Y = -1.3;
export class Grid { // 空间哈希
  constructor(s) { this.s = s; this.m = new Map(); }
  k(i, j) { return (i + 4096) * 8192 + j + 4096; }
  add(x0, z0, x1, z1, o) { const s = this.s; for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) { const k = this.k(i, j); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(o); } }
  at(x, z) { return this.m.get(this.k(Math.floor(x / this.s), Math.floor(z / this.s))) || []; }
}
export class World {
  constructor(scene, map) { this.scene = scene; this.map = map; this.col = new Grid(40); this.seg = new Grid(50); this.chunks = new Map(); this.view = 2200; this.extra = []; this.trees = map.trees; this.pink = []; this.tick = []; }
  async build(say) {
    const T = new THREE.TextureLoader(), tex = async (n, srgb, rep = 1) => { const t = await T.loadAsync('tex/' + n + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.setScalar(rep); return t; };
    const [ad, an, pd, gd, cd, bd, rd, rn] = await Promise.all([tex('asphalt_d', 1), tex('asphalt_n'), tex('paving_d', 1), tex('grass_d', 1), tex('concrete_d', 1), tex('brick_d', 1), tex('rooftile_d', 1), tex('rooftile_n')]);
    this.tex = { ad, an, pd, gd, cd, bd, rd, rn }; { const c = document.createElement('canvas'), i = cd.image; c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.filter = 'grayscale(.85) contrast(.55) brightness(1.25)'; g.drawImage(i, 0, 0); cd.image = c; cd.needsUpdate = true; } this.gain = {}; for (const [k, want] of [['cd', .5], ['pd', .42], ['bd', .26], ['rd', .2]]) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(this.tex[k].image, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += ((d[i] + d[i + 1] + d[i + 2]) / 765) ** 2.2; this.gain[k] = want / (s / 1024); }
    say('绘制楼房立面'); buildFacades(); this.fac = facadeMaterial(true); this.facM = facadeMaterial(false);
    say('铺设路网'); this.prepRoads(); this.ground(); this.water(); this.roads(); this.rails();
  }
  finish() { this.buildings(); this.realBlds(); this.treesLamps(); }
  // ---- 地面与水 ----
  mesh(pos, idx, mat, extra = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1])); if (idx) g.setIndex(idx); if (!extra.normal) g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); this.scene.add(m); return m; }
  flat(t, y) { const p = [], n = []; for (let i = 0; i < t.v.length; i += 2) { p.push(t.v[i] / 10, y, t.v[i + 1] / 10); n.push(0, 1, 0); } const ix = []; for (let i = 0; i < t.ix.length; i += 3) { const [a, b, c] = [t.ix[i], t.ix[i + 1], t.ix[i + 2]], X = k => t.v[k * 2], Z = k => t.v[k * 2 + 1]; (X(b) - X(a)) * (Z(c) - Z(a)) - (Z(b) - Z(a)) * (X(c) - X(a)) > 0 ? ix.push(a, c, b) : ix.push(a, b, c); } return [p, ix, { normal: [n, 3] }]; }
  ground() {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), X = x => (x - B.x0) / (B.x1 - B.x0) * S, Z = z => (z - B.z0) / (B.z1 - B.z0) * S, M = this.map;
    g.fillStyle = 'rgb(255,0,0)'; g.fillRect(0, 0, S, S); // r 草地 g 铺装 b 泥地
    g.fillStyle = g.strokeStyle = 'rgb(0,255,0)'; g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < M.gen.length; i += 8) { if (M.gen[i + 6] === 6) continue; g.save(); g.translate(X(M.gen[i] / 10), Z(M.gen[i + 1] / 10)); g.rotate(-M.gen[i + 5] / 1000); const w = (M.gen[i + 2] / 10 + 20) / 6.6, d = (M.gen[i + 3] / 10 + 22) / 6.6; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); }
    for (const r of M.roads) { if (r.c < 1) continue; g.lineWidth = (r.w / 10 + 9) / 6.6; g.beginPath(); for (let i = 0; i < r.p.length; i += 5) g[i ? 'lineTo' : 'moveTo'](X(r.p[i + 1] / 10), Z(r.p[i + 2] / 10)); g.stroke(); }
    const poly = (a, s) => { g.beginPath(); for (let i = s; i < a.length; i += 2) g[i > s ? 'lineTo' : 'moveTo'](X(a[i] / 10), Z(a[i + 1] / 10)); g.closePath(); g.fill(); };
    for (const a of M.areas) if (a[0] === 'school') { g.fillStyle = 'rgb(70,185,0)'; poly(a, 1); } else if (a[0] === 'park') { g.fillStyle = 'rgb(255,0,0)'; poly(a, 1); }
    const paved = PLACES.filter(p => p.r && p.id !== 'simalou').map(p => Array.from({ length: 28 }, (_, i) => [(p.x + Math.cos(i / 14 * Math.PI) * p.r) * 10, (p.z + Math.sin(i / 14 * Math.PI) * p.r) * 10]).flat()); { const p = PLACES[0], a = Math.cos(p.rot), b = Math.sin(p.rot); paved.push([[-110, -40], [110, -40], [110, 175], [-110, 175]].flatMap(([x, z]) => [(p.x + x * a + z * b) * 10, (p.z - x * b + z * a) * 10])); }
    for (const e of paved) { g.fillStyle = 'rgb(0,255,0)'; poly(e, 0); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; this.maskTex = t;
    const mat = new THREE.MeshStandardMaterial({ roughness: .95 }); mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uM: { value: t }, uG: { value: this.tex.gd }, uP: { value: this.tex.pd } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D uM,uG,uP;').replace('#include <map_fragment>', `
        vec3 mk=texture2D(uM,vec2((vW.x-(${B.x0}.))/${B.x1 - B.x0}.,(vW.y-(${B.z0}.))/${B.z1 - B.z0}.)).rgb;
        vec3 gr=texture2D(uG,vW/5.).rgb*.7+texture2D(uG,vW/37.).rgb*.5; gr*=vec3(.42,.56,.27); vec3 pv=texture2D(uP,vW/4.).rgb*(.72+.5*texture2D(uP,vW/61.).r);
        diffuseColor.rgb=mix(gr,pv,smoothstep(.35,.65,mk.g));`);
    };
    const [p, ix, ex] = this.flat(M.ground, 0); const m = this.mesh(p, ix, mat, ex); m.receiveShadow = true;
    // 岸坡
    const bm = new THREE.MeshStandardMaterial({ map: this.tex.cd, color: new THREE.Color(.62, .6, .52).multiplyScalar(this.gain.cd), roughness: .95, side: 2 }), bp = [], bu = [], bi = [];
    for (const b of M.banks) { const lv = b[0], n = (b.length - 1) / 2, P = i => [b[1 + i * 2] / 10, b[2 + i * 2] / 10], wd = lv ? 13 : 3.5, dp = lv ? -8 : -2.4; let s = 0; const st = bp.length / 3; for (let i = 0; i < n; i++) { const a = P(Math.max(0, i - 1)), c = P(Math.min(n - 1, i + 1)), o = P(i), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (i) { const e = P(i - 1); s += Math.hypot(o[0] - e[0], o[1] - e[1]); } bp.push(o[0], .02, o[1], o[0] + (c[1] - a[1]) / l * wd, dp, o[1] - (c[0] - a[0]) / l * wd); bu.push(s / 6, 0, s / 6, wd / 6); if (i) { const k = st + i * 2; bi.push(k - 2, k - 1, k, k, k - 1, k + 1); } } }
    this.mesh(bp, bi, bm, { uv: [bu, 2] }).receiveShadow = true;
    // 水面查询栅格
    const w = this.wg = document.createElement('canvas'); w.width = 2720; w.height = 2656; const k = w.getContext('2d', { willReadFrequently: true }); k.fillStyle = '#000'; k.fillRect(0, 0, 2720, 2656);
    for (const [t, col] of [[M.river, '#f00'], [M.lake, '#0f0']]) { k.fillStyle = k.strokeStyle = col; k.beginPath(); for (let i = 0; i < t.ix.length; i += 3) for (let j = 0; j < 3; j++) { const a = t.ix[i + j] * 2; k[j ? 'lineTo' : 'moveTo']((t.v[a] / 10 - B.x0) / 5, (t.v[a + 1] / 10 - B.z0) / 5); } k.fill('nonzero'); }
    const d = k.getImageData(0, 0, 2720, 2656).data; this.wd = new Uint8Array(2720 * 2656); for (let i = 0; i < this.wd.length; i++) this.wd[i] = d[i * 4] > 128 ? 1 : d[i * 4 + 1] > 128 ? 2 : 0; this.wg = null;
  }
  waterAt(x, z) { const i = (x - B.x0) / 5 | 0, j = (z - B.z0) / 5 | 0; return i < 0 || j < 0 || i >= 2720 || j >= 2656 ? 0 : this.wd[j * 2720 + i]; }
  water() {
    const S = 256, d = new Uint8Array(S * S * 4), h = (x, y) => { let v = 0; for (const [a, b, p, w] of [[1, 2, 0, 1], [3, -1, 1.3, .7], [-4, 5, 2.1, .5], [7, 3, .4, .4], [-9, 8, 3, .28], [13, -11, 5, .2], [17, 19, 1, .14]]) v += w * Math.sin((x * a + y * b) / S * 6.2832 + p + 1.4 * Math.sin((x * b - y * a) / S * 6.2832)); return v; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = h(x - 1, y) - h(x + 1, y), b = h(x, y - 1) - h(x, y + 1), k = (y * S + x) * 4; v1.set(a * 2.2, b * 2.2, 1).normalize(); d[k] = v1.x * 127 + 128; d[k + 1] = v1.y * 127 + 128; d[k + 2] = v1.z * 127 + 128; d[k + 3] = 255; }
    const n = new THREE.DataTexture(d, S, S); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.minFilter = THREE.LinearMipmapLinearFilter; n.magFilter = THREE.LinearFilter; n.generateMipmaps = true; n.anisotropy = 8; n.needsUpdate = true;
    const ut = { value: 0 }; this.tick.push((dt, t) => ut.value = t);
    for (const [t, y, col] of [[this.map.river, RIVER_Y, 0x4b5a4a], [this.map.lake, LAKE_Y, 0x35524c]]) {
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .1, metalness: .05, envMapIntensity: 1.5 }); mat.onBeforeCompile = s => {
        s.uniforms.uN = { value: n }; s.uniforms.uT = ut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D uN; uniform float uT;').replace('#include <normal_fragment_maps>', `vec2 a=texture2D(uN,vW/23.+vec2(uT*.012,uT*.02)).xy*2.-1.+texture2D(uN,vW/61.-vec2(uT*.01,uT*.006)).xy*2.-1.; float ds=1./(1.+length(vViewPosition)*.004); normal=normalize((viewMatrix*vec4(a.x*.13*ds,1.,a.y*.13*ds,0.)).xyz);`);
      };
      const [p, ix, ex] = this.flat(t, y); this.mesh(p, ix, mat, ex).receiveShadow = true;
    }
  }
  // ---- 道路 ----
  prepRoads() {
    const M = this.map, G = this.nodes = [], at = this.adj = []; this.R = M.roads.map((r, ri) => {
      const p = []; let s = 0; for (let i = 0; i < r.p.length; i += 5) { const o = { id: r.p[i], x: r.p[i + 1] / 10, z: r.p[i + 2] / 10, y: r.p[i + 3] / 10, j: r.p[i + 4] / 10 }; if (p.length) { const a = p.at(-1); s += Math.hypot(o.x - a.x, o.z - a.z); } o.s = s; p.push(o); G[o.id] = o; }
      return { ri, c: r.c, one: r.o, w: r.w / 10, br: r.b, name: M.names[r.n], p, len: s };
    });
    this.big = new Map(); for (const r of this.R) r.p.forEach((n, i) => { if (!n.j) return; let a = this.big.get(n.id); if (!a) this.big.set(n.id, a = []); a.push([r.ri, r.c, r.w, i && i < r.p.length - 1 ? 2 : 1]); });
    for (const r of this.R) for (let i = 0; i + 1 < r.p.length; i++) {
      const a = r.p[i], b = r.p[i + 1], e = { r, a, b, l: Math.hypot(b.x - a.x, b.z - a.z) || .01 }, h = r.w / 2 + 1; this.seg.add(Math.min(a.x, b.x) - h, Math.min(a.z, b.z) - h, Math.max(a.x, b.x) + h, Math.max(a.z, b.z) + h, e);
      if (r.c >= 0 && r.c !== 1) { (at[a.id] ||= []).push({ to: b.id, r, l: e.l }); if (!r.one) (at[b.id] ||= []).push({ to: a.id, r, l: e.l }); }
    }
  }
  roadAt(x, z, pad = .3, maxY = 1e9) { let best = null, bd = 1e9; for (const e of this.seg.at(x, z)) { const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, t = Math.max(0, Math.min(1, ((x - e.a.x) * dx + (z - e.a.z) * dz) / (e.l * e.l))), d = Math.hypot(x - e.a.x - dx * t, z - e.a.z - dz * t); if (d <= e.r.w / 2 + pad) { const y = e.a.y + (e.b.y - e.a.y) * t; if (y <= maxY && d - e.r.c < bd) { bd = d - e.r.c; best = { e, t, d, y }; } } } return best; }
  heightAt(x, z, cur = 0) { const w = this.waterAt(x, z); let y = w === 1 ? -9 : w === 2 ? -3 : 0; for (const e of this.seg.at(x, z)) { if (e.a.y < .05 && e.b.y < .05 && !w) continue; const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, t = Math.max(0, Math.min(1, ((x - e.a.x) * dx + (z - e.a.z) * dz) / (e.l * e.l))); if (Math.hypot(x - e.a.x - dx * t, z - e.a.z - dz * t) > e.r.w / 2 + .6) continue; const h = e.a.y + (e.b.y - e.a.y) * t + .05; if (h <= cur + 1.7 && h > y) y = h; } for (const o of this.col.at(x, z)) if (o.top !== undefined && o.walk && o.top <= cur + .6 && o.top > y && this.inBox(o, x, z)) y = o.top; return y; }
  inBox(o, x, z) { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.c - dz * o.s) <= o.hw && Math.abs(dx * o.s + dz * o.c) <= o.hd; }
  roads() {
    const T = new Map(), tile = (x, z) => { const k = Math.floor(x / 850) + ',' + Math.floor(z / 850); let t = T.get(k); if (!t) T.set(k, t = { p: [], n: [], r: [], i: [], sp: [], su: [], si: [], cp: [], cu: [], ci: [] }); return t; };
    const quad = (P, U, I, a, b, c, d, ua, ub, uc, ud) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); U.push(...ua, ...ub, ...uc, ...ud); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); };
    const piers = [];
    for (const r of this.R) {
      const P = r.p, hw = r.w / 2, cut = [], lift = .03 + r.c * .012, lanes = Math.max(1, Math.round((r.w - .6) / (r.one ? 3.5 : 3.5)));
      for (const n of P) { const o = n.j && (this.big.get(n.id) || []).filter(q => q[0] !== r.ri); if (!o || !o.length) continue; const w = Math.max(...o.map(q => q[1] >= 3 ? q[2] : 0)); if (!w) { cut.push([n.s - 3, n.s + 3, 0]); continue; } const zb = r.c >= 4 && !r.br && n.y < .3 && o.some(q => q[1] >= 4) && (this.big.get(n.id).reduce((a, q) => a + q[3], 0) > 2); cut.push([n.s - w / 2 - 1.5, n.s + w / 2 + 1.5, 1, zb]); }
      const br = new Set(P.map(n => n.s)); for (const [a, b, k, z] of cut) { for (const v of [a, b]) if (v > .2 && v < r.len - .2) br.add(v); if (z) for (const v of [a - 4, b + 4]) if (v > .2 && v < r.len - .2) br.add(v); }
      const ss = [...br].sort((a, b) => a - b); let i = 0; const at = s => { while (i < P.length - 2 && P[i + 1].s < s - 1e-4) i++; while (i > 0 && P[i].s > s) i--; const a = P[i], b = P[i + 1], l = b.s - a.s || 1, t = (s - a.s) / l; let nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, k = 1; const v = Math.abs(s - a.s) < 1e-3 && i > 0 ? i : Math.abs(s - b.s) < 1e-3 && i + 2 < P.length ? i + 1 : -1; if (v > 0) { const p = P[v - 1], q = P[v], u = P[v + 1], l1 = q.s - p.s || 1, l2 = u.s - q.s || 1, ax = -(q.z - p.z) / l1, az = (q.x - p.x) / l1, bx = -(u.z - q.z) / l2, bz = (u.x - q.x) / l2, m = Math.hypot(ax + bx, az + bz) || 1; nx = (ax + bx) / m; nz = (az + bz) / m; k = Math.min(1.6, 1 / Math.max(.4, nx * ax + nz * az)); } return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, nx: nx * k, nz: nz * k, s }; };
      let A = at(ss[0]);
      for (let q = 1; q < ss.length; q++) {
        const E = at(ss[q]), mid = (A.s + E.s) / 2, C = cut.find(c => mid > c[0] && c[1] > mid), Z = !C && cut.find(c => c[3] && mid > c[0] - 4 && mid < c[1] + 4), fl = r.c < 2 ? 0 : C ? (C[2] ? 0 : 1) : Z ? 2 : 1, t = tile(A.x, A.z), o = (e, w, y) => [e.x + e.nx * w, e.y + y, e.z + e.nz * w];
        const k = t.p.length / 3; for (const e of [A, E]) for (const sd of [-1, 1]) { t.p.push(...o(e, sd * hw, lift)); t.n.push(0, 1, 0); t.r.push(sd * hw, e.s, hw, (r.one ? 100 : 0) + lanes * 4 + fl); } t.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
        const hi = Math.max(A.y, E.y);
        if (hi > .35) { // 高架：护栏、箱梁/挡墙、桥墩
          const low = r.br ? e => Math.max(-1.5, -e.y) : e => -e.y;
          for (const sd of [-1, 1]) { const w = sd * hw, w2 = sd * (hw + .35), top = C && C[2] || r.c < 2 ? .02 : .8; quad(t.cp, t.cu, t.ci, o(A, w2, low(A)), o(E, w2, low(E)), o(A, w2, top), o(E, w2, top), [A.s / 5, 0], [E.s / 5, 0], [A.s / 5, .5], [E.s / 5, .5]); if (top > .5) { quad(t.cp, t.cu, t.ci, o(A, w, 0), o(E, w, 0), o(A, w, top), o(E, w, top), [A.s / 5, 0], [E.s / 5, 0], [A.s / 5, .2], [E.s / 5, .2]); quad(t.cp, t.cu, t.ci, o(A, w, top), o(E, w, top), o(A, w2, top), o(E, w2, top), [A.s / 5, 0], [E.s / 5, 0], [A.s / 5, .07], [E.s / 5, .07]); } }
          if (r.br) { quad(t.cp, t.cu, t.ci, o(A, -hw - .3, low(A)), o(E, -hw - .3, low(E)), o(A, hw + .3, low(A)), o(E, hw + .3, low(E)), [A.s / 5, 0], [E.s / 5, 0], [A.s / 5, hw / 2.5], [E.s / 5, hw / 2.5]); for (let s = Math.ceil(A.s / 32) * 32; s < E.s; s += 32) { const f = (s - A.s) / (E.s - A.s || 1), x = A.x + (E.x - A.x) * f, z = A.z + (E.z - A.z) * f, y = A.y + (E.y - A.y) * f; const wa = this.waterAt(x, z); if (y > 3.2 && (wa !== 1 || Math.floor(s / 32) % 3 === 0)) piers.push([x, wa === 1 ? -9 : wa ? -3 : 0, z, y - 1.4, Math.atan2(-A.nz, A.nx), r.w * (wa === 1 ? .8 : .55), wa === 1]); } }
        } else if (r.c >= 3 && !(C && C[2])) { // 人行道
          for (const sd of r.one ? [1] : [1, -1]) { const w = sd * (hw + .02), w2 = sd * (hw + 2.7), y = .16; const [a0, b0] = sd > 0 ? [w2, w] : [w, w2]; quad(t.sp, t.su, t.si, o(A, a0, y), o(E, a0, y), o(A, b0, y), o(E, b0, y), [A.s / 2.5, 0], [E.s / 2.5, 0], [A.s / 2.5, 1.07], [E.s / 2.5, 1.07]); quad(t.cp, t.cu, t.ci, o(A, w, 0), o(E, w, 0), o(A, w, y), o(E, w, y), [A.s / 5, 0], [E.s / 5, 0], [A.s / 5, .05], [E.s / 5, .05]); }
        }
        A = E;
      }
    }
    const rm = this.roadMat = new THREE.MeshStandardMaterial({ map: this.tex.ad, normalMap: this.tex.an, roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    rm.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; varying vec4 vR;').replace('#include <uv_vertex>', 'vR=aR; vMapUv=vNormalMapUv=position.xz/5.;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; float ln(float d,float w){ float f=fwidth(d); return 1.-smoothstep(w-f*.5,w+f,abs(d)); }')
        .replace('#include <map_fragment>', `vec3 as=texture2D(map,vMapUv).rgb*.62; as*=.8+.45*texture2D(map,vMapUv*.13).g; float one=step(50.,vR.w), k=floor(vR.w-one*100.+.5), la=floor(k/4.), fl=k-la*4., mk=0., ye=0.; float u=vR.x, hw=vR.z;
        if(fl>.5&&fl<1.5&&hw>2.6){ float e=hw-.35; mk=max(mk,ln(abs(u)-e,.075)); float dash=step(fract(vR.y/9.),.42); float lw=(2.*hw-.6)/la; for(int i=1;i<8;i++){ if(float(i)>=la) break; float c=-hw+.3+lw*float(i); if(one<.5&&abs(c)<lw*.3) ye=max(ye,la>3.?max(ln(u-.14,.07),ln(u+.14,.07)):ln(u,.075)*dash); else mk=max(mk,ln(u-c,.07)*dash); } }
        if(fl>1.5) mk=step(fract(u/1.1),.5)*step(abs(u),hw-.4);
        float wear=.55+.6*texture2D(map,vMapUv*.7).r; as=mix(as,vec3(.78),mk*wear); as=mix(as,vec3(.78,.5,.08),ye*wear); diffuseColor.rgb=as;`);
    };
    const sm = new THREE.MeshStandardMaterial({ map: this.tex.pd, color: 0xc4beb4, roughness: .92 }), cm = this.concMat = new THREE.MeshStandardMaterial({ map: this.tex.cd, color: new THREE.Color(.84, .83, .8).multiplyScalar(this.gain.cd), roughness: .9, side: 2 });
    for (const t of T.values()) { this.mesh(t.p, t.i, rm, { normal: [t.n, 3], aR: [t.r, 4], uv: [t.p.filter((_, i) => i % 3 < 2), 2] }).receiveShadow = true; if (t.si.length) { const n = new Float32Array(t.sp.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; const m = this.mesh(t.sp, t.si, sm, { normal: [n, 3], uv: [t.su, 2] }); m.receiveShadow = true; } if (t.ci.length) { const m = this.mesh(t.cp, t.ci, cm, { uv: [t.cu, 2] }); m.receiveShadow = true; m.castShadow = true; } }
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), cm, piers.length); piers.forEach(([x, y0, z, h, a, w, wet], i) => { pm.setMatrixAt(i, m4.compose(v1.set(x, y0, z), q4.setFromAxisAngle(UP, a), v2.set(w, h - y0, wet ? 3.4 : 1.6))); if (!wet) this.box(x, z, w, 1.6, a, h); }); pm.castShadow = true; pm.frustumCulled = false; this.scene.add(pm);
  }
  rails() {
    const p = [], u = [], ix = [], rp = [], ri = []; const strip = (P, I, U, a, b, w0, w1, y, s) => { const k = P.length / 3; for (const e of [a, b]) for (const w of [w0, w1]) { P.push(e.x + e.nx * w, e.y + y, e.z + e.nz * w); U?.push(e.s / 1.2, w / 4.4 + .5); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); };
    const deck = [], di = [];
    for (const r of this.map.rails) { const q = []; let s = 0; for (let i = 0; i < r.p.length; i += 3) { const o = { x: r.p[i] / 10, z: r.p[i + 1] / 10, y: r.p[i + 2] / 10 }; if (q.length) s += Math.hypot(o.x - q.at(-1).x, o.z - q.at(-1).z); o.s = s; q.push(o); } q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; o.nx = -(b.z - a.z) / l; o.nz = (b.x - a.x) / l; }); for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1]; strip(p, ix, u, a, b, -2.2, 2.2, .1); for (const g of [-.72, .72]) strip(rp, ri, null, a, b, g - .05, g + .05, .28); if (Math.max(a.y, b.y) > .5) for (const [w, y0, y1] of [[-2.6, .6, -1.4], [2.6, .6, -1.4]]) { const k = deck.length / 3; deck.push(a.x + a.nx * w, a.y + y0, a.z + a.nz * w, b.x + b.nx * w, b.y + y0, b.z + b.nz * w, a.x + a.nx * w, a.y + y1, a.z + a.nz * w, b.x + b.nx * w, b.y + y1, b.z + b.nz * w); di.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } }
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6f6a62'; g.fillRect(0, 0, 64, 128); for (let i = 0; i < 1800; i++) { const v = 70 + Math.random() * 90 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(Math.random() * 64, Math.random() * 128, 2, 2); } g.fillStyle = '#a5a29b'; g.fillRect(18, 22, 26, 84); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.mesh(p, ix, new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: 2 }), { uv: [u, 2] }).receiveShadow = true; this.mesh(rp, ri, new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: .8, roughness: .35, side: 2 })); if (di.length) this.mesh(deck, di, this.concMat);
  }
  // ---- 碰撞 ----
  box(x, z, w, d, ry, top = 50, walk = false) { const o = { x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), top, walk }, r = Math.hypot(w, d) / 2; this.col.add(x - r, z - r, x + r, z + r, o); return o; }
  collide(p, r, y = 0) { let hit = null; for (const o of this.col.at(p.x, p.z)) { if (y > o.top - .5 || o.walk || o.bot > y + 2) continue; const dx = p.x - o.x, dz = p.z - o.z; let a = dx * o.c - dz * o.s, b = dx * o.s + dz * o.c; const ca = Math.max(-o.hw, Math.min(o.hw, a)), cb = Math.max(-o.hd, Math.min(o.hd, b)); let ex = a - ca, ez = b - cb, d = Math.hypot(ex, ez); if (d >= r) continue; if (d < 1e-5) { const px = o.hw - Math.abs(a), pz = o.hd - Math.abs(b); if (px < pz) { ex = Math.sign(a) || 1; ez = 0; d = -px; } else { ex = 0; ez = Math.sign(b) || 1; d = -pz; } } else { ex /= d; ez /= d; } const k = r - d, nx = ex * o.c + ez * o.s, nz = -ex * o.s + ez * o.c; p.x += nx * k; p.z += nz * k; hit = { nx, nz, k }; } return hit; }
  // ---- 楼房 ----
  addBld(x, z, w, d, h, ry, type, seed = hash(x * 7 + z * 13 | 0) * 1000 | 0) { this.map.gen.push(x * 10, z * 10, w * 10, d * 10, h * 10, ry * 1000, type, seed); }
  chunk(x, z) { const i = Math.floor(x / CH), j = Math.floor(z / CH), k = i + ',' + j; let c = this.chunks.get(k); if (!c) this.chunks.set(k, c = { x: (i + .5) * CH, z: (j + .5) * CH, body: [], det: [], gab: [], trees: [], lamps: [], m: [] }); return c; }
  buildings() {
    const g = this.map.gen, tint = [[1, .97, .9], [.95, .93, .9], [1, .93, .82], [.9, .95, .98], [1, .9, .85], [.93, .98, .92], [1.05, 1.03, 1]];
    for (let i = 0; i < g.length; i += 8) {
      const x = g[i] / 10, z = g[i + 1] / 10, w = g[i + 2] / 10, d = g[i + 3] / 10, h = g[i + 4] / 10, a = g[i + 5] / 1000, ty = g[i + 6], sd = g[i + 7], c = this.chunk(x, z), h1 = hash(sd * 31 + i), h2 = hash(sd * 17 + i + 5), t = tint[h1 * 7 | 0], cs = Math.cos(a), sn = Math.sin(a);
      const shop = ty === 2 || ty === 7 || ty === 0 && h2 < .25 || ty === 6 && h2 < .2 || ty === 4 && h2 < .3 ? 1 : 0; c.body.push([x, 0, z, w, h, d, a, ty, sd, L.ROOF, shop, t]); this.box(x, z, w, d, a, h);
      const det = (lx, y, lz, ww, hh, dd, lay, sh = 0, col = t, ro = L.ROOF) => c.det.push([x + lx * cs + lz * sn, y, z - lx * sn + lz * cs, ww, hh, dd, a, lay, sd, ro, sh, col]);
      const gab = (hh, ov, col) => c.gab.push([x, h, z, w + ov, hh, d + ov, a, ty === 9 ? L.WOOD : ty === 10 ? L.YINZI : L.PLAIN, sd, L.TILE, 0, col]);
      if (ty === 6) { h1 < .7 ? gab(2.4, 1, h2 < .4 ? [1.5, .75, .6] : [1, 1.05, 1.1]) : det(0, h, 0, w * .4, 2.6, d * .4, L.PLAIN); }
      else if (ty === 9) { gab(2.8, 2.2, [.95, .95, 1]); det(0, 3.1, d / 2 + .7, w * .96, .25, 1.6, L.WOOD, 0, [.8, .7, .6]); }
      else if (ty === 10) { gab(3, .2, [.9, .92, .95]); for (const sx of [-1, 1]) for (const [q, e] of [[.5, 3.6], [.28, 4.6]]) det(sx * (w / 2 - .1), h - .5, 0, .5, e, d * q * 2 + .3, L.PLAIN, 0, [1.1, 1.1, 1.08], L.TILE); }
      else {
        if (ty === 0 && h1 < .45) gab(2.6, .8, h2 < .5 ? [1.5, .62, .48] : [.75, .95, 1.25]); else if (ty !== 5) { det((h1 - .5) * w * .4, h, 0, Math.min(8, w * .3), 3, d * .45, L.PLAIN); if (ty === 0 || ty === 4 || ty === 1) det((h2 - .5) * w * .7, h, d * .2, 2.2, 1.9, 2.2, L.METAL, 0, [1.1, 1.1, 1.1]); for (const s of [-1, 1]) { det(0, h, s * (d / 2 - .15), w, .9, .3, L.PLAIN); det(s * (w / 2 - .15), h, 0, .3, .9, d, L.PLAIN); } }
        if (ty === 0 || ty === 4 || ty === 1) { const n = Math.max(2, Math.round(w / 11)), y0 = shop ? 3.6 : 3, bh = Math.floor((h - y0) / 3) * 3; for (let k = 0; k < n; k++) det((k + .5) / n * w - w / 2, y0, d / 2 + .6, 3.6, bh, 1.25, L.BALC, 0, t); }
        if (shop) det(0, 3.55, d / 2 + .5, w, .16, 1.1, L.PLAIN, 0, [.7, .7, .72]);
        if (ty === 3) det(0, h, 0, w * .7, 4.5, d * .7, L.METAL); if (ty === 8) { det(w * .5 + 2.2, 0, 0, 4.4, h + 2, d * .8, L.SCHOOL); }
        if (ty === 3 || ty === 7) det(0, 0, d / 2 + 2, w * .35, .5, 4, L.PLAIN), det(0, 4.2, d / 2 + 2.4, w * .35, .5, 4.8, L.PLAIN);
      }
    }
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), gb = new THREE.BufferGeometry(); // 双坡屋顶
    { const p = [-.5, 0, .5, .5, 0, .5, -.5, 1, 0, .5, 1, 0, .5, 0, -.5, -.5, 0, -.5, .5, 1, 0, -.5, 1, 0, .5, 0, .5, .5, 0, -.5, .5, 1, 0, -.5, 0, -.5, -.5, 0, .5, -.5, 1, 0, -.5, 0, .5, .5, 0, .5, -.5, 0, -.5, .5, 0, -.5]; gb.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const n = []; for (let i = 0; i < 4; i++) n.push(0, .8, .6); for (let i = 0; i < 4; i++) n.push(0, .8, -.6); for (let i = 0; i < 3; i++) n.push(1, 0, 0); for (let i = 0; i < 3; i++) n.push(-1, 0, 0); for (let i = 0; i < 4; i++) n.push(0, -1, 0); gb.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); gb.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(36), 2)); gb.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7, 8, 9, 10, 11, 12, 13, 14, 16, 15, 15, 16, 17]); }
    const inst = (geo, a) => { const G = geo.clone(), n = a.length, A = new Float32Array(n * 4), S = new Float32Array(n * 3), C = new Float32Array(n * 3), m = new THREE.InstancedMesh(G, this.fac, n); a.forEach((o, i) => { m.setMatrixAt(i, m4.compose(v1.set(o[0], o[1], o[2]), q4.setFromAxisAngle(UP, o[6]), v2.set(o[3], o[4], o[5]))); A.set([o[7], o[8] % 97, o[9], o[10]], i * 4); S.set([o[3], o[4], o[5]], i * 3); C.set(o[11], i * 3); }); G.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); G.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 3)); G.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 3)); m.computeBoundingSphere(); m.receiveShadow = true; m.matrixAutoUpdate = false; return m; };
    for (const c of this.chunks.values()) { for (const [k, far, cast] of [['body', 1, 1], ['gab', .6, 1], ['det', .33, 1]]) if (c[k].length) { const m = inst(k === 'gab' ? gb : box, c[k]); this.scene.add(m); c.m.push([m, far, cast]); } c.body = c.det = c.gab = null; }
  }
  realBlds() {
    const P = [], N = [], A = [], C = [], U = [], Y = [], I = []; const v = (x, y, z, nx, ny, nz, l, s, sh, u, w, c) => { P.push(x, y, z); N.push(nx, ny, nz); A.push(l, s, 0, sh); C.push(...c); U.push(u, w); Y.push(y); };
    this.map.blds.forEach((b, bi) => { const ty = b[0], h = b[1] / 10, n = (b.length - 3) / 2, q = []; for (let i = 0; i < n; i++) q.push([b[3 + i * 2] / 10, b[4 + i * 2] / 10]); const c = [.95 + hash(bi) * .1, .93 + hash(bi + 9) * .1, .9 + hash(bi + 5) * .1], sd = bi % 97, fl = Math.max(1, Math.round(h / FH[ty])); let ar = 0; for (let i = 0; i < n; i++) { const a = q[i], e = q[(i + 1) % n]; ar += a[0] * e[1] - e[0] * a[1]; } if (ar < 0) q.reverse();
      for (let i = 0; i < n; i++) { const a = q[i], e = q[(i + 1) % n], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < .1) continue; const nx = (e[1] - a[1]) / l, nz = -(e[0] - a[0]) / l, k = P.length / 3, u = Math.max(1, Math.round(l / BW[ty])) / 4; v(a[0], 0, a[1], nx, 0, nz, ty, sd, 0, 0, 0, c); v(e[0], 0, e[1], nx, 0, nz, ty, sd, 0, u, 0, c); v(a[0], h, a[1], nx, 0, nz, ty, sd, 0, 0, fl / 4, c); v(e[0], h, e[1], nx, 0, nz, ty, sd, 0, u, fl / 4, c); I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); this.box((a[0] + e[0]) / 2 - nx * .5, (a[1] + e[1]) / 2 - nz * .5, l, 1, Math.atan2(-(e[1] - a[1]), e[0] - a[0]), h); }
      const k = P.length / 3; for (const e of q) v(e[0], h, e[1], 0, 1, 0, L.ROOF, sd, 0, e[0] / 14, e[1] / 14, [1, 1, 1]); for (const f of THREE.ShapeUtils.triangulateShape(q.map(e => new THREE.Vector2(...e)), [])) I.push(k + f[0], k + f[2], k + f[1]); });
    const m = this.mesh(P, I, this.facM, { normal: [N, 3], iA: [A, 4], iC: [C, 3], aUv: [U, 2], aY: [Y, 1] }); this.facM.side = 2; m.castShadow = m.receiveShadow = true;
  }
  // ---- 树与路灯 ----
  treesLamps() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 1500; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 108, x = 128 + Math.cos(a) * r, y = 118 + Math.sin(a) * r * .92, l = 42 + i / 1500 * 34 + Math.random() * 14; g.fillStyle = `hsl(75,12%,${l}%)`; g.save(); g.translate(x, y); g.rotate(Math.random() * 6.28); g.beginPath(); g.ellipse(0, 0, 4 + Math.random() * 3.4, 2 + Math.random() * 1.2, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#5c4a38'; g.fillRect(0, 236, 256, 20);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const P = [], N = [], U = [], I = []; let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const trunk = 6; for (let i = 0; i <= trunk; i++) for (const y of [0, .5]) { const a = i / trunk * 6.283, w = y ? .012 : .02; P.push(Math.cos(a) * w, y, Math.sin(a) * w); N.push(Math.cos(a), 0, Math.sin(a)); U.push(i / 6, .02); } for (let i = 0; i < trunk; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    for (let i = 0; i < 17; i++) { const a = r() * 6.283, e = r() * 2 - 1, R = .19 * Math.cbrt(.25 + r() * .75), cx = Math.cos(a) * Math.sqrt(1 - e * e) * R, cz = Math.sin(a) * Math.sqrt(1 - e * e) * R, cy = .66 + e * R * 1.15, h = .15 + r() * .07, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 1.4 - .7, r() * 6.283, r() * 1 - .5)), k = P.length / 3; for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Vector3(u * h, w * h, 0).applyQuaternion(q); P.push(cx + p.x, cy + p.y, cz + p.z); const n = new THREE.Vector3(cx + p.x * .7, cy + p.y * .7 - .55, cz + p.z * .7).normalize(); N.push(n.x, n.y, n.z); U.push(u / 2 + .5, .1 + (w / 2 + .5) * .9); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tg.setIndex(I);
    const tm = new THREE.MeshStandardMaterial({ map: t, alphaTest: .42, side: 2, roughness: .95 }); tm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
    const td = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .42, side: 2 });
    const T = this.trees; for (let i = 0; i < T.length; i += 3) this.chunk(T[i] / 10, T[i + 1] / 10).trees.push([T[i] / 10, T[i + 1] / 10, T[i + 2], null]); for (const e of this.pink) this.chunk(e[0], e[1]).trees.push(e);
    // 路灯
    const lp = [], li = [], ln = [], lc = []; const bx = (x, y, z, w, h, d, col) => { const b = new THREE.BoxGeometry(w, h, d).translate(x, y, z), k = lp.length / 3; lp.push(...b.attributes.position.array); ln.push(...b.attributes.normal.array); for (let i = 0; i < 24; i++) lc.push(...col); for (const e of b.index.array) li.push(e + k); }; bx(0, 4.2, 0, .16, 8.4, .16, [.32, .34, .36]); bx(0, 8.4, 1.1, .09, .09, 2.3, [.32, .34, .36]); bx(0, 8.36, 2.3, .26, .12, .8, [.4, .42, .44]); bx(0, 8.28, 2.3, .2, .06, .66, [5, 5, 5]);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lg.setIndex(li);
    const lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .4 }); lm.onBeforeCompile = s => { s.uniforms.uNight = uni.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'if(vColor.r>2.){ diffuseColor.rgb=vec3(.9); totalEmissiveRadiance+=vec3(1.,.78,.5)*5.*uNight; }'); };
    const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d'), rg = pg.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,186,105,.6)'); rg.addColorStop(.5, 'rgba(255,170,90,.22)'); rg.addColorStop(1, 'rgba(255,180,110,0)'); pg.fillStyle = rg; pg.fillRect(0, 0, 128, 128);
    const poolM = this.poolM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), poolG = new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2).translate(0, .22, 3);
    const Lm = this.map.lamps; for (let i = 0; i < Lm.length; i += 4) this.chunk(Lm[i] / 10, Lm[i + 1] / 10).lamps.push([Lm[i] / 10, Lm[i + 2] / 10, Lm[i + 1] / 10, Lm[i + 3] / 1000]);
    const col = new THREE.Color();
    for (const c of this.chunks.values()) {
      if (c.trees.length) { const m = new THREE.InstancedMesh(tg, tm, c.trees.length); c.trees.forEach((e, i) => { const h = hash(i * 7 + e[0] | 0); m.setMatrixAt(i, m4.compose(v1.set(e[0], 0, e[1]), q4.setFromAxisAngle(UP, h * 6.28), v2.set(e[2] * (.9 + h * .3), e[2], e[2] * (.9 + h * .3)))); m.setColorAt(i, e[3] ? col.set(e[3]) : col.setRGB(.2 + h * .13, .34 + h * .12, .1 + h * .05)); if (e[2] > 6) this.box(e[0], e[1], .5, .5, 0, 5); }); m.customDepthMaterial = td; m.computeBoundingSphere(); m.receiveShadow = true; this.scene.add(m); c.m.push([m, .32, 1]); }
      if (c.lamps.length) { const n = c.lamps.length, m = new THREE.InstancedMesh(lg, lm, n), p = new THREE.InstancedMesh(poolG, poolM, n); c.lamps.forEach((e, i) => { m4.compose(v1.set(e[0], e[1], e[2]), q4.setFromAxisAngle(UP, e[3]), v2.set(1, 1, 1)); m.setMatrixAt(i, m4); p.setMatrixAt(i, m4); if (e[1] < .5) this.box(e[0], e[2], .24, .24, 0, 8); }); m.computeBoundingSphere(); p.computeBoundingSphere(); this.scene.add(m, p); c.m.push([m, .25, 0], [p, .4, 2]); }
    }
  }
  update(cam, night) { this.poolM.opacity = night; for (const c of this.chunks.values()) { const d = Math.max(0, Math.hypot(cam.x - c.x, cam.z - c.z) - CH * .7); for (const [m, f, k] of c.m) { m.visible = d < this.view * f && (k !== 2 || night > .05); m.castShadow = k === 1 && d < 130; } } }
}
