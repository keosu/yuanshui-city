// 列出原始 OSM 里某点附近的道路/轮廓：node tools/near.mjs x z 半径 [关键字]
import { readFileSync } from 'node:fs';
import { ll } from '../src/world/places.js';
const [X, Z, R] = process.argv.slice(2, 5).map(Number), kw = process.argv[5], raw = JSON.parse(readFileSync(new URL('../data/raw/changde.json', import.meta.url), 'utf8')), N = new Map();
for (const e of raw.elements) if (e.type === 'node') N.set(e.id, ll(e.lat, e.lon));
for (const w of raw.elements) if (w.type === 'way') { const p = w.nodes.map(n => N.get(n)).filter(Boolean), t = w.tags || {}; if (!p.some(q => Math.hypot(q[0] - X, q[1] - Z) < R)) continue; const s = Object.entries(t).filter(([k]) => /highway|name$|bridge|tunnel|layer|oneway|lanes|building|landuse|junction|leisure|amenity|shop/.test(k)).map(([k, v]) => k + '=' + v).join(' '); if (kw && !s.includes(kw)) continue; console.log(w.id, s, '|', (p.length > 26 ? p.filter((_, i) => i % Math.ceil(p.length / 26) === 0 || i === p.length - 1) : p).map(q => q.map(Math.round).join(',')).join(' ')); }
