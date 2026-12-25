// 诗墙走向：从河岸折线里取出沅水北岸（东起 560,1738，西到 -1630,764），并清掉压在墙和步道上的生成楼房
// 直接运行：node tools/bank.mjs（改写 public/map/map.json）
import { readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
export function northBank(banks, gen) {
  const E = [560, 1738], W = [-1630, 764]; let best = null;
  for (const b of banks) { if (!b[0]) continue; const P = []; for (let i = 1; i + 1 < b.length; i += 2) P.push([b[i] / 10, b[i + 1] / 10]); const near = q => P.reduce((a, p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return d < a[0] ? [d, i] : a; }, [1e9, 0]), e = near(E), w = near(W); if (!best || e[0] + w[0] < best.d) best = { d: e[0] + w[0], L: P.slice(Math.min(e[1], w[1]), Math.max(e[1], w[1]) + 1) }; }
  const L = best.L; if (L[0][0] > L.at(-1)[0]) L.reverse(); // 自西向东
  const far = (x, z) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [a, c] = L[i - 1], [e, f] = L[i], l2 = (e - a) ** 2 + (f - c) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (z - c) * (f - c)) / l2)); d = Math.min(d, Math.hypot(x - a - (e - a) * t, z - c - (f - c) * t)); } return d; }, keep = []; let cut = 0;
  for (let i = 0; i < gen.length; i += 8) { const [x, z, w, d] = [0, 1, 2, 3].map(k => gen[i + k] / 10), r = gen[i + 5] / 1000; let m = 1e9; if (z > 600 && x > -1800 && x < 700) for (const a of [-.5, -.25, 0, .25, .5]) for (const b of [-.5, 0, .5]) m = Math.min(m, far(x + a * w * Math.cos(r) + b * d * Math.sin(r), z - a * w * Math.sin(r) + b * d * Math.cos(r))); if (m < 26) cut++; else keep.push(...gen.slice(i, i + 8)); }
  return { bank: L.flatMap(p => p.map(v => Math.round(v * 10))), gen: keep, cut };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const f = new URL('../public/map/map.json', import.meta.url), m = JSON.parse(readFileSync(f, 'utf8')), r = northBank(m.banks, m.gen); m.bank = r.bank; m.gen = r.gen; writeFileSync(f, JSON.stringify(m)); console.log({ 岸线点: r.bank.length / 2, 去掉楼房: r.cut, 首: r.bank.slice(0, 2), 尾: r.bank.slice(-2) }); }
