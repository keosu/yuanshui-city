// 原始 OSM → public/map/map.json。坐标一律为分米整数。
import { readFileSync, writeFileSync } from 'node:fs';
import { northBank } from './bank.mjs';
import { spreadLanes } from './lanes.mjs';
import { CANAL, CLEAR } from '../src/world/route.js';
import pc from 'polygon-clipping';
import { ShapeUtils, Vector2 } from 'three';
import { ll, BOUND as B, PLACES, PITS, TUNNEL, XXL, DL_LAKE, QY, QY_POND, QY_CANAL } from '../src/world/places.js';
import { existsSync } from 'node:fs';
// 默认沿用上次生成的楼房、树木和路灯，只更新水面、公园等；加 --fresh 则全部重新生成
const OUT = new URL('../public/map/map.json', import.meta.url), OLD = !process.argv.includes('--fresh') && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
const raw = JSON.parse(readFileSync(new URL('../data/raw/changde.json', import.meta.url), 'utf8'));
let seed = 20261224; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0], D = v => Math.round(v * 10);
const N = new Map(), W = new Map(), R = [];
for (const e of raw.elements) {
  if (e.type === 'node') { const [x, z] = ll(e.lat, e.lon); N.set(e.id, { x, z, tags: e.tags }); }
  else if (e.type === 'way') W.set(e.id, e); else R.push(e);
}
const pts = w => w.nodes.map(i => N.get(i)).filter(Boolean).map(n => [n.x, n.z]);
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
const center = r => { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; };
const inB = (x, z, m = 0) => x > B.x0 + m && x < B.x1 - m && z > B.z0 + m && z < B.z1 - m;

// ---------- 水面 ----------
function rings(ways) { // 把关系成员拼成闭合环
  const s = ways.map(w => [...w.nodes]), out = [];
  while (s.length) {
    let c = s.shift();
    while (c[0] !== c.at(-1)) {
      const i = s.findIndex(o => o[0] === c.at(-1) || o.at(-1) === c.at(-1)); if (i < 0) break;
      const o = s.splice(i, 1)[0]; if (o[0] !== c.at(-1)) o.reverse(); c.push(...o.slice(1));
    }
    if (c.length > 3) out.push(c.map(i => N.get(i)).filter(Boolean).map(n => [n.x, n.z]));
  }
  return out;
}
const relPoly = r => {
  const m = role => rings(r.members.filter(m => m.type === 'way' && (m.role || 'outer') === role && W.has(m.ref)).map(m => W.get(m.ref)));
  const inner = m('inner'); return m('outer').map(o => [o, ...inner.filter(i => inRing(i[0][0], i[0][1], o))]);
};
const rect = [[[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1], [B.x0, B.z0]]];
const RIVER = new Set([2308817, 43789460]); const river = [], lake = [];
for (const r of R) if (r.tags?.natural === 'water') (RIVER.has(r.id) ? river : lake).push(...relPoly(r));
for (const w of W.values()) if (w.tags?.natural === 'water' && w.nodes[0] === w.nodes.at(-1)) (RIVER.has(w.id) ? river : lake).push([pts(w)]);
const soft = (r, n = 2) => { let q = r; while (n--) q = q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return [...q, q[0]]; };
lake.push(DL_LAKE.map(r => soft(r)), [soft(QY_POND, 3)]);
{ const c = QY_CANAL, o = s => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * s, p[1] + (b[0] - a[0]) / l * s]; }); lake.push([soft([...o(8), ...o(-8).reverse()])]); }
const riverU = pc.intersection(pc.union(...river.map(p => [p])), [rect]);
const lakeU = pc.difference(pc.intersection(pc.union(...lake.map(p => [p])), [rect]), riverU);
const land = pc.difference([rect], riverU, lakeU);
const tri = mp => { // 三角化
  const v = [], ix = [];
  for (const poly of mp) {
    const rs = poly.map(r => r.slice(0, -1).map(p => new Vector2(p[0], p[1]))); const base = v.length / 2;
    for (const r of rs) for (const p of r) v.push(D(p.x), D(p.y));
    for (const f of ShapeUtils.triangulateShape(rs[0], rs.slice(1))) ix.push(base + f[0], base + f[1], base + f[2]);
  }
  return { v, ix };
};
const inMP = (x, z, mp) => mp.some(p => inRing(x, z, p[0]) && !p.slice(1).some(h => inRing(x, z, h)));
const onEdge = (a, b) => [0, 1].some(k => { const lo = k ? B.z0 : B.x0, hi = k ? B.z1 : B.x1; return [lo, hi].some(v => Math.abs(a[k] - v) < .5 && Math.abs(b[k] - v) < .5); });
const banks = []; // [level, x,z,x,z...]，陆地在前进方向左侧
for (const poly of land) for (const r of poly) {
  let cur = null, L = -1; const flush = () => { if (cur && cur.length > 3) banks.push(cur); cur = null; };
  for (let i = 0; i + 1 < r.length; i++) {
    const a = r[i], b = r[i + 1]; if (onEdge(a, b)) { flush(); continue; }
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    const lv = inMP(mx + nx * .4, mz + nz * .4, riverU) || inMP(mx - nx * .4, mz - nz * .4, riverU) ? 1 : 0;
    if (!cur || lv !== L) { flush(); cur = [lv, D(a[0]), D(a[1])]; L = lv; } cur.push(D(b[0]), D(b[1]));
  }
  flush();
}

