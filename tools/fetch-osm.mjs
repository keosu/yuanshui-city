// 下载一次常德城区的 OpenStreetMap 数据，之后都用缓存。加 --force 重新下载。
import { existsSync, writeFileSync } from 'node:fs';
const OUT = new URL('../data/raw/changde.json', import.meta.url);
if (existsSync(OUT) && !process.argv.includes('--force')) { console.log('已有缓存，跳过下载'); process.exit(0); }
const B = '28.98,111.62,29.10,111.76';
const q = `[out:json][timeout:120];
(way["highway"](${B});way["building"](${B});way["natural"="water"](${B});relation["natural"="water"](${B});
way["waterway"](${B});way["railway"](${B});way["landuse"](${B});relation["landuse"](${B});way["leisure"](${B});
way["amenity"~"school|university|college|hospital|bus_station"](${B});relation["amenity"~"school|university|college"](${B});
way["natural"](${B});way["man_made"="embankment"](${B});nwr["tourism"](${B});nwr["historic"](${B});
node["place"](${B});nwr["name"~"老西门|司马楼|诗墙|武陵阁|河街|摩天轮|春申|笔架城|排云阁"](28.90,111.55,29.15,111.85););
(._;>;);out body qt;`;
const r = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST', headers: { 'User-Agent': 'osm-map-build/1.0', Accept: '*/*', 'Content-Type': 'application/x-www-form-urlencoded' },
  body: 'data=' + encodeURIComponent(q) });
if (!r.ok) { console.error('下载失败', r.status, (await r.text()).slice(0, 300)); process.exit(1); }
const t = await r.text(); const j = JSON.parse(t);
writeFileSync(OUT, t); console.log('元素', j.elements.length, '大小MB', (t.length / 1e6).toFixed(1));
