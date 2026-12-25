import * as THREE from 'three';
import { place, ll } from '../world/places.js';
import { RIVER_Y } from '../world/world.js';
import { SPOTS } from './photo.js';
import { GRADE } from './traps.js';
import { PAD } from './tour.js';
import { DOCKS } from '../world/route.js';
import { T as TC } from '../ui/touch.js';
const pick = a => a[Math.random() * a.length | 0], save = (k, v) => localStorage[k] = JSON.stringify(v);
// 游泳航线：由西向东顺水，离岸四五十米，在武陵阁下游上岸
const BUOY = [[-588, 1032], [-530, 1064], [-470, 1086], [-410, 1108], [-352, 1140]], SHORE = [-300, 1131];
export class Missions { // 可重复任务，纪录存在本机。tag 为空：开车送达；swim：游泳；photo：打卡；trap：测速
  constructor(g) {
    this.g = g; this.cur = null; const R = (la, lo, c = 3) => g.nearRoad(...ll(la, lo), c), P = id => g.nearRoad(place(id).x, place(id).z, 3);
    this.def = [
      { id: 'noodle', name: '早粉快跑', from: '老西门', at: P('laoximen'), car: 'scooter', tip: '限时把牛肉粉送到各处', make: () => ({ stops: [['市一中校门', P('yizhong')], ['武陵阁步行街', P('buxing')], ['武陵阁', P('wulingge')]], v: 9.5, slack: 28 }) },
      { id: 'taxi', name: '高铁接站', from: '常德站', at: P('station'), car: 'taxi', tip: '载客平稳到达，急刹和碰撞会扣分', make: () => { const d = pick(['yizhong', 'hejie', 'wheel', 'mall', 'wulingge', 'stadium']); return { stops: [[place(d).name, P(d)]], v: 10.5, slack: 35, smooth: 100 }; } },
      { id: 'lake', name: '环湖夜驰', from: '柳叶湖', at: R(29.0567, 111.7279), car: 'sedan', tip: '沿柳叶湖依次通过检查点', make: () => ({ stops: [[29.0655, 111.7307], [29.0753, 111.7358], [29.0780, 111.7338], [29.0821, 111.7269], [29.0930, 111.7307]].map(([a, b], i) => [`检查点 ${i + 1}/5`, R(a, b)]), v: 13, slack: 14, night: 1 }) },
      { id: 'swim', name: '沅江游泳', from: '武陵阁西侧江边', at: { x: -620, z: 983, y: 0 }, tag: 'swim', tip: '顺水穿过五道浮标，再游回岸边', make: () => ({ stops: [...BUOY.map(([x, z], i) => [`浮标 ${i + 1}/5`, { x, z, y: RIVER_Y }]), ['岸边', { x: SHORE[0], z: SHORE[1], y: RIVER_Y }]], v: 1.75, slack: 22, rad: 6.5 }) },
      { id: 'photo', name: '网红打卡', from: '武陵阁步行街', at: P('buxing'), car: 'scooter', tag: 'photo', tip: '去八处地标拍照，不限时间', make: () => ({ stops: SPOTS.map(s => [s.name, { x: s.x, z: s.z, y: 0 }, s.id, s.say]) }) },
      { id: 'speed', name: '定点测速', from: '洞庭大道', at: P('xinxili'), car: 'super', tag: 'trap', tip: '六处测速点，看能开多快', make: () => ({ stops: g.traps.a.map(t => [`${t.name}测速点`, t.way, t.id]) }) },
      { id: 'cruise', name: '夜游紫河', from: '常德河街码头', at: { x: DOCKS[0].x - DOCKS[0].nx * 3.6, z: DOCKS[0].z - DOCKS[0].nz * 3.6, y: 0 }, tag: 'tour', kind: 'boat', tip: '坐画舫穿过六座桥，到白马湖码头', make: () => ({ stops: g.tour.stops('boat') }) },
      { id: 'balloon', name: '云上常德', from: '柳叶湖摩天轮', at: { x: PAD[0] + 4.2, z: PAD[1] + 3, y: 0 }, tag: 'tour', kind: 'balloon', tip: '坐热气球从柳叶湖飞到沅江边', make: () => ({ stops: g.tour.stops('balloon') }) },
    ]; { const at = (k, s, o = 0) => { g.race.P = g.race.build(k); const q = g.race.at(s, o); return { x: q.x, z: q.z, y: 0 }; }, r = (id, name, from, kind, p, tip) => ({ id, name, from, at: p, tag: 'race', kind, tip }); this.def.unshift(r('rcar', '大道争锋', '洞庭大道', 'car', at('car', 52, 7.5), '超跑绕城一圈，和五个对手抢线'), r('rskate', '诗墙滑行', '诗墙步道', 'skate', at('skate', 24, 2), '踩滑板过跳台，翻板攒冲刺'), r('rfoil', '沅江踏浪', '诗墙江边', 'foil', at('skate', 62, -4), '驾水翼穿过水门，钻过沅水大桥'), r('rsword', '御剑穿云', '武陵阁江边', 'sword', at('skate', 172, -4), '踏沅芷剑穿光环，直入体育场')); }
    this.ring = new THREE.Group(); const mk = (c, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .38, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); return m; };
    for (const d of this.def) { d.m = mk(0xffa030, d.tag === 'swim' ? 2 : 3); d.m.position.set(d.at.x, d.at.y + 1.6, d.at.z); g.scene.add(d.m); } this.tm = mk(0xff5a88, 5); this.tm.scale.y = 5; this.tm.visible = false; g.scene.add(this.tm); this.best = JSON.parse(localStorage.best || '{}'); this.star = JSON.parse(localStorage.star || '{}'); this.el = document.querySelector('#mission'); this.buoys();
  }
  // 每道浮标两个，中间穿过
  buoys() { const g = new THREE.LatheGeometry([[0, .95], [.1, .93], [.16, .5], [.42, .16], [.46, -.05], [.3, -.32], [0, -.36]].reverse().map(q => new THREE.Vector2(...q)), 18), B = this.bu = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .4 }), BUOY.length * 2); B.castShadow = true; B.visible = false; B.frustumCulled = false; this.bp = []; BUOY.forEach(([x, z], i) => { const a = BUOY[i - 1] || [-610, 1000], b = BUOY[i + 1] || SHORE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const s of [-1, 1]) { B.setColorAt(this.bp.length, new THREE.Color(s > 0 ? '#ff5a1f' : '#ffd21f')); this.bp.push([x + nx * 4.6 * s, z + nz * 4.6 * s]); } }); this.g.scene.add(B); }
  starts() { return this.cur ? [] : this.def.map(d => ({ x: d.at.x, z: d.at.z, name: d.name })); }
  get target() { return this.cur ? this.cur.stops[this.cur.i]?.[1] : null; }
  near(p) { return this.cur ? null : this.again && performance.now() < this.agT ? this.again : this.def.find(d => Math.hypot(d.at.x - p.x, d.at.z - p.z) < (d.tag === 'swim' ? 3.5 : 6.5) && Math.abs(d.at.y - p.y) < 3); }
  // 比赛结束：记名次，十几秒内按 E 可以再来一次
  won(d, r) { const g = this.g; this.cur = null; this.el.classList.remove('on'); this.uk = null; this.last = { id: d.id, ok: true, t: r.t, rank: r.rank, star: r.star }; if (r.star > (this.star[d.id] || 0)) { this.star[d.id] = r.star; save('star', this.star); } g.hud.podium(d.name, r); this.again = d; this.agT = performance.now() + 16000; }
  start(d) {
    this.agT = 0; if (d.tag === 'race') { this.cur = { d, i: 0, t: 0, got: {}, stops: [], limit: 1e9 }; this.g.race.start(d); return; }
    const g = this.g, c = this.cur = { d, i: 0, t: 0, got: {}, ...d.make() }; let L = 0, p = d.at; if (c.v) for (const s of c.stops) { L += d.tag === 'swim' ? Math.hypot(s[1].x - p.x, s[1].z - p.z) : g.pathLen(p, s[1]); p = s[1]; } c.limit = c.v ? L / c.v + c.slack : Infinity; c.len = L; if (c.night) g.sky.hour = 19.6; g.toast(`${d.name}\n${d.tip}`); if (!g.driving && d.car) g.summon(d.car); if (d.tag === 'swim') { this.bu.visible = true; g.swim.air = 1; } if (d.tag === 'tour') g.tour.start(d.kind);
    this.aim(); this.uk = null; this.el.innerHTML = `<b>${d.name}</b><p></p><div class="stops">${c.stops.map(() => '<i></i>').join('')}</div>${c.v ? '<div class="time"><i></i></div>' : ''}<dl></dl><small></small>`; this.el.classList.add('on'); this.ui();
  }
  ui() {
    if (this.cur?.d.tag === 'race') { this.g.race.uk = ''; return; } const c = this.cur, p = this.g.pos, [n, q, , say] = c.stops[c.i], E = this.el, tag = c.d.tag, l = Math.max(0, c.limit - c.t), m = Math.round(Math.hypot(q.x - p.x, q.z - p.z)), d = m > 1500 ? (m / 1000).toFixed(1) + ' 公里' : m + ' 米', G = Object.values(c.got), T = this.g.tour, rows = [...(c.v ? [['剩余', `${l.toFixed(0)} 秒`]] : []), ['距离', d], ...(tag === 'tour' ? T.on === 'boat' ? [['航速', `${(T.sp * 3.6).toFixed(0)} km/h`]] : [['高度', `${Math.max(0, T.air.y).toFixed(0)} 米`], ['速度', `${(Math.hypot(T.air.vx, T.air.vz) * 3.6).toFixed(0)} km/h`]] : []), ...(c.smooth !== undefined ? [['平稳度', c.smooth.toFixed(0)]] : []), ...(tag === 'photo' || tag === 'trap' ? [['完成', `${G.length}/${c.stops.length}`]] : [])], k = n + rows.join(); if (k === this.uk) return; this.uk = k; E.querySelector('p').textContent = tag === 'photo' ? `去${n}拍照` : tag === 'trap' ? `全速通过${n}` : tag === 'tour' ? `下一处：${n}` : `前往 ${n}`; E.querySelector('dl').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); E.querySelector('small').innerHTML = TC.on ? (tag === 'photo' || tag === 'trap' ? '<button data-k="KeyG">直接过去</button>' : '') + '<button data-k="KeyX">放弃</button>' : tag === 'photo' ? `${say}。<kbd>P</kbd>举起相机 <kbd>G</kbd>直接过去` : tag === 'trap' ? '<kbd>G</kbd>送到起步的地方' : tag === 'tour' ? T.on === 'boat' ? '<kbd>Shift</kbd>快进 <kbd>F</kbd>靠岸下船' : T.auto ? '<kbd>Shift</kbd>快进 <kbd>WASD</kbd>自己飞' : '<kbd>空格</kbd>上升 <kbd>Q</kbd>下降 <kbd>G</kbd>回航线' : ''; if (c.v) E.querySelector('.time i').style.width = l / c.limit * 100 + '%'; E.classList.toggle('late', l < 15); E.querySelectorAll('.stops i').forEach((e, i) => e.className = i < c.i ? 'done' : i === c.i ? 'now' : '');
  }
  aim() { this.g.setWay(this.target, this.cur.d.tag === 'swim' || this.cur.d.tag === 'tour'); }
  // 直接去下一个目标
  skip() { const c = this.cur, id = c?.stops[c.i]?.[2]; if (!id) return; if (c.d.tag === 'photo') { this.g.photo.stop(); this.g.teleport(id); this.aim(); } else { this.g.traps.go(id); this.aim(); } }
  // 打卡和测速的成绩；不按顺序完成也算
  hit(tag, id, v, star) { const c = this.cur; if (!c || c.d.tag !== tag) return; const j = c.stops.findIndex((s, i) => i >= c.i && s[2] === id); if (j < 0) { if (c.got[id]?.v < v) c.got[id] = { v, star }; return; } c.got[id] = { v, star }; [c.stops[c.i], c.stops[j]] = [c.stops[j], c.stops[c.i]]; if (++c.i >= c.stops.length) { c.i--; setTimeout(() => this.cur === c && this.end(true), 2600); return; } this.aim(); this.ui(); }
  end(ok, why, quiet) {
    const c = this.cur, d = c.d, g = this.g; this.cur = null; this.tm.visible = this.bu.visible = false; this.el.classList.remove('on'); this.uk = null; g.setWay(null); if (d.tag === 'tour') g.tour.stop(1); if (d.tag === 'race') g.race.stop(); this.last = { id: d.id, ok, t: c.t }; if (!ok) { if (!quiet) { g.hud.result({ ok, name: d.name, why }); g.snd.chime(0); } return; }
    const G = Object.values(c.got), avg = G.length ? G.reduce((s, q) => s + q.v, 0) / G.length : d.tag === 'tour' ? c.stops.length : 0, l = 1 - c.t / c.limit, sc = Math.round(c.v ? Math.max(0, c.limit - c.t) * 3 + (c.smooth ?? 60) + c.len / 60 : avg), star = d.tag === 'tour' ? 3 : d.tag === 'trap' ? Math.max(1, GRADE.filter(q => avg >= q).length) : d.tag === 'photo' ? 1 + (avg >= 76) + (avg >= 88) : 1 + (l > .15) + (l > .33 && (c.smooth ?? 100) > 80), b = this.best[d.id] || 0; if (sc > b) { this.best[d.id] = sc; save('best', this.best); } if (star > (this.star[d.id] || 0)) { this.star[d.id] = star; save('star', this.star); }
    this.last.score = sc; g.photo.stop(); g.hud.result({ ok, name: d.name, score: sc, best: Math.max(sc, b), rec: sc > b, t: c.t, star, unit: d.tag === 'trap' ? '平均车速' : d.tag === 'photo' ? '平均分' : d.tag === 'tour' ? '看过的景点' : '得分' }); g.snd.chime(1);
  }
  update(dt, t) {
    const p = this.g.pos; for (const d of this.def) { d.m.visible = !this.cur; d.m.rotation.y = t; } const c = this.cur; if (!c || c.d.tag === 'race') return; c.t += dt; const [n, q] = c.stops[c.i], sw = c.d.tag === 'swim'; if (sw) { const M = this.M ||= new THREE.Matrix4(), E = this.E ||= new THREE.Euler(); this.bp.forEach(([x, z], i) => { M.makeRotationFromEuler(E.set(Math.sin(t * 1.4 + i) * .1, i, Math.cos(t * 1.1 + i * 2) * .1)).setPosition(x, RIVER_Y + .1 + Math.sin(t * 1.6 + i * 1.7) * .06, z); this.bu.setMatrixAt(i, M); }); this.bu.instanceMatrix.needsUpdate = true; }
    this.tm.visible = c.d.tag !== 'photo' && c.d.tag !== 'tour'; this.tm.position.set(q.x, q.y + (sw ? 3 : 8), q.z); this.tm.scale.set(sw ? .8 : 1, sw ? 2 : 5, sw ? .8 : 1); if (c.smooth !== undefined && this.g.driving) { const v = this.g.car; if (v.hit > 1.5) c.smooth = Math.max(0, c.smooth - v.hit * 2); if (Math.abs(v.acc) > 9.5 || Math.abs(v.lat) > 7) c.smooth = Math.max(0, c.smooth - dt * 9); } this.ui(); if (c.d.tag === 'photo' || c.d.tag === 'trap' || c.d.tag === 'tour') return;
    if (Math.hypot(q.x - p.x, q.z - p.z) < (c.rad || 9) && Math.abs(q.y - p.y) < 5) { c.i++; if (c.i >= c.stops.length) return this.end(true); this.g.snd.chime(1); this.aim(); } else if (c.t > c.limit) this.end(false, '超时了');
  }
}