// ---------- 占用栅格 ----------
const C = 2.5, GW = Math.ceil((B.x1 - B.x0) / C), GH = Math.ceil((B.z1 - B.z0) / C), occ = new Uint8Array(GW * GH);
// 1 道路 2 水 4 建筑 8 保留区 16 公园/绿地
const gi = (x, z) => { const i = (x - B.x0) / C | 0, j = (z - B.z0) / C | 0; return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
const at = (x, z) => { const i = gi(x, z); return i < 0 ? 255 : occ[i]; };
function fillRing(ringsIn, bit) { // 扫描线（奇偶规则，可含洞）
  let z0 = 1e9, z1 = -1e9; for (const r of ringsIn) for (const p of r) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let j = Math.max(0, (z0 - B.z0) / C | 0); j <= Math.min(GH - 1, (z1 - B.z0) / C | 0); j++) {
    const z = B.z0 + (j + .5) * C, xs = [];
    for (const r of ringsIn) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [a, b] = r[i], [p, q] = r[k]; if (b > z !== q > z) xs.push((p - a) * (z - b) / (q - b) + a); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - B.x0) / C - .5)); c <= Math.min(GW - 1, (xs[i + 1] - B.x0) / C - .5); c++) occ[j * GW + c] |= bit;
  }
}
function stroke(ax, az, bx, bz, hw, bit) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 2) || 1, m = Math.ceil(hw / 2);
  const ux = (bx - ax) / (l || 1), uz = (bz - az) / (l || 1);
  for (let i = 0; i <= n; i++) for (let k = -m; k <= m; k++) { const o = k / m * hw, g = gi(ax + (bx - ax) * i / n - uz * o, az + (bz - az) * i / n + ux * o); if (g >= 0) occ[g] |= bit; }
}
const disc = (x, z, r, bit) => { for (let a = -r; a <= r; a += 2) for (let b = -r; b <= r; b += 2) if (a * a + b * b <= r * r) { const g = gi(x + a, z + b); if (g >= 0) occ[g] |= bit; } };
for (const p of [...riverU, ...lakeU]) { fillRing(p, 2); for (const r of p) for (let i = 0; i + 1 < r.length; i++) stroke(...r[i], ...r[i + 1], 7, 2); }

