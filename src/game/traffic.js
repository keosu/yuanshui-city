import * as THREE from 'three';
import { vehicleGeo, trimMat } from './vehicle.js';
import { SPEC } from './models.js';
import { hitStatic, hitPair, pushOut } from './phys.js';
import { signalState } from '../world/street.js';
import { uT } from '../world/flora.js';
import { AVATARS } from './people.js';
const R = Math.random, pick = a => a[R() * a.length | 0], ang = a => Math.atan2(Math.sin(a), Math.cos(a)), COL = ['#e8e9ea', '#e8e9ea', '#1c1e21', '#8d9399', '#c4c8cb', '#5b1f22', '#22384f', '#3a4a3e', '#b7a98c'], SPD = [4, 3, 5, 8, 10, 12.5, 14.5, 18];
export class Traffic {
  constructor(scene, w) {
    this.w = w; this.a = []; this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.O = new THREE.Vector3(1, 1, 1);
    const pm = new THREE.MeshStandardMaterial({ roughness: .26, metalness: .35, side: 2 }); this.kinds = [['sedan', 11], ['suv', 6], ['taxi', 5], ['van', 3], ['truck', 2], ['bus', 2]].map(([t, n]) => { const g = vehicleGeo(t), p = new THREE.InstancedMesh(g.paint, pm, n), q = new THREE.InstancedMesh(g.trimW, trimMat(), n); for (const m of [p, q]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); } for (let i = 0; i < n; i++) this.a.push({ t, i, p, q, S: SPEC[t], m: SPEC[t].m, on: false, vx: 0, vz: 0, om: 0, y: 0 }); return [p, q]; });
  }
  edge(f, r0, r1, c) { for (let k = 0; k < 24; k++) { const a = R() * 6.283, d = r0 + R() * (r1 - r0), e = this.w.seg.at(f.x + Math.cos(a) * d, f.z + Math.sin(a) * d).filter(e => c(e.r)); if (e.length) return pick(e); } return null; }
  off(c, r) { const n = Math.max(1, Math.round((r.w - .6) / 3.5)); if (r.one) { const k = R() * n | 0; return -r.w / 2 + (k + .5) * r.w / n; } const h = Math.max(1, n >> 1), k = R() * h | 0; return r.w < 6.5 ? r.w / 4 : (k + .5) * (r.w / 2) / h; }
  next(c, n, r, from) { const big = c.t === 'bus' || c.t === 'truck', o = (this.w.adj[n] || []).filter(e => e.to !== from && e.r.c >= 2 && (!big || e.r.c >= 4)); if (!o.length) return null; const s = o.find(e => e.r === r || r.name && e.r.name === r.name); return s && R() < .72 ? s : pick(o); }
  spawn(c, f, r0, r1) {
    const e = this.edge(f, r0, r1, r => r.c >= (c.t === 'bus' || c.t === 'truck' ? 4 : 3)); if (!e) return; const rev = !e.r.one && R() < .5, A = rev ? e.b : e.a, B = rev ? e.a : e.b, l = e.l, ux = (B.x - A.x) / l, uz = (B.z - A.z) / l, s = l * (.2 + R() * .6), o = this.off(c, e.r), x = A.x + ux * s - uz * o, z = A.z + uz * s + ux * o; if (Math.hypot(x - f.x, z - f.z) < 9) return; for (const q of this.a) if (q.on && Math.hypot(q.x - x, q.z - z) < 13) return;
    Object.assign(c, { A, B, r: e.r, o, x, z, y: A.y + (B.y - A.y) * s / l, h: Math.atan2(ux, uz), v: SPD[e.r.c] * .7, k: .8 + R() * .35, st: 0, hold: 0, dyn: 0, om: 0, vx: 0, vz: 0, skip: 0, rec: 0, on: true }); c.N = this.next(c, B.id, e.r, A.id); c.p.setColorAt(c.i, new THREE.Color(c.t === 'bus' ? '#2f7f86' : c.t === 'taxi' ? '#1f6f5c' : c.t === 'truck' ? pick(['#e6e7e4', '#dfe3e6', '#3d6a92']) : pick(COL))); c.p.instanceColor.needsUpdate = true;
  }
  stop(c, hx, hz) { // 前方停车线：红灯或来得及刹住的黄灯，返回到线距离
    let b = 1e9; const seen = new Set(); for (const d of [0, 30]) for (const s of this.w.stops.at(c.x + hx * d, c.z + hz * d)) { if (seen.has(s)) continue; seen.add(s); const dx = s.x - c.x, dz = s.z - c.z, a = dx * hx + dz * hz - c.S.L / 2 - .8; if (a < -2.5 || a > 55 || a > b || Math.abs(ang(s.h - c.h)) > .6 || Math.abs(dz * hx - dx * hz) > s.hw + 1.5) continue; if (c.skip > 0) continue; if (a < 0) { c.skip = 34; continue; } const q = signalState(s.axis, s.off, uT.value); if (q === 0 || q === 1 && a < c.v * c.v / 9) continue; b = a; } return b;
  }
  update(dt, f, pl, first) {
    let budget = first ? 99 : 1; const act = this.a.filter(c => c.on); for (const c of this.a) {
      if (!c.on) { if (budget-- > 0) this.spawn(c, f, first ? 25 : 140, 270); if (!c.on) { this.M.makeScale(0, 0, 0); c.p.setMatrixAt(c.i, this.M); c.q.setMatrixAt(c.i, this.M); } continue; }
      const far = Math.hypot(c.x - f.x, c.z - f.z); if (far > 330) { c.on = false; continue; }
      const { A, B } = c, l = Math.hypot(B.x - A.x, B.z - A.z) || .01, ux = (B.x - A.x) / l, uz = (B.z - A.z) / l, s = (c.x - A.x) * ux + (c.z - A.z) * uz, left = l - s;
      if (c.dyn) { // 被撞后按惯性滑行，停稳后重新上路
        const hx = Math.sin(c.h), hz = Math.cos(c.h); let a = c.vx * hx + c.vz * hz, b = -c.vx * hz + c.vz * hx; a -= Math.sign(a) * Math.min(Math.abs(a), 4 * dt); b -= Math.sign(b) * Math.min(Math.abs(b), 9 * dt); c.h += c.om * dt; c.om *= Math.exp(-dt * 2.6); const gx = Math.sin(c.h), gz = Math.cos(c.h); c.vx = gx * a - gz * b; c.vz = gz * a + gx * b; c.x += c.vx * dt; c.z += c.vz * dt; hitStatic(this.w, c, c.y); c.hold -= dt; if (c.hold <= 0 && Math.hypot(c.vx, c.vz) < .4) { c.dyn = 0; c.v = 0; c.om = 0; c.rec = 6; } if (Math.hypot(c.x - A.x - ux * s, c.z - A.z - uz * s) > c.r.w / 2 + 14) c.on = false;
      } else {
        let vt = SPD[c.r.c] * c.k, la = 5 + c.v * .45, tx, tz; if (left < la && c.N) { const D = this.w.nodes[c.N.to], m = Math.hypot(D.x - B.x, D.z - B.z) || .01, wx = (D.x - B.x) / m, wz = (D.z - B.z) / m, turn = 1 - (wx * ux + wz * uz), o = turn > .1 ? Math.min(c.N.r.w / 4, c.N.r.one ? 0 : 9) || 0 : c.o, q = Math.min(la - Math.max(0, left), m); tx = B.x + wx * q - wz * o; tz = B.z + wz * q + wx * o; if (turn > .15) vt = Math.min(vt, 4.5); } else { tx = A.x + ux * (s + la) - uz * c.o; tz = A.z + uz * (s + la) + ux * c.o; if (c.N && left < 28) { const D = this.w.nodes[c.N.to], m = Math.hypot(D.x - B.x, D.z - B.z) || .01; if ((D.x - B.x) / m * ux + (D.z - B.z) / m * uz < .8) vt = Math.min(vt, 6); } }
        if (left < .8) { if (!c.N) { c.on = false; continue; } const D = this.w.nodes[c.N.to]; if (c.N.r !== c.r) c.o = this.off(c, c.N.r); c.A = B; c.B = D; c.r = c.N.r; c.N = this.next(c, D.id, c.r, B.id); }
        const dh = ang(Math.atan2(tx - c.x, tz - c.z) - c.h); c.rec -= dt; if (Math.abs(dh) > 2.2 && c.rec <= 0) { c.on = false; continue; } c.h += Math.max(-1.5, Math.min(1.5, dh * 2.6)) * dt * Math.max(c.rec > 0 ? .4 : 0, Math.min(1, c.v / 3)); if (c.rec > 0) vt = Math.min(vt, 3); const hx = Math.sin(c.h), hz = Math.cos(c.h); let bl = 0; if (c.hold > 0) { c.hold -= dt; vt = 0; } const d = this.stop(c, hx, hz); let wait = 0; if (d < 50) { vt = Math.min(vt, d < .4 ? 0 : Math.sqrt(5.5 * d)); wait = d < 3; }
        if (c.st < 6) for (const q of pl.concat(act)) { if (q === c || q.on === false) continue; const dx = q.x - c.x, dz = q.z - c.z, a = dx * hx + dz * hz; if (a < 0 || a > 12 + c.v * 1.7 || Math.abs((q.y || 0) - c.y) > 3) continue; const al = q.S ? Math.abs(Math.sin(q.h - c.h)) : 0, hl = q.S ? q.S.L / 2 * (1 - al) + q.S.W / 2 * al : .3, hw = q.S ? q.S.W / 2 * (1 - al) + q.S.L / 2 * al : .4, g = a - c.S.L / 2 - hl; if (Math.abs(dz * hx - dx * hz) < c.S.W / 2 + hw + .3) { vt = Math.min(vt, g < 1.6 ? 0 : (g - 1.6) * .9); bl = 1; if (q.on && q.v < .4) wait = 1; } }
        c.st = c.v < .3 && bl && !(wait && c.st < 1) ? c.st + dt : c.st > 6 && c.st < 8 ? c.st + dt : 0; const v0 = c.v; c.v = Math.max(0, c.v + Math.max(-9 * dt, Math.min(3.2 * dt, vt - c.v))); c.skip -= c.v * dt; c.x += hx * c.v * dt; c.z += hz * c.v * dt; c.vx = hx * c.v; c.vz = hz * c.v; c.pi = (c.pi || 0) + ((c.v - v0) / Math.max(dt, .001) * .0022 - (c.pi || 0)) * Math.min(1, dt * 6);
      }
      const t = Math.max(0, Math.min(1, s / l)), y = A.y + (B.y - A.y) * t + .05; c.y += (y - c.y) * Math.min(1, dt * 8); this.put(c, l);
    }
    // 车与车
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) { const a = act[i], b = act[j]; if (!a.on || !b.on || Math.abs(a.x - b.x) > 9 || Math.abs(a.z - b.z) > 9) continue; const v = hitPair(a, b); if (v) for (const c of [a, b]) this.shock(c, v, 2); }
    for (const [p, q] of this.kinds) p.instanceMatrix.needsUpdate = q.instanceMatrix.needsUpdate = true;
  }
  put(c, l) { this.M.compose(this.V.set(c.x, c.y, c.z), this.Q.setFromEuler(this.E.set(c.dyn ? 0 : -Math.atan2(c.B.y - c.A.y, l) - (c.pi || 0), c.h, 0)), this.O); c.p.setMatrixAt(c.i, this.M); c.q.setMatrixAt(c.i, this.M); }
  shock(c, v, th) { if (v > th || c.dyn) { if (!c.dyn) c.hold = 2.2 + R(); c.dyn = 1; } else { c.v = Math.max(0, c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h)); c.om = 0; } }
  bump(v) { let hit = 0; for (const c of this.a) { if (!c.on) continue; const h = hitPair(v, c); if (h) { this.shock(c, h, 1.2); hit = Math.max(hit, h); } } return hit; } // 玩家的车与车流
  block(p, r) { let h = 0; for (const c of this.a) if (c.on && pushOut(p, r, c)) h = Math.max(h, Math.hypot(c.vx, c.vz) || .01); return h; } // 步行玩家与车流
}
const MIX = [1, 1, 1, 6, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7];
export class Peds {
  constructor(people, w, n = 34) { this.w = w; this.H = people; this.a = Array.from({ length: n }, () => ({ on: false, sc: .95 + R() * .1 })); }
  update(dt, f, cars, T, first) {
    let b = first ? 99 : 2; for (const c of this.a) {
      if (!c.on) { if (b-- <= 0 || !this.H.ready) continue; const e = T.edge(f, first ? 8 : 45, 120, r => r.c >= 3 || r.c === 1); if (!e || e.a.y > .3 || e.l < 4) continue; const h = this.H.take(MIX[R() * MIX.length | 0]); if (!h) continue; Object.assign(c, { P: h, e, d: R() < .5 ? 1 : -1, sd: e.r.one ? 1 : R() < .5 ? 1 : -1, s: R() * e.l, v: R() < .14 ? 0 : 1.05 + R() * .5, o: e.r.c === 1 ? 1 + R() * 3 : e.r.w / 2 + (e.r.c >= 4 ? 2.3 + R() * .8 : 2.6 + R() * .3), jx: 0, jz: 0, x: undefined, h: undefined, on: true }); c.hh = c.v ? null : R() * 6.28; }
      const { a, b: B, l } = c.e, ux = (B.x - a.x) / l, uz = (B.z - a.z) / l; c.s += c.v * c.d * dt; if (c.s < 0 || c.s > l) { const n = c.s < 0 ? a : B, o = (this.w.adj[n.id] || []).filter(q => q.r === c.e.r && q.to !== (c.s < 0 ? B : a).id)[0]; if (o) { const m = this.w.nodes[o.to]; c.e = { r: c.e.r, a: c.d > 0 ? n : m, b: c.d > 0 ? m : n, l: o.l }; c.s = c.d > 0 ? 0 : o.l; } else { c.d *= -1; c.s = Math.max(0, Math.min(l, c.s)); } }
      let x = a.x + ux * c.s - uz * c.sd * c.o, z = a.z + uz * c.s + ux * c.sd * c.o, run = 0; for (const v of cars) { const dx = x + c.jx - v.x, dz = z + c.jz - v.z, d = Math.hypot(dx, dz), q = Math.hypot(v.vx || 0, v.vz || 0); if (d < 2.4 + q * .45 && q > 1) { const nx = -(v.vz || 0) / q, nz = (v.vx || 0) / q, sg = Math.sign(dx * nx + dz * nz) || 1, side = Math.abs(dx * nx + dz * nz); if (side > 2.4) continue; c.jx += nx * sg * dt * 6; c.jz += nz * sg * dt * 6; run = 1; } }
      const k = Math.exp(-dt * (run ? 0 : .6)); c.jx *= k; c.jz *= k; const p = { x: x + c.jx, z: z + c.jz, y: 0 }; this.w.collide(p, .28, .2); if (run) for (const v of cars) v.S && pushOut(p, .3, v); if (!f.S) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || .01; if (d < .62) { p.x += dx / d * (.62 - d); p.z += dz / d * (.62 - d); } } c.jx = p.x - x; c.jz = p.z - z; if (Math.hypot(p.x - f.x, p.z - f.z) > 140) { c.on = false; this.H.give(c.P); continue; }
      const mx = p.x - (c.x ?? p.x), mz = p.z - (c.z ?? p.z), h = run ? Math.atan2(mx, mz) : c.hh ?? Math.atan2(ux * c.d, uz * c.d); c.h = c.h === undefined ? h : c.h + ang(h - c.h) * Math.min(1, dt * 7); this.H.set(c.P, p.x, c.e.r.c === 1 ? .05 : .16, p.z, c.h, run ? 3.6 : c.v, dt, 0, c.sc); c.x = p.x; c.z = p.z;
    }
  }
}
export { AVATARS };
