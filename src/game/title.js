// 标题画面：在真实的游戏城市里取景，几组镜头轮流播放
import * as THREE from 'three';
import { Vehicle } from './vehicle.js';
import { place } from '../world/places.js';
const V3 = THREE.Vector3, ease = t => t * t * (3 - 2 * t), A = new V3(), B = new V3();
class Rail { constructor(p) { this.p = p; this.l = [0]; for (let i = 1; i < p.length; i++) this.l.push(this.l[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); this.L = this.l.at(-1); } at(s, o = 0) { s = Math.max(0, Math.min(this.L - .01, s)); let i = 1; while (this.l[i] < s) i++; const a = this.p[i - 1], b = this.p[i], n = this.l[i] - this.l[i - 1], t = (s - this.l[i - 1]) / n, ux = (b.x - a.x) / n, uz = (b.z - a.z) / n; return { x: a.x + (b.x - a.x) * t - uz * o, z: a.z + (b.z - a.z) * t + ux * o, y: a.y + (b.y - a.y) * t, h: Math.atan2(ux, uz), g: (b.y - a.y) / n }; } }
export class Title {
  constructor(g) { this.g = g; this.on = false; this.i = 0; this.veil = document.querySelector('#veil'); }
  scenes() {
    const w = this.g.world, road = (id, f = () => true) => { const q = place(id); let b = null, bd = 1e9; for (const r of w.R) if (f(r)) for (const p of r.p) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = r; } } return new Rail(b.p); }, tun = new Rail(w.R.filter(r => r.t === 1).sort((a, b) => b.p.length - a.p.length)[0].p), br = road('bridge3', r => r.c >= 4 && Math.max(...r.p.map(p => p.y)) > 3), fix = (a, b) => k => { A.lerpVectors(a[0], b[0], k); B.lerpVectors(a[1], b[1], k); }, v = (...a) => new V3(...a);
    const P = place('wulingge'), W = place('wheel'), H = place('hejie'), D = w.pier, dx = Math.sin(D.h), dz = Math.cos(D.h), at = (u, f, y) => v(D.x + dz * u + dx * f, y, D.z - dx * u + dz * f); // 栈桥平台：u 向左，f 向湖心
    return [
      // 主角和自行车停在栈桥尽头，湖对面是亮灯的摩天轮和烟花
      { id: 'wheel', h: 19.05, T: 14, v: 'bicycle', show: 1, park: [at(2.1, .9).x, at(2.1, .9).z, D.h + 2.15, .95, .1, .75], side: .07, lamp: [at(5.6, 5.8, 3.2), at(1.6, .4, 1), 60], cam: fix([at(.1, 5.3, 1.35), v(W.x, 37, W.z)], [at(.9, 5.9, 1.9), v(W.x, 41, W.z)]) },
      { id: 'wulingge', h: 17.55, T: 11, cam: fix([v(-430, 1.3, 902), v(P.x, 15, P.z)], [v(-421, 6.5, 912), v(P.x, 17, P.z)]) },
      { id: 'bridge3', h: 17.7, T: 10, v: 'super', run: [br, br.L * .3, 24, -3.4], side: .06, follow: k => [-6.6 - k * 2.4, .75 + k * 1.9, 3.4 - k * 5.2, 5, 1.6 + k * 1.6] },
      { id: 'hejie', h: 18.02, T: 11, cam: fix([v(H.x - 121, .7, H.z + 66), v(H.x - 78, 5.4, H.z + 38)], [v(H.x - 112, 1.9, H.z + 73), v(H.x - 66, 5.6, H.z + 47)]) },
      { id: 'tunnel', h: 20, T: 9, v: 'super', run: [tun, tun.L * .3, 33, 0], side: .1, follow: k => [-7.8 + k * 3.2, 1.0 + k * .5, 2.2 - k * 1.1, 6, .75] },
      { id: 'baima', h: 17.6, T: 11, cam: fix([v(-1664, 1.4, -1358), v(-1626, 11, -1448)], [v(-1650, 5, -1368), v(-1626, 13, -1448)]) },
    ];
  }
  start() { const g = this.g; this.on = true; this.hour = g.sky.hour; g.clear(); if (g.car) g.car.o.visible = false; this.L = this.scenes(); this.cars = Object.fromEntries(['super', 'bicycle'].map(t => [t, new Vehicle(g.scene, g.world, t, g.color(t))])); this.hero = this.cars.super; g.camera.fov = 46; this.go(0); this.lay(); }
  // 画面主体让到右侧，左边留给菜单
  lay() { const c = this.g.camera, k = (this.side ?? 0) + (this.s?.side || 0); if (!this.on) c.clearViewOffset(); else c.setViewOffset(1000, 1000 / c.aspect, -k * 1000, 0, 1000, 1000 / c.aspect); c.updateProjectionMatrix(); }
  go(i) { const g = this.g, s = this.s = this.L[this.i = i % this.L.length]; this.t = 0; g.clear(); g.sky.hour = s.h; g.sky.last = -9; g.warp = 1; this.first = 1; this.lay(); if (g.world.show) { g.world.show.on = s.show || 0; g.world.show.aim = [80, -165]; if (s.show) g.world.show.prime(); } g.spot.intensity = 0; if (s.lamp) { g.spot.position.copy(s.lamp[0]); g.spot.target.position.copy(s.lamp[1]); g.spot.intensity = s.lamp[2]; } for (const t in this.cars) this.cars[t].o.visible = false; const v = this.hero = this.cars[s.v || 'super']; v.o.visible = !!(s.park || s.run); v.st = v.om = v.pitch = v.roll = 0; if (s.park) { const [x, z, h] = s.park; v.place(x, z, h, 1); if (v.S.ped) { v.roll = .07; v.st = .3; v.sync(); } } this.step(0); if (g.me) s.park || s.run ? (g.people.ready, s.park ? this.stand() : v.seat(g.people, g.me, .016)) : g.people.hide(g.me); }
  stand(dt = .016) { const [x, z, h, u, f, q] = this.s.park, g = this.g, a = Math.cos(h) * u + Math.sin(h) * f, b = -Math.sin(h) * u + Math.cos(h) * f; g.people.set(g.me, x + a, Math.max(.05, g.world.heightAt(x + a, z + b, 1)), z + b, h + q, 0, dt, 'idle'); }
  step(dt) {
    const s = this.s, g = this.g, k = ease(Math.min(1, this.t / s.T)) * .5 + Math.min(1, this.t / s.T) * .5, v = this.hero; if (s.run) { const [r, s0, sp, o] = s.run, q = r.at(s0 + this.t * sp, o); Object.assign(v, { x: q.x, z: q.z, y: q.y + (s.id === 'tunnel' ? 0 : .02), h: q.h, pitch: Math.atan(q.g), sp, vx: Math.sin(q.h) * sp, vz: Math.cos(q.h) * sp, om: 0 }); v.spin += sp / v.S.r * dt; v.sync(); }
    if (s.follow) { const [d, y, sd, hd, ty] = s.follow(k), fx = Math.sin(v.h), fz = Math.cos(v.h); A.set(v.x - fx * d + fz * sd, v.y + y, v.z - fz * d - fx * sd); B.set(v.x - fx * hd * .2, v.y + ty, v.z - fz * hd * .2); } else s.cam(k); const c = g.camera; c.position.copy(A); c.lookAt(B); g.focus.copy(s.run && s.follow ? A : B); if (!s.run || !s.follow) g.focus.y = 0;
  }
  update(dt) {
    const s = this.s, g = this.g; this.t += dt; if (this.t > s.T) { this.go(this.i + 1); dt = .016; } this.step(dt); const v = this.hero, on = v.o.visible, f = { x: g.focus.x, y: s.id === 'tunnel' ? -9 : 0, z: g.focus.z, h: 0, S: null }; if (g.me && this.s.park) this.stand(dt); else if (g.me && this.s.run) v.seat(g.people, g.me, dt); g.traffic.update(dt, f, on ? [v] : [], this.first); g.peds.update(dt, { ...f, x: this.s.park ? v.x : f.x, z: this.s.park ? v.z : f.z }, g.traffic.a.filter(c => c.on), g.traffic, this.first); this.first = 0;
    const u = Math.min(this.t / .9, (this.s.T - this.t) / .7); this.veil.style.opacity = Math.max(0, 1 - u);
  }
  stop() { if (!this.on) return; const g = this.g; this.on = false; for (const t in this.cars) this.cars[t].remove(); this.hero = this.cars = null; if (g.world.show) g.world.show.on = 0; this.lay(); g.camera.fov = 60; g.camera.updateProjectionMatrix(); g.sky.hour = this.hour; g.land(); this.veil.style.opacity = 1; setTimeout(() => { this.veil.style.transition = 'opacity .7s'; this.veil.style.opacity = 0; setTimeout(() => this.veil.style.transition = '', 800); }, 120); }
}