// ---------- 道路 ----------
const CLS = { trunk: 7, primary: 6, trunk_link: 5, primary_link: 5, secondary: 5, secondary_link: 4, tertiary: 4, tertiary_link: 4, unclassified: 3, residential: 3, living_street: 2, pedestrian: 1, service: 0 };
const roads = [], nameIx = new Map([['', 0]]), names = [''];
const nm = s => { s ||= ''; if (!nameIx.has(s)) { nameIx.set(s, names.length); names.push(s); } return nameIx.get(s); };
for (const w of W.values()) {
  const t = w.tags || {}, c = CLS[t.highway]; if (c === undefined || t.area === 'yes' || w.nodes.length < 2) continue;
  const one = t.oneway === 'yes' || t.junction === 'roundabout', link = /_link/.test(t.highway), lanes = +t.lanes || 0;
  let wd = { 7: 14, 6: 15, 5: 14, 4: 10, 3: 7.5, 2: 6, 1: 11, 0: 4.6 }[c];
  if (one && c >= 4) wd = c >= 6 ? 11 : 8; if (link) wd = 7;
  if (lanes && c >= 2) wd = Math.max(5.5, lanes * 3.5 + (c >= 4 ? .8 : 0));
  roads.push({ id: w.id, c, one: one ? 1 : 0, wd, br: t.bridge && t.bridge !== 'no' ? 1 : 0, tun: t.tunnel === 'yes' ? 1 : 0, layer: +t.layer || 0, name: nm(t.name), nodes: w.nodes.filter(i => N.has(i)) });
}
const srcCount = roads.length; for (const r of roads) if (r.id === 1265442306 || r.id === 1265442307) r.wd = 7.5; // 隧道南口两侧辅路
const rails = []; for (const w of W.values()) if (w.tags?.railway === 'rail') rails.push({ br: w.tags.bridge ? 1 : 0, rail: 1, wd: 4.4, c: -1, layer: +w.tags.layer || 0, nodes: w.nodes.filter(i => N.has(i)) });
let nid = -1; // 细分长段，便于计算纵坡
for (const r of [...roads, ...rails]) {
  const o = [r.nodes[0]];
  for (let i = 1; i < r.nodes.length; i++) {
    const a = N.get(r.nodes[i - 1]), b = N.get(r.nodes[i]), l = Math.hypot(a.x - b.x, a.z - b.z), k = Math.ceil(l / 22);
    for (let j = 1; j < k; j++) { N.set(nid, { x: a.x + (b.x - a.x) * j / k, z: a.z + (b.z - a.z) * j / k }); o.push(nid--); } o.push(r.nodes[i]);
  }
  r.nodes = o;
}
// 沅江隧道：洞口外的引道单独拆成一段（两车道），整体标高为负
const neg = new Map(), ramps = [], tun = roads.filter(r => TUNNEL.ids.includes(r.id)), alen = ns => { const s = [0]; for (let i = 1; i < ns.length; i++) { const a = N.get(ns[i - 1]), b = N.get(ns[i]); s.push(s.at(-1) + Math.hypot(a.x - b.x, a.z - b.z)); } return s; };
for (const t of tun) { const s = alen(t.nodes), L = s.at(-1); t.tn = 1; t.nodes.forEach((n, i) => neg.set(n, -Math.min(TUNNEL.depth, TUNNEL.mouth + .045 * Math.min(s[i], L - s[i])))); }
for (const t of tun) for (const n of [t.nodes[0], t.nodes.at(-1)]) { const r = roads.find(r => !r.tn && (r.nodes[0] === n || r.nodes.at(-1) === n)), rev = r.nodes.at(-1) === n, q = rev ? [...r.nodes].reverse() : r.nodes, s = alen(q); let k = s.findIndex(v => v > 140); const part = q.slice(0, k + 1), rest = q.slice(k); part.forEach((m, i) => { const y = Math.min(0, .05 * s[i] - TUNNEL.mouth); if (y < 0) neg.set(m, y); }); r.nodes = rev ? rest.reverse() : rest; const o = { ...r, wd: 7.8, tn: 2, nodes: rev ? [...part].reverse() : part }; roads.push(o); ramps.push({ p: part.map((m, i) => { const a = N.get(m); return [a.x, a.z, s[i]]; }), at: N.get(n) }); }
const cuts = []; for (const near of [z => z < 1000, z => z > 1000]) { const [a, b] = ramps.filter(r => near(r.at.z)).map(r => { const o = []; for (let s = 0; s <= 128; s += 8) { let i = 0; while (i < r.p.length - 2 && r.p[i + 1][2] < s) i++; const [p, q] = [r.p[i], r.p[i + 1]], f = (s - p[2]) / (q[2] - p[2]), l = q[2] - p[2]; o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, (q[0] - p[0]) / l, (q[1] - p[1]) / l]); } return o; }), off = (P, Q) => P.map((p, i) => { const nx = -p[3], nz = p[2], sd = Math.sign((p[0] - Q[i][0]) * nx + (p[1] - Q[i][1]) * nz); return [p[0] + nx * sd * 4.4, p[1] + nz * sd * 4.4]; }); cuts.push([...off(a, b), ...off(b, a).reverse()]); }
const rectP = (q, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * (q.hw + m), v = b * (q.hd + m); return [q.x + u * Math.cos(q.ry) + v * Math.sin(q.ry), q.z - u * Math.sin(q.ry) + v * Math.cos(q.ry)]; });
// 立交净空：桥段与下方道路相交处要求抬高
const H = new Map(), pin = new Set(), need = (n, h) => { if ((H.get(n) || 0) < h) H.set(n, h); };
const segs = new Map(), key = (x, z) => Math.floor(x / 60) + ',' + Math.floor(z / 60);
const all = [...roads, ...rails];
all.forEach((r, ri) => { for (let i = 0; i + 1 < r.nodes.length; i++) { const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]); for (const k of new Set([key(a.x, a.z), key(b.x, b.z), key((a.x + b.x) / 2, (a.z + b.z) / 2)])) { if (!segs.has(k)) segs.set(k, []); segs.get(k).push([ri, i]); } } });
const cross = (a, b, c, d) => { const X = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); return X(a, b, c) * X(a, b, d) < 0 && X(c, d, a) * X(c, d, b) < 0; };
let nCross = 0;
all.forEach((r, ri) => {
  if (!r.br) return;
  for (let i = 0; i + 1 < r.nodes.length; i++) {
    const na = r.nodes[i], nb = r.nodes[i + 1], a = N.get(na), b = N.get(nb);
    if (inMP(a.x, a.z, riverU)) { need(na, 11); need(nb, 11); }
    for (const dx of [-60, 0, 60]) for (const dz of [-60, 0, 60]) for (const [qi, j] of segs.get(key(a.x + dx, a.z + dz)) || []) {
      const q = all[qi]; if (qi === ri || (q.br && q.layer >= r.layer)) continue;
      const nc = q.nodes[j], nd = q.nodes[j + 1]; if (nc === na || nc === nb || nd === na || nd === nb) continue;
      if (cross(a, b, N.get(nc), N.get(nd))) { const h = (q.rail ? 8 : 6) * Math.max(1, q.br ? r.layer : 1); need(na, h); need(nb, h); if (!q.br) { pin.add(nc); pin.add(nd); } nCross++; }
    }
  }
});
for (const r of all) { if (r.tun || r.tn) continue; for (let i = 0; i + 1 < r.nodes.length; i++) { const na = r.nodes[i], nb = r.nodes[i + 1], a = N.get(na), b = N.get(nb); for (let j = 0; j + 1 < CANAL.length; j++) { const [c, d] = [CANAL[j], CANAL[j + 1]]; if (Math.abs(c[0] - a.x) < 140 && Math.abs(c[1] - a.z) < 140 && cross(a, b, { x: c[0], z: c[1] }, { x: d[0], z: d[1] })) { need(na, CLEAR); need(nb, CLEAR); } } } } // 穿紫河游船从桥下过
const adj = new Map(), link = (a, b, l) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push([b, l]); };
for (const r of all) for (let i = 0; i + 1 < r.nodes.length; i++) { const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]), l = Math.hypot(a.x - b.x, a.z - b.z); link(r.nodes[i], r.nodes[i + 1], l); link(r.nodes[i + 1], r.nodes[i], l); }
{ // 按 5% 纵坡向外放坡
  const q = [], done = new Set();
  const push = e => { q.push(e); let i = q.length - 1; while (i) { const p = i - 1 >> 1; if (q[p][1] >= q[i][1]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } };
  const pop = () => { const t = q[0], l = q.pop(); if (q.length) { q[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][1] > q[c][1]) c++; if (q[c][1] <= q[i][1]) break; [q[c], q[i]] = [q[i], q[c]]; i = c; } } return t; };
  for (const e of H) push(e);
  while (q.length) { const [n, h] = pop(); if (done.has(n)) continue; done.add(n); for (const [o, l] of adj.get(n) || []) { const v = h - l * .05; if (v > .15 && !pin.has(o) && v > (H.get(o) || 0)) { H.set(o, v); push([o, v]); } } }
}
const brN = new Set(all.filter(r => r.br).flatMap(r => r.nodes)); for (const n of pin) if (!brN.has(n)) H.delete(n);
{ // 常德站高架落客道：站房前标高 8 m，两端按 10% 下坡
  const st = PLACES[0], ids = new Set([1460679020, 1460679021, 1460679022, 1460679023, 1460679024, 1460679025]), ws = roads.filter(r => ids.has(r.id)), lx = p => (p.x - st.x) * Math.cos(st.rot) - (p.z - st.z) * Math.sin(st.rot), v = new Map();
  for (const r of ws) for (const n of r.nodes) { H.delete(n); if (r.br && Math.abs(lx(N.get(n))) < 122) v.set(n, 8); }
  for (let k = 0; k < 90; k++) for (const r of ws) for (let i = 0; i + 1 < r.nodes.length; i++) { const [a, b] = [r.nodes[i], r.nodes[i + 1]], p = N.get(a), q = N.get(b), l = Math.hypot(p.x - q.x, p.z - q.z) * .1; for (const [c, d] of [[a, b], [b, a]]) if ((v.get(c) || 0) - l > (v.get(d) || .1)) v.set(d, v.get(c) - l); }
  for (const [n, h] of v) H.set(n, h);
}
const hy = n => neg.get(n) ?? H.get(n) ?? 0;
const deg = new Map(); for (const r of roads) r.nodes.forEach((n, i) => deg.set(n, (deg.get(n) || 0) + (i && i < r.nodes.length - 1 ? 2 : 1)));
const maxW = new Map(); for (const r of roads) for (const n of r.nodes) maxW.set(n, Math.max(maxW.get(n) || 0, r.wd));
const slim = r => { // 去掉近似共线的多余点
  const k = [0]; for (let i = 1; i < r.nodes.length - 1; i++) { const n = r.nodes[i]; if (n > 0 && deg.get(n) > 2) { k.push(i); continue; } const a = N.get(r.nodes[k.at(-1)]), b = N.get(n), c = N.get(r.nodes[i + 1]); const l = Math.hypot(c.x - a.x, c.z - a.z) || 1; const off = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / l; const t = Math.hypot(b.x - a.x, b.z - a.z) / l; if (off > .25 || Math.abs(hy(r.nodes[k.at(-1)]) * (1 - t) + hy(r.nodes[i + 1]) * t - hy(n)) > .06) k.push(i); } k.push(r.nodes.length - 1); return k.map(i => r.nodes[i]);
};
const gid = new Map(), g = n => { if (!gid.has(n)) gid.set(n, gid.size); return gid.get(n); };
const outRoads = roads.map(r => { const s = slim(r); return { c: r.c, o: r.one, w: D(r.wd), b: r.br, ...(r.tn ? { t: r.tn } : {}), n: r.name, p: s.flatMap(n => { const p = N.get(n); return [g(n), D(p.x), D(p.z), D(hy(n)), deg.get(n) > 2 ? D(maxW.get(n)) : 0]; }) }; });
const outRails = rails.map(r => ({ b: r.br, p: slim(r).flatMap(n => { const p = N.get(n); return [D(p.x), D(p.z), D(hy(n))]; }) }));
for (const r of roads) if (r.tn !== 1) for (let i = 0; i + 1 < r.nodes.length; i++) { const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]); stroke(a.x, a.z, b.x, b.z, r.wd / 2 + (r.c >= 3 ? 2.4 : 1), 1); }
for (const r of rails) for (let i = 0; i + 1 < r.nodes.length; i++) { const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]); stroke(a.x, a.z, b.x, b.z, 9, 1); }

