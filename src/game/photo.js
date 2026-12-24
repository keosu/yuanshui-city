// 拍照：P 举起相机，C 切换人像和风景，滚轮变焦，点击或空格按快门。拍到打卡地标会评分并存进相册
import * as THREE from 'three';
import { place, PITS } from '../world/places.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), V = new THREE.Vector3(), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
// 打卡点：id 与地标一致；x z 为主体中心，lo hi 为高低，r 为半宽，far 为有效距离，nt 为夜景更好
export const SPOTS = [
  { id: 'yizhong', name: '市一中校门', x: 306, z: 287, lo: 1, hi: 13, r: 13, far: 110, say: '常德的孩子都认识这道门' },
  { id: 'wulingge', name: '武陵阁', x: -450.7, z: 1005.6, lo: 1, hi: 25, r: 24, far: 260, nt: 1, say: '江边的城楼，傍晚最好看' },
  { id: 'hejie', name: '大小河街', x: 0, z: 0, lo: .5, hi: 9, r: 13, far: 120, nt: 1, say: '等灯笼亮了再来一张' },
  { id: 'laoximen', name: '老西门', x: 0, z: 0, lo: .5, hi: 10, r: 14, far: 110, nt: 1, say: '窨子屋和水街' },
  { id: 'wheel', name: '柳叶湖摩天轮', x: 0, z: 0, lo: 4, hi: 96, r: 44, far: 700, nt: 1, say: '站远一点才装得下' },
  { id: 'baima', name: '白马湖虹桥', x: -1622, z: -1448, lo: .5, hi: 26, r: 34, far: 260, say: '两座斜塔要一起入镜' },
  { id: 'quyuan', name: '屈原像', x: 0, z: 0, lo: 1, hi: 13, r: 5, far: 90, say: '抬头，天问' },
  { id: 'station', name: '常德站', x: 0, z: 0, lo: 1, hi: 32, r: 80, far: 330, say: '桃花瓣一样的屋顶' },
];
export class Photo {
  constructor(g) { this.g = g; this.on = false; this.self = 1; this.fov = 56; this.album = JSON.parse(localStorage.album || '{}'); this.el = document.querySelector('#cam'); this.tip = this.el.querySelector('p'); const at = (id, x, z, o) => Object.assign(SPOTS.find(s => s.id === id), { x, z }, o), P = id => [place(id).x, place(id).z], c = PITS.find(p => p.id === 'canal'), G = g.world.gate; if (G) at('yizhong', G[0], G[1]); at('hejie', ...P('hejie'), { r: 6, far: 70 }); at('laoximen', c.x - 14, c.z - 5); at('wheel', ...P('wheel'), { r: 42 }); at('quyuan', -2292, 261); at('station', ...P('station')); }

