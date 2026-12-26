// 手机省内存。iPhone 的 Safari 对画布总量和单页内存都有上限，超了会白屏或自动刷新
import { T } from '../ui/touch.js';
export const lean = T.on, held = [];
// 着色器里直接引用的贴图不在材质字段上，登记在这里，一起处理
export const note = t => { held.push(t); return t; };
// 招牌文字的清晰度：手机上按六成画，占用约为原来的三分之一
export const px = v => lean ? Math.max(28, Math.round(v * .6)) : v;
// 贴图传上显卡后，内存里的那份就不再需要；keep 标记的贴图以后还要重画，留着
export function release(renderer, scene) {
  if (!lean) return; const S = new Set(held.splice(0)); scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isCanvasTexture && !m[k].keep) S.add(m[k]); }); const C = new Set();
  for (const t of S) { const i = t.image; if (!i || !(i.width > 0) || t.isDataArrayTexture) continue; if (i instanceof HTMLCanvasElement) { renderer.initTexture(t); C.add(i); } } for (const c of C) c.width = c.height = 0;
}