// ---------- 地块 ----------
const areas = []; const LU = t => t.leisure === 'park' || t.leisure === 'garden' || /grass|recreation_ground|flowerbed/.test(t.landuse || '') ? 'park' : /school|university|college/.test(t.amenity || '') ? 'school' : t.leisure === 'pitch' ? 'pitch' : t.leisure === 'track' ? 'track' : t.landuse || null;
const schools = [];
for (const w of W.values()) { const t = w.tags || {}, k = LU(t); if (!k || w.nodes[0] !== w.nodes.at(-1)) continue; const p = pts(w); if (Math.abs(area(p)) < 60) continue; areas.push([k, ...p.flatMap(q => [D(q[0]), D(q[1])])]); if (k === 'park' || k === 'pitch' || k === 'track') fillRing([p], 16); if (k === 'school' && !t.building && Math.abs(area(p)) > 1500 && inB(...center(p), 60)) schools.push({ name: t.name || '学校', p, id: w.id }); }
{ const [x, z] = ll(29.0386, 111.6912); disc(x, z, 88, 16); }
areas.push(['park', ...[...QY, QY[0]].flatMap(q => [D(q[0]), D(q[1])])]); fillRing([[...QY, QY[0]]], 24);
// ---------- 真实轮廓建筑 ----------
const SKIP = new Set([277720657, 1499827816]); // 单独建模
const blds = [];
for (const w of W.values()) {
  const t = w.tags || {}; if (!t.building || SKIP.has(w.id) || w.nodes[0] !== w.nodes.at(-1)) continue; const p = pts(w); if (!inB(...center(p), 20) || PLACES.some(q => (q.id === 'stadium' || q.id === 'mall') && Math.hypot(center(p)[0] - q.x, center(p)[1] - q.z) < q.r - 15)) continue;
  const A = Math.abs(area(p)); if (A < 20) continue; const sch = /school|university|college/.test(t.building + (t.amenity || '')) || schools.some(s => inRing(...center(p), s.p));
  const lv = +t['building:levels'] || (sch ? 5 : A > 6000 ? 4 : A > 2500 ? 6 : A > 900 ? pick([6, 7, 11]) : A > 350 ? pick([6, 7, 7, 18]) : 3);
  const ty = sch ? 8 : /industrial|warehouse/.test(t.building) ? 5 : lv >= 15 ? 1 : lv > 8 ? 4 : A > 2500 ? 7 : 0;
  blds.push([ty, D(+t.height || lv * 3.3), nm(t.name), ...(area(p) > 0 ? p : p.reverse()).slice(0, -1).flatMap(q => [D(q[0]), D(q[1])])]); fillRing([p], 4);
  for (let i = 0; i + 1 < p.length; i++) stroke(...p[i], ...p[i + 1], 3, 4);
}
// ---------- 保留区 ----------
for (const p of PLACES) if (p.r) disc(p.x, p.z, p.r, 8);
{ const s = PLACES[0], c = Math.cos(s.rot), n = Math.sin(s.rot); for (let a = -140; a <= 140; a += 2) for (let b = -140; b <= 190; b += 2) { const q = gi(s.x + a * c + b * n, s.z - a * n + b * c); if (q >= 0) occ[q] |= 8; } }
for (const c of cuts) { fillRing([c], 8); for (let i = 0; i < c.length; i++) stroke(...c[i], ...c[(i + 1) % c.length], 3, 8); }
const cs0 = Math.cos(XXL.ry), sn0 = Math.sin(XXL.ry); fillRing([[[-6, 4], [205, 4], [205, -215], [34, -215]].map(([a, b]) => [XXL.x + a * cs0 + b * sn0, XXL.z - a * sn0 + b * cs0])], 8); // 新熙里
fillRing([[[-1379, -512], [-1379, -1020], [-820, -1025], [-905, -520]]], 8); // 富华朝阳公馆
fillRing([[[-1486, -1936], [-1500, -2062], [-1476, -2262], [-1340, -2262], [-1332, -2180], [-1344, -1930]]], 8); // 万达广场与南广场
for (const id of [1317790441, 1499827816, 888547542]) fillRing([pts(W.get(id))], 8);
{ const p = pts(W.get(95773506)); for (let i = 0; i + 1 < p.length; i++) stroke(...p[i], ...p[i + 1], 21, 8); }
// 沅水北岸：诗墙走向
const bankLine = []; { const cand = riverU.flatMap(p => p[0]).filter(([x, z]) => x > -1650 && x < 520 && z > 700); const bins = new Map(); for (const q of cand) { const k = Math.round(q[0] / 40); if (!bins.has(k) || q[1] < bins.get(k)[1]) bins.set(k, q); } for (const k of [...bins.keys()].sort((a, b) => a - b)) bankLine.push(bins.get(k)); }
for (let i = 0; i + 1 < bankLine.length; i++) stroke(bankLine[i][0], bankLine[i][1] - 16, bankLine[i + 1][0], bankLine[i + 1][1] - 16, 17, 8);