  toggle() { this.on ? this.stop() : this.start(); }
  start() { const g = this.g; if (g.driving) return g.toast('下车以后才能拍照'); if (g.p.swim) return g.toast('先上岸再拍照'); this.on = true; this.fov = 56; this.n = 0; document.body.dataset.cam = this.self ? 'self' : 'view'; g.snd.pluck(660, .15); this.ui(); }
  stop() { if (!this.on) return; this.on = false; delete document.body.dataset.cam; this.g.rig.d = null; this.g.pit = cl(this.g.pit, -.3, 1.05); }
  flip() { this.self ^= 1; document.body.dataset.cam = this.self ? 'self' : 'view'; this.g.snd.pluck(784, .12); this.ui(); }
  zoom(d) { this.fov = cl(this.fov * (d > 0 ? 1.07 : .935), 18, 78); }
  // 当前镜头。人像：人在左侧三分线，面向镜头；风景：从人眼高度看出去
  cam(dt) {
    const g = this.g, c = g.camera, p = g.p, w = g.world, a = g.yaw, e = g.pit, fx = Math.sin(a), fz = Math.cos(a), y = p.y; if (this.self) { let D = 2.5; for (let s = .6; s < D; s += .3) if (w.wall(p.x - fx * s, p.z - fz * s, .3, y + 1.5)) { D = Math.max(1, s - .4); break; } const k = .3 * D; c.position.set(p.x - fx * D - fz * k, y + 1.52, p.z - fz * D + fx * k); } else c.position.set(p.x, y + 1.64, p.z);
    c.lookAt(c.position.x + fx * Math.cos(e), c.position.y - Math.sin(e), c.position.z + fz * Math.cos(e)); if (Math.abs(c.fov - this.fov) > .05) { c.fov += (this.fov - c.fov) * Math.min(1, dt * 12); c.updateProjectionMatrix(); } c.updateMatrixWorld(); g.focus.set(p.x, y, p.z); if ((this.n -= dt) < 0) { this.n = .25; this.ui(); }
  }
  // 给画面里最近的打卡地标打分
  judge() {
    const g = this.g, c = g.camera, w = g.world, sky = g.sky, h = sky.hour; let best = null; for (const s of SPOTS) {
      const dx = s.x - c.position.x, dz = s.z - c.position.z, d = Math.hypot(dx, dz); if (d > s.far * 1.5) continue; const rx = -dz / d, rz = dx / d; let inn = 0, open = 0, n = 0, y0 = 9, y1 = -9, x0 = 9, x1 = -9; for (const u of [-.9, 0, .9]) for (const v of [.06, .5, .96]) { const x = s.x + rx * u * s.r, y = s.lo + (s.hi - s.lo) * v, z = s.z + rz * u * s.r; V.set(x, y, z).project(c); n++; const ok = V.z < 1 && Math.abs(V.x) < .97 && Math.abs(V.y) < .97; if (V.z < 1) { x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } if (!ok) continue; inn++; let f = 1; const m = Math.max(0, d - s.r - 5); for (let q = 2; q < m && f; q += 1.5) if (w.wall(c.position.x + (x - c.position.x) * q / d, c.position.z + (z - c.position.z) * q / d, .1, c.position.y + (y - c.position.y) * q / d)) f = 0; open += f; }
      if (!inn) continue; const inF = inn / n, op = open / inn, size = Math.max((y1 - y0) / 2, (x1 - x0) / 2 * .8), gold = h > 5.7 && h < 7.6 || h > 16.9 && h < 18.9, nt = sky.night > .5, wx = g.weather?.photo ?? 0, light = cl((gold ? 15 : nt ? s.nt ? 15 : 7 : 10) + wx, 0, 15), sz = size < .1 ? 0 : size < .34 ? (size - .1) / .24 : size < 1 ? 1 : Math.max(.3, 1.8 - size * .8), score = Math.round(40 * inF + 25 * sz + 20 * op + light), good = inF >= .6 && op >= .4 && size >= .13 && d <= s.far, why = op < .4 ? '被挡住了，换个位置' : size < .13 || d > s.far ? '太远了，走近一点或拉近镜头' : inF < .6 ? '没有拍全，退后一点或拉远镜头' : score >= 88 ? '就是现在，按快门' : '可以拍了'; const q = { s, score, good, why, star: good ? 1 + (score >= 76) + (score >= 90) : 0 }; if (!best || (q.good - best.good || q.score - best.score) > 0) best = q;
    } return best;
  }
  ui() { const q = this.judge(), t = q ? `<b>${q.s.name}</b>${q.why}` : '取景框里还没有打卡地标', k = this.el.querySelector('i'); if (t !== this.t0) this.tip.innerHTML = this.t0 = t; this.el.classList.toggle('ok', !!q?.good); k.textContent = `${(56 / this.fov).toFixed(1)}×`; }
  shoot() { if (!this.on || this.wait) return; this.wait = 1; this.g.snd.shutter(); }
  // 渲染完成后立即取图
  after(cv) {
    if (!this.wait) return; this.wait = 0; const q = this.judge(), g = this.g, c = document.createElement('canvas'); c.width = 800; c.height = 450; const W = cv.width, H = cv.height, r = Math.min(W / 16, H / 9), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, (W - r * 16) / 2, (H - r * 9) / 2, r * 16, r * 9, 0, 0, 800, 450); g.hud.flash(1); this.last = c; if (!q || !q.good) { g.hud.card('照片没有打上卡', '', q ? `${q.s.name}：${q.why}` : '把打卡地标放进取景框再拍', 0); return; }
    x.fillStyle = '#0008'; x.fillRect(0, 414, 800, 36); x.fillStyle = '#f5eddd'; x.font = '600 17px "Microsoft YaHei",sans-serif'; x.fillText(`${q.s.name} · 常德`, 16, 438); x.textAlign = 'right'; x.fillText(`沅水之城 · ${g.who.name}`, 784, 438); const o = this.album[q.s.id], rec = !o || q.score >= o.s; if (rec) { this.album[q.s.id] = { s: q.score, st: q.star, img: c.toDataURL('image/jpeg', .82) }; try { localStorage.album = JSON.stringify(this.album); } catch { g.toast('浏览器空间不够，这张没有存进相册'); } }
    const n = SPOTS.filter(s => this.album[s.id]).length; g.hud.card(`${q.s.name} 打卡成功`, `${q.score}<small>分</small>`, rec ? `已存进相册（${n}/${SPOTS.length}）` : `相册里那张更好：${o.s} 分`, q.star, c); g.missions.hit('photo', q.s.id, q.score, q.star);
  }
}
