import * as THREE from 'three';
import { place, ll } from '../world/places.js';
const pick = a => a[Math.random() * a.length | 0];
export class Missions { // 三个可重复任务，纪录存在本机
  constructor(g) {
    this.g = g; this.cur = null; const R = (la, lo, c = 3) => g.nearRoad(...(la > 90 || typeof lo === 'undefined' ? [0, 0] : ll(la, lo)), c), P = id => g.nearRoad(place(id).x, place(id).z, 3);
    this.def = [
      { id: 'noodle', name: '早粉快跑', at: P('laoximen'), tip: '限时把牛肉粉送到各处', make: () => ({ stops: [['市一中校门', P('yizhong')], ['武陵阁步行街', P('buxing')], ['武陵阁', P('wulingge')]], v: 9.5, slack: 28 }) },
      { id: 'taxi', name: '接站', at: P('station'), tip: '载客平稳到达，急刹和碰撞会扣分', make: () => { const d = pick(['yizhong', 'hejie', 'wheel', 'mall', 'wulingge', 'stadium']); return { stops: [[place(d).name, P(d)]], v: 10.5, slack: 35, smooth: 100 }; } },
      { id: 'lake', name: '环湖夜驰', at: R(29.0567, 111.7279), tip: '沿柳叶湖依次通过检查点', make: () => ({ stops: [[29.0655, 111.7307], [29.0753, 111.7358], [29.0780, 111.7338], [29.0821, 111.7269], [29.0930, 111.7307]].map(([a, b], i) => [`检查点 ${i + 1}/5`, R(a, b)]), v: 13, slack: 14, night: 1 }) },
    ];
    this.ring = new THREE.Group(); const mk = (c, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .38, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); return m; };
    for (const d of this.def) { d.m = mk(0xffa030, 3); d.m.position.set(d.at.x, d.at.y + 1.6, d.at.z); g.scene.add(d.m); } this.tm = mk(0xff5a88, 5); this.tm.scale.y = 5; this.tm.visible = false; g.scene.add(this.tm); this.best = JSON.parse(localStorage.best || '{}'); this.el = document.querySelector('#mission');
  }
  starts() { return this.cur ? [] : this.def.map(d => ({ x: d.at.x, z: d.at.z, name: d.name })); }
  get target() { return this.cur ? this.cur.stops[this.cur.i][1] : null; }
  near(p) { return this.cur ? null : this.def.find(d => Math.hypot(d.at.x - p.x, d.at.z - p.z) < 6.5); }
  start(d) { const c = this.cur = { d, i: 0, t: 0, ...d.make() }; let L = 0, p = d.at; for (const s of c.stops) { L += this.g.pathLen(p, s[1]); p = s[1]; } c.limit = L / c.v + c.slack; c.len = L; if (c.night) this.g.sky.hour = 19.6; this.g.toast(`${d.name}\n${d.tip}`); if (!this.g.driving) this.g.summon(d.id === 'taxi' ? 'taxi' : d.id === 'noodle' ? 'scooter' : 'sedan'); this.aim(); }
  aim() { const t = this.target; this.g.setWay(t, true); }
  end(ok, why) { const c = this.cur, d = c.d; this.cur = null; this.tm.visible = false; this.el.style.display = 'none'; this.g.setWay(null); this.last = { id: d.id, ok, t: c.t }; if (ok) { const sc = Math.round(Math.max(0, c.limit - c.t) * 3 + (c.smooth ?? 60) + c.len / 60), b = this.best[d.id] || 0; if (sc > b) { this.best[d.id] = sc; localStorage.best = JSON.stringify(this.best); } this.g.toast(`${d.name} 完成！得分 ${sc}${sc > b ? '（新纪录）' : `，纪录 ${b}`}`); this.g.snd.chime(1); } else { this.g.toast(`${d.name} 失败：${why}`); this.g.snd.chime(0); } }
  update(dt, t) { const p = this.g.pos; for (const d of this.def) { d.m.visible = !this.cur; d.m.rotation.y = t; } const c = this.cur; if (!c) return; c.t += dt; const [n, q] = c.stops[c.i]; this.tm.visible = true; this.tm.position.set(q.x, q.y + 8, q.z); if (c.smooth !== undefined && this.g.driving) { const v = this.g.car; if (v.hit > 1.5) c.smooth = Math.max(0, c.smooth - v.hit * 2); if (Math.abs(v.acc) > 9.5 || Math.abs(v.lat) > 7) c.smooth = Math.max(0, c.smooth - dt * 9); } this.el.style.display = 'block'; this.el.innerHTML = `<b>${c.d.name}</b>前往：${n}<br>剩余 ${Math.max(0, c.limit - c.t).toFixed(0)} 秒 · ${Math.round(Math.hypot(q.x - p.x, q.z - p.z))} 米${c.smooth !== undefined ? `<br>平稳度 ${c.smooth.toFixed(0)}` : ''}`; if (Math.hypot(q.x - p.x, q.z - p.z) < 9 && Math.abs(q.y - p.y) < 5) { c.i++; if (c.i >= c.stops.length) return this.end(true); this.g.snd.chime(1); this.aim(); } else if (c.t > c.limit) this.end(false, '超时了'); }
}