// ---------- 城市密度 ----------
const U = 200, uw = Math.ceil((B.x1 - B.x0) / U), uh = Math.ceil((B.z1 - B.z0) / U); let den = new Float32Array(uw * uh);
for (const r of roads) for (let i = 0; i + 1 < r.nodes.length; i++) { const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]); if (!inB(a.x, a.z)) continue; den[((a.z - B.z0) / U | 0) * uw + ((a.x - B.x0) / U | 0)] += Math.hypot(a.x - b.x, a.z - b.z) * (r.c ? 1 : .6); }
for (let k = 0; k < 3; k++) { const o = new Float32Array(den.length); for (let j = 0; j < uh; j++) for (let i = 0; i < uw; i++) { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (i + a >= 0 && j + b >= 0 && i + a < uw && j + b < uh) { s += den[(j + b) * uw + i + a]; n++; } o[j * uw + i] = s / n; } den = o; }
const urb = (x, z) => { const i = (x - B.x0) / U | 0, j = (z - B.z0) / U | 0; return i < 0 || j < 0 || i >= uw || j >= uh ? 0 : Math.min(1, den[j * uw + i] / 420); };

// ---------- 程序化楼房 ----------
const gen = []; // x,z,w,d,h,rot(毫弧度),type,seed
const free = (x, z, w, d, th, m, mask = 255) => { const c = Math.cos(th), s = Math.sin(th), hw = w / 2 + m, hd = d / 2 + m; if (!inB(x, z, 25)) return false; for (const [a, b] of [[0, 0], [hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd], [0, hd], [0, -hd]]) if (at(x + a * c + b * s, z - a * s + b * c) & mask) return false; for (let a = -hw; ; a = Math.min(hw, a + 2.4)) { for (let b = -hd; ; b = Math.min(hd, b + 2.4)) { if (at(x + a * c + b * s, z - a * s + b * c) & mask) return false; if (b >= hd) break; } if (a >= hw) break; } return true; };
const mark = (x, z, w, d, th, m) => { const c = Math.cos(th), s = Math.sin(th); for (let a = -w / 2 - m; a <= w / 2 + m; a += 1.8) for (let b = -d / 2 - m; b <= d / 2 + m; b += 1.8) { const q = gi(x + a * c + b * s, z - a * s + b * c); if (q >= 0) occ[q] |= 4; } };
const put = (x, z, w, d, h, th, ty, m) => { mark(x, z, w, d, th, m); gen.push(D(x), D(z), D(w), D(d), D(h), Math.round(th * 1000), ty, rnd() * 1000 | 0); };
const DIM = { 0: () => [rr(30, 52), rr(11, 13), pick([5, 6, 6, 7, 7]) * 3], 1: () => [rr(24, 34), rr(15, 19), pick([18, 24, 26, 28, 32]) * 3], 2: () => [rr(18, 36), rr(12, 16), pick([3, 4, 4, 5, 6]) * 3.4], 3: () => [rr(26, 42), rr(20, 30), pick([10, 12, 16, 20, 24]) * 3.7], 4: () => [rr(34, 56), rr(13, 15), pick([11, 11, 15]) * 3], 5: () => [rr(40, 80), rr(22, 36), rr(8, 12)], 6: () => [rr(10, 15), rr(9, 12), pick([2, 3, 3, 4]) * 3.3], 7: () => [rr(36, 60), rr(22, 32), pick([4, 5, 6]) * 4] };
const inLU = (k => { const bb = k.map(r => [Math.min(...r.map(p => p[0])), Math.max(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[1]))]); return (x, z) => k.some((r, i) => x > bb[i][0] && x < bb[i][1] && z > bb[i][2] && z < bb[i][3] && inRing(x, z, r)); })([...W.values()].filter(w => w.tags?.landuse === 'industrial' && w.nodes[0] === w.nodes.at(-1)).map(pts));
// 学校：校舍、操场、校门
const outSchools = [];
for (const s of schools) {
  const A = Math.abs(area(s.p)); let L = 0, th = 0; for (let i = 0; i + 1 < s.p.length; i++) { const dx = s.p[i + 1][0] - s.p[i][0], dz = s.p[i + 1][1] - s.p[i][1], l = Math.hypot(dx, dz); if (l > L) { L = l; th = Math.atan2(-dz, dx); } }
  const has = blds.filter(b => inRing(b[3] / 10, b[4] / 10, s.p)).length, c = Math.cos(th), n = Math.sin(th);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of s.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const inside = (x, z, w, d, t = th) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([a, b]) => inRing(x + a * w / 2 * Math.cos(t) + b * d / 2 * Math.sin(t), z - a * w / 2 * Math.sin(t) + b * d / 2 * Math.cos(t), s.p));
  let track = null;
  if (s.id !== 888547542) for (const [tw, td] of [[172, 92], [120, 66], [84, 46], [44, 26]]) { if (tw * td > A * .42 || track) continue; for (let k = 0; k < 160 && !track; k++) { const x = rr(x0, x1), z = rr(z0, z1), t = th + (k & 1 ? Math.PI / 2 : 0); if (inside(x, z, tw, td, t) && free(x, z, tw, td, t, 1)) { track = [D(x), D(z), D(tw), D(td), Math.round(t * 1000)]; mark(x, z, tw, td, t, 3); } } }
  if (has < 3) { let m = Math.min(26, Math.max(2, A / 4200 | 0)); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, E = Math.max(x1 - x0, z1 - z0); for (let b = -E; b < E && m > 0; b += 34) for (let a = -E; a < E && m > 0; a += 66) { const w = rr(44, 58), x = cx + a * c + b * n, z = cz - a * n + b * c; if (inside(x, z, w + 4, 18) && free(x, z, w, 14, th, 3)) { put(x, z, w, 14, pick([4, 5, 5, 6]) * 3.6, th, 8, 8); m--; } } }
  let best = 1e9, gate = null; const real = s.id === 888547542 ? ll(29.0374, 111.6930) : null;
  for (let i = 0; i + 1 < s.p.length; i++) { const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 14) continue; for (let t = 8; t < l - 7; t += 6) { const x = ax + (bx - ax) * t / l, z = az + (bz - az) * t / l; let nx = (bz - az) / l, nz = -(bx - ax) / l; if (inRing(x + nx * 2, z + nz * 2, s.p)) { nx = -nx; nz = -nz; } let d = 1e9; if (real) d = Math.hypot(x - real[0], z - real[1]); else for (let k = 0; k < 40; k += 2) if (at(x + nx * k, z + nz * k) & 1) { d = k + Math.abs(t - l / 2) / l * 4; break; } if (d < best) { best = d; gate = [D(x), D(z), Math.round(Math.atan2(nx, nz) * 1000)]; } } }
  fillRing([s.p], 8); outSchools.push({ n: s.name, id: s.id, gate, track, p: s.p.flatMap(q => [D(q[0]), D(q[1])]) });
}
// 河街吊脚楼（类型 9）与老西门窨子屋（类型 10）
{ const p = pts(W.get(1317790441)); for (const ins of [8, 21, 37, 52]) for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 10) continue; const ux = (bx - ax) / l, uz = (bz - az) / l; let nx = uz, nz = -ux; if (!inRing((ax + bx) / 2 + nx, (az + bz) / 2 + nz, p)) { nx = -nx; nz = -nz; } const flip = ins === 21 || ins === 52 ? 1 : -1; for (let t = 5; t < l - 4;) { const w = rr(8, 13), d = rr(8, 10), x = ax + ux * (t + w / 2) + nx * ins, z = az + uz * (t + w / 2) + nz * ins, th = Math.atan2(nx * flip, nz * flip); if (inRing(x, z, p) && free(x, z, w, d, th, .5, 7)) { put(x, z, w, d, pick([2, 2, 3]) * 3.3, th, 9, .2); t += w + rr(.3, 1.4); } else t += 4; } } }
{ const c = PLACES.find(p => p.id === 'laoximen'); for (let b = -84; b <= 84; b += 21) for (let a = -84; a < 84;) { const w = rr(13, 21), x = c.x + a + w / 2, z = c.z + b; if (Math.abs(b) > 12 && Math.hypot(a + w / 2, b) < 86 && free(x, z, w, 14, b < 0 ? 0 : Math.PI, .8, 7)) { put(x, z, w, 14, pick([2, 3, 3]) * 3.6, b < 0 ? 0 : Math.PI, 10, .5); a += w + rr(1.5, 6); } else a += 5; } }
function along(r, side, off, rowType) {
  const P = r.nodes.map(n => N.get(n)); let s = 6, acc = 0, i = 0, tot = 0; const len = P.slice(1).map((p, k) => Math.hypot(p.x - P[k].x, p.z - P[k].z)); for (const l of len) tot += l;
  while (s < tot - 8) {
    while (i < len.length - 1 && acc + len[i] < s) acc += len[i++];
    const a = P[i], b = P[i + 1], l = len[i] || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, x0 = a.x + ux * (s - acc), z0 = a.z + uz * (s - acc), u = urb(x0, z0);
    if (hy(r.nodes[i]) > 1.5 || u < .2 && rnd() < .8) { s += 24; continue; }
    const ty = inLU(x0, z0) ? 5 : rowType(u), [w, d, h] = DIM[ty](), nx = -uz * side, nz = ux * side, o = r.wd / 2 + (r.c >= 3 ? 6.6 : 5) + off + d / 2 + (ty === 3 || ty === 7 ? 6 : 0);
    const x = x0 + ux * w / 2 + nx * o, z = z0 + uz * w / 2 + nz * o; const th = Math.atan2(-nx, -nz); // 正面朝路
    if (free(x, z, w, d, th, 1.2)) { put(x, z, w, d, h * (ty === 1 || ty === 3 ? .7 + .5 * u : 1), th, ty, ty === 1 ? 12 : ty === 2 || ty === 6 ? 1 : 5); s += w + (ty === 2 ? rr(0, 3) : rr(4, 12)); } else s += 7;
  }
}
const mix = (...a) => { let r = rnd(); for (const [t, p] of a) { if ((r -= p) < 0) return t; } return a[0][0]; };
const front = c => u => u < .28 ? 6 : c >= 5 ? mix([2, .38], [3, .14 * u + .04], [7, .12], [1, .16], [0, .2]) : c === 4 ? mix([2, .5], [0, .24], [4, .12], [1, .1], [7, .04]) : mix([0, .45], [2, .35], [6, .1], [4, .1]);
const back = u => u < .28 ? 6 : u < .5 ? mix([6, .5], [0, .5]) : mix([0, .62], [4, .16], [1, .22]);
const rs = [...roads].filter(r => r.c >= 2 && !r.br && !r.tn).sort((a, b) => b.c - a.c);
for (const r of rs) for (const sd of [1, -1]) along(r, sd, 0, front(r.c));
for (const off of [26, 54, 84]) for (const r of rs) if (r.c >= 3) for (const sd of [1, -1]) along(r, sd, off, back);

