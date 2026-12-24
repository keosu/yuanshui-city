import * as THREE from 'three';
import { carGeo, SPEC, SEAT, lightMat, glassMat, loadSuper } from './models.js';
import { hitStatic } from './phys.js';
const cache = {}, E = new THREE.Euler(0, 0, 0, 'YXZ'); let trimM;
export const vehicleGeo = (t, q = 0) => cache[t + q] ||= carGeo(t, q), trimMat = () => trimM ||= lightMat({ roughness: .24, metalness: .3 }), preload = async () => { const g = await loadSuper(); cache.super1 = g[1]; cache.super0 = g[0]; }; const RAKE = new THREE.Vector3(0, .76, -.3).normalize(), SM = new THREE.Matrix4();
const SA = new THREE.Vector3(0, -.38, .92).normalize();
export class Vehicle {
  constructor(scene, w, type, color) {
    this.w = w; this.type = type; this.S = SPEC[type]; this.m = this.S.m; const g = vehicleGeo(type, 1), o = this.o = new THREE.Group(), tm = trimMat(); this.paint = new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .35, clearcoat: .9, clearcoatRoughness: .06, side: 2 });
    for (const [q, m] of [[g.paint, this.paint], [g.trim, tm]]) { const a = new THREE.Mesh(q, m); a.castShadow = true; o.add(a); }
    this.wh = g.wheels.map(([x, z]) => { const p = new THREE.Group(), m = new THREE.Mesh(x >= 0 ? g.wheel : g.wheelL, tm); p.position.set(x, this.S.r, z); p.add(m); m.castShadow = true; o.add(p); return p; });
    if (g.glass) { const a = new THREE.Mesh(g.glass, glassMat()); a.renderOrder = 2; o.add(a); } if (g.sw) { const p = this.sw = new THREE.Group(), m = new THREE.Mesh(g.sw.g, tm); p.position.set(...g.sw.p); p.rotation.x = g.sw.rx || 0; this.swb = g.sw.bar; this.tilt = g.sw.tilt || 0; p.add(m); o.add(p); }
    scene.add(o); this.scene = scene; o.matrixAutoUpdate = true; for (const k of ['x', 'y', 'z', 'h', 'vx', 'vy', 'vz', 'om', 'st', 'sp', 'pitch', 'roll', 'hit', 'spin', 'acc', 'lat', 'pf']) this[k] = 0;
  }
  place(x, z, h, y = 0) { this.x = x; this.z = z; this.h = h; this.y = this.w.heightAt(x, z, y + 1); this.vx = this.vz = this.vy = this.om = this.pf = 0; this.sync(); }
  update(dt, I) { // I：油门 th、转向 st、手刹 hb；空表示无人驾驶
    const S = this.S, fx = Math.sin(this.h), fz = Math.cos(this.h), th = I ? I.th : 0, br = I ? I.hb : 1; let f = this.vx * fx + this.vz * fz, s = -this.vx * fz + this.vz * fx;
    if (th > 0) f += (f < 0 ? 11 : S.acc * Math.max(0, 1 - f / S.vmax)) * dt * th; else if (th < 0) f += (f > .3 ? -11 : -S.acc * .55 * Math.max(0, 1 + f / 9)) * dt * -th; f -= f * (.045 + (th ? 0 : .32)) * dt; if (br) f -= Math.sign(f) * Math.min(Math.abs(f), (I ? 7 : 6) * dt);
    const max = .62 / (1 + Math.abs(f) * .055), lim = 8.5 / Math.max(2, Math.abs(f)); this.st += ((I ? I.st : 0) * max - this.st) * Math.min(1, dt * 7); const yr = Math.max(-lim, Math.min(lim, f * Math.tan(this.st) / (S.wb * 2))) * (br && I ? 1.45 : 1); this.h += (yr + this.om) * dt; this.om *= Math.exp(-dt * 3.2); s *= Math.exp(-dt * (Math.abs(this.om) > .3 ? 2 : br && I ? 1.6 : 7.5));
    const gx = Math.sin(this.h), gz = Math.cos(this.h), px = this.x, pz = this.z; this.vx = gx * f - gz * s; this.vz = gz * f + gx * s; this.x += this.vx * dt; this.z += this.vz * dt; this.hit = 0; if (I || Math.abs(f) + Math.abs(s) + Math.abs(this.om) > .02) this.hit = hitStatic(this.w, this, this.y);
    let y = this.w.heightAt(this.x, this.z, this.y);
    if (y < this.y - 1.3 && this.y > .8 && this.vy === 0) { // 桥边护栏
      const vn = Math.hypot(this.vx, this.vz), q = this.w.roadAt(px, pz, 2, this.y + 1.5); this.x = px; this.z = pz; if (q) { const a = q.e.a, b = q.e.b, l = q.e.l, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, d = this.vx * ux + this.vz * uz; this.vx = ux * d * .96; this.vz = uz * d * .96; this.x += (a.x + (b.x - a.x) * q.t - px) * .03 + this.vx * dt; this.z += (a.z + (b.z - a.z) * q.t - pz) * .03 + this.vz * dt; } else this.vx = this.vz = 0; this.hit = Math.max(this.hit, Math.min(2, vn * .1)); y = this.w.heightAt(this.x, this.z, this.y); }
    if (y >= this.y - .25) { this.y += (y - this.y) * Math.min(1, dt * 14); this.vy = 0; } else { this.vy -= 16 * dt; this.y = Math.max(y, this.y + this.vy * dt); if (this.y === y) this.vy = 0; }
    const L = S.wb, hf = this.w.heightAt(this.x + gx * L, this.z + gz * L, this.y + .3), hb = this.w.heightAt(this.x - gx * L, this.z - gz * L, this.y + .3), pt = Math.abs(hf - hb) < 1.2 ? Math.atan2(hf - hb, L * 2) : 0, lean = this.type === 'scooter' ? -.055 : S.H > 1.8 ? .012 : .008;
    this.sp = f; this.acc = (f - this.pf) / Math.max(dt, .001); this.pf = f; this.lat = yr * f; this.pitch += (pt + Math.max(-.025, Math.min(.018, this.acc * .0028)) - this.pitch) * Math.min(1, dt * 8); this.roll += (Math.max(-.5, Math.min(.5, yr * f * lean)) - this.roll) * Math.min(1, dt * 6); this.spin += f / S.r * dt; this.sync();
  }
  sync() { this.o.position.set(this.x, this.y, this.z); this.o.rotation.copy(E.set(-this.pitch, this.h, this.roll)); this.wh.forEach((p, i) => { p.rotation.y = i < (this.type === 'scooter' ? 1 : 2) ? this.st : 0; p.children[0].rotation.x = this.spin; }); if (this.sw) { const s = Math.max(-1, Math.min(1, this.st / .5)), m = this.sw.children[0]; if (this.swb) this.sw.quaternion.setFromAxisAngle(RAKE, s * .5); else if (this.tilt) m.quaternion.setFromAxisAngle(SA, -s * .75); else m.rotation.z = -s * .75; } }
  // 驾驶员：坐进真人模型，手随方向盘或车把转动
  seat(people, h, dt) { const s = Math.max(-1, Math.min(1, this.st / .5)), o = this.o; o.updateMatrix(); if (this.type === 'scooter') { this.foot = (this.foot ?? 1) + ((Math.abs(this.sp) < .5 ? 1 : 0) - (this.foot ?? 1)) * Math.min(1, dt * 6); people.ride(h, o.matrix, s, this.foot); } else people.drive(h, SM.makeTranslation(...SEAT[this.type]).premultiply(o.matrix), s); }
  remove() { this.scene.remove(this.o); this.paint.dispose(); }
}
