// 下载 Poly Haven 的 CC0 贴图（1K jpg，漫反射 + 法线）
import { writeFileSync, existsSync } from 'node:fs';
const list = { asphalt: 'clean_asphalt', paving: 'concrete_pavement', grass: 'leafy_grass', concrete: 'concrete_wall_006', brick: 'brick_wall_006', rooftile: 'grey_roof_tiles' };
const H = { headers: { 'User-Agent': 'texture-fetch/1.0' } };
const one = async (n, id) => {
  const f = await (await fetch('https://api.polyhaven.com/files/' + id, H)).json();
  for (const [k, s] of [['Diffuse', 'd'], ['nor_gl', 'n']]) {
    if (s === 'n' && n !== 'asphalt' && n !== 'rooftile') continue; // 其余法线贴图没有用到
    const out = new URL(`../public/tex/${n}_${s}.jpg`, import.meta.url);
    if (existsSync(out)) continue;
    const u = f[k]?.['1k']?.jpg?.url; if (!u) { console.log('缺少', id, k); continue; }
    const b = Buffer.from(await (await fetch(u, H)).arrayBuffer()); writeFileSync(out, b); console.log(n, s, (b.length / 1024 | 0) + 'KB');
  }
};
await Promise.all(Object.entries(list).map(([n, id]) => one(n, id)));