// ---------- 行道树与路灯 ----------
const trees = [], lamps = [];
for (const r of roads) {
  if (r.c < 3 || r.tn) continue; let next = 8, acc = 0, lk = 0;
  for (let i = 0; i + 1 < r.nodes.length; i++) {
    const a = N.get(r.nodes[i]), b = N.get(r.nodes[i + 1]), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    while (next < acc + l) {
      const t = next - acc, x = a.x + ux * t, z = a.z + uz * t, y = hy(r.nodes[i]) * (1 - t / l) + hy(r.nodes[i + 1]) * t / l, u = urb(x, z); lk++;
      for (const sd of r.one ? [1] : [1, -1]) { // z 向南时右手侧为 (-uz, ux)
        const nx = -uz * sd, nz = ux * sd, o = r.wd / 2 + 1.1, px = x + nx * o, pz = z + nz * o;
        if (!inB(px, pz, 10) || at(px + nx * 5, pz + nz * 5) & 5 && at(px + nx * 5, pz + nz * 5) & 1) continue;
        if (lk % (r.c >= 4 ? 3 : 5) === 0) lamps.push(D(x + nx * (o - .3)), D(z + nz * (o - .3)), D(y), Math.round(Math.atan2(-nx, -nz) * 1000));
        else if (y < .4 && u > .12 && !(at(px, pz) & 6)) trees.push(D(px), D(pz), rr(7, 13) | 0);
      }
      next += 11;
    }
    acc += l;
  }
}
for (const a of areas) if (a[0] === 'park' || a[0] === 'school') { const r = []; for (let i = 1; i < a.length; i += 2) r.push([a[i] / 10, a[i + 1] / 10]); const xs = r.map(p => p[0]), zs = r.map(p => p[1]), n = Math.min(500, Math.abs(area(r)) / (a[0] === 'park' ? 150 : 420)); for (let k = 0; k < n; k++) { const x = rr(Math.min(...xs), Math.max(...xs)), z = rr(Math.min(...zs), Math.max(...zs)); if (inRing(x, z, r) && !(at(x, z) & (a[0] === 'park' ? 7 : 23))) trees.push(D(x), D(z), rr(7, 14) | 0); } }

const plats = [...W.values()].filter(w => w.tags?.railway === 'platform').map(w => pts(w).flatMap(q => [D(q[0]), D(q[1])]));
const landG = pc.difference(land, ...cuts.map(c => [[...c, c[0]]]), ...PITS.map(q => { const r = rectP(q); return [[...r, r[0]]]; }));
const NEWP = [QY, DL_LAKE[0]], inNew = (x, z) => NEWP.some(r => inRing(x, z, r));
if (OLD) { // 旧布点中落进新水面和新公园的去掉，公园里另外补树
  gen.length = trees.length = lamps.length = 0; for (let i = 0; i < OLD.gen.length; i += 8) if (!inNew(OLD.gen[i] / 10, OLD.gen[i + 1] / 10)) gen.push(...OLD.gen.slice(i, i + 8)); for (let i = 0; i < OLD.trees.length; i += 3) if (!inNew(OLD.trees[i] / 10, OLD.trees[i + 1] / 10) && !(at(OLD.trees[i] / 10, OLD.trees[i + 1] / 10) & 2)) trees.push(...OLD.trees.slice(i, i + 3)); lamps.push(...OLD.lamps); outSchools.splice(0, outSchools.length, ...OLD.schools); blds.splice(0, blds.length, ...OLD.blds); names.splice(0, names.length, ...OLD.names);
}
{ const PK = [...W.values()].filter(w => [975140517, 733467155, 975140519].includes(w.id)).map(pts); for (const [r, k] of [[QY, 6200], ...PK.map(r => [r, 0])]) { const xs = r.map(p => p[0]), zs = r.map(p => p[1]), n = k || Math.abs(area(r)) / 85; for (let i = 0; i < n; i++) { const x = rr(Math.min(...xs), Math.max(...xs)), z = rr(Math.min(...zs), Math.max(...zs)); if (inRing(x, z, r) && !(at(x, z) & 7)) trees.push(D(x), D(z), rr(8, 15) | 0); } } }
const out = { plats, ground: tri(landG), cuts: cuts.map(c => c.flatMap(p => [D(p[0]), D(p[1])])), river: tri(riverU), lake: tri(lakeU), banks, roads: outRoads, names, rails: outRails, areas, blds, gen, schools: outSchools, trees, lamps, bank: [] };
{ const r = northBank(banks, gen); out.bank = r.bank; out.gen = r.gen; } // 诗墙用真实北岸线
if (!OLD) spreadLanes(out); else out.roads.forEach((r, i) => { const o = OLD.roads[i]; if (o && o.p.length === r.p.length) r.p = o.p; }); // 分幅路已经挪过一次，沿用旧位置
const js = JSON.stringify(out); writeFileSync(new URL('../public/map/map.json', import.meta.url), js);
// ---------- 自检 ----------
let bad = 0; for (let i = 0; i < gen.length; i += 8) { const x = gen[i] / 10, z = gen[i + 1] / 10, w = gen[i + 2] / 10, d = gen[i + 3] / 10, t = gen[i + 5] / 1000; for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (at(x + a * w / 2 * Math.cos(t) + b * d / 2 * Math.sin(t), z - a * w / 2 * Math.sin(t) + b * d / 2 * Math.cos(t)) & 3) { bad++; break; } }
const comp = new Map(), par = n => { while (comp.get(n) !== n) { comp.set(n, comp.get(comp.get(n))); n = comp.get(n); } return n; }; for (const r of roads) if (r.c >= 2) for (const n of r.nodes) if (!comp.has(n)) comp.set(n, n); for (const r of roads) if (r.c >= 2) for (let i = 0; i + 1 < r.nodes.length; i++) { const a = par(r.nodes[i]), b = par(r.nodes[i + 1]); if (a !== b) comp.set(a, b); }
const cs = new Map(); for (const n of comp.keys()) { const p = par(n); cs.set(p, (cs.get(p) || 0) + 1); }
const ty = {}; for (let i = 6; i < gen.length; i += 8) ty[gen[i]] = (ty[gen[i]] || 0) + 1;
console.log({ 原始道路: srcCount, 输出道路: outRoads.length, 主路网连通比例: +(Math.max(...cs.values()) / comp.size).toFixed(3), 立交点: nCross, 真实建筑: blds.length, 生成楼房: gen.length / 8, 类型: ty, 压路压水: bad, 学校: outSchools.length, 有操场: outSchools.filter(s => s.track).length, 树: trees.length / 3, 灯: lamps.length / 4, 地面三角: out.ground.ix.length / 3, 岸线: banks.length, 诗墙点: bankLine.length, MB: +(js.length / 1e6).toFixed(1) });
