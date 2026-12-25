// 游泳：沿岸坡下水，水深过胸就游起来；体力、水流、水花、身后的浮球
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RIVER_Y, LAKE_Y } from '../world/world.js';
const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.random, rr = (a, b) => a + (b - a) * R(), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const FLOW = [.33, .1]; // 沅江水流（米/秒），由西向东
export class Swim {
  constructor(g) {
    this.g = g; this.on = false; this.air = 1; this.bar = document.querySelector('#air'); const col = (q, c) => { const k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
    this.tag = new THREE.Mesh(mergeGeometries([col(new THREE.CapsuleGeometry(.15, .3, 6, 14).rotateX(Math.PI / 2).scale(1.15, .9, 1), '#ff6a13'), col(new THREE.TorusGeometry(.168, .018, 5, 18), '#f7f2e6'), col(new THREE.CylinderGeometry(.02, .02, .1, 6).rotateX(Math.PI / 2).translate(0, 0, .33), '#20262a')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 })); this.tag.castShadow = true; this.tag.scale.setScalar(.66); this.tag.visible = false; g.scene.add(this.tag);
    this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#e9e2cf' })); this.line.frustumCulled = false; this.line.visible = false; g.scene.add(this.line);
  }
  // 该位置的水面高度；岸上返回 null
  level(x, z) { const W = this.g.world.wet(x, z); return W ? W === 1 ? RIVER_Y : LAKE_Y : null; }
  splash(x, y, z, k) { const f = this.g.fx; for (let i = 0; i < 6 + k * 26; i++) { const a = R() * 6.28, s = rr(.3, 1.2 + k * 2.6); f.puff(x + Math.cos(a) * .25, y + .05, z + Math.sin(a) * .25, Math.cos(a) * s, rr(.6, 1.4 + k * 2.2), Math.sin(a) * s, rr(.05, .09 + k * .1), rr(.25, .6), .95, .3 + k * .2); } this.g.snd.splash(k); }
  // 站在水边或落水时判断要不要游
  enter(p, vy = 0) {
    const y = this.level(p.x, p.z), w = this.g.world; if (y === null || p.y > y - (vy < -4 ? .1 : 1.3) || w.heightAt(p.x, p.z, y) > y - 1.32 || w.tubeAt(p.x, p.z, p.y, 2.5)) return false;
    this.on = true; this.y = y; this.dip = cl(-vy * .12, 0, 1.7); this.st = 0; p.swim = 1; p.vy = 0; p.v = Math.min(p.v, 1.2); this.splash(p.x, y, p.z, cl(-vy * .06 + .1)); this.tx = p.x - Math.sin(p.h) * 1.6; this.tz = p.z - Math.cos(p.h) * 1.6; this.tag.visible = this.line.visible = y === RIVER_Y; if (!this.said) { this.said = 1; this.g.toast(y === RIVER_Y ? '下水了，按住 Shift 加速，会消耗体力\n现实中请勿到野外水域游泳' : '下水了，按住 Shift 加速\n现实中湖面和公园水域禁止游泳'); } this.bar?.classList.add('on'); return true;
  }
  exit() { if (!this.on) return; this.on = false; this.g.p.swim = 0; this.tag.visible = this.line.visible = false; this.bar?.classList.remove('on'); }
  update(dt, fw, rt, fast) {
    const g = this.g, p = g.p, w = g.world, y = this.y, mv = fw || rt, f = mv && fast && !this.tired; this.air = cl(this.air + dt * (f ? -.075 : mv ? .035 : .1)); if (this.air <= 0 && !this.tired) { this.tired = 1; g.toast('没力气了，放慢歇一歇'); } else if (this.air > .3) this.tired = 0;
    p.v += ((mv ? f ? 3.1 : this.tired ? 1.2 : 2 : 0) - p.v) * Math.min(1, dt * 2.2); if (mv) p.h += ang(g.yaw - Math.atan2(rt, fw) - p.h) * Math.min(1, dt * 2.8); const c = y === RIVER_Y ? 1 : 0; p.x += (Math.sin(p.h) * p.v + FLOW[0] * c) * dt; p.z += (Math.cos(p.h) * p.v + FLOW[1] * c) * dt; w.collide(p, .35, y); this.dip *= Math.exp(-dt * 2.6); p.y = y; p.vy = 0;
    // 靠岸：水浅到踩得着底就先立起身子，深度到胸口时换成走路，脚正好落在坡面或台阶上
    const bed = w.heightAt(p.x, p.z, y - .6), ah = w.heightAt(p.x + Math.sin(p.h) * .9, p.z + Math.cos(p.h) * .9, y - .4); if (bed > y - 1.24) { this.exit(); p.y = bed; p.g = 1; if (g.me) g.me.w = 0; this.splash(p.x, y, p.z, .1); return; }
    const near = Math.max(bed, ah) > y - 1.45; if (near) p.v += (Math.min(p.v, .9) - p.v) * Math.min(1, dt * 5);
    if (g.me) g.people.swim(g.me, p.x, Math.max(y - this.dip + Math.sin((this.t = (this.t || 0) + dt) * 1.7) * .03, near ? bed + 1.27 : -99), p.z, p.h, near ? 0 : p.v, dt); this.st += dt * (.35 + p.v * .55); if (p.v > .8 && this.st > .85) { this.st = 0; const s = this.sd = -(this.sd || 1), a = p.x + Math.sin(p.h) * .75 + Math.cos(p.h) * .28 * s, b = p.z + Math.cos(p.h) * .75 - Math.sin(p.h) * .28 * s; for (let i = 0; i < (f ? 6 : 3); i++) g.fx.puff(a + rr(-.12, .12), y + .03, b + rr(-.12, .12), Math.sin(p.h) * .4 + rr(-.3, .3), rr(.2, .8), Math.cos(p.h) * .4 + rr(-.3, .3), rr(.08, .16), rr(.35, .7), .95, .24); if (f) for (let i = 0; i < 4; i++) g.fx.puff(p.x - Math.sin(p.h) * .9 + rr(-.15, .15), y + .04, p.z - Math.cos(p.h) * .9 + rr(-.15, .15), rr(-.2, .2), rr(.4, 1.1), rr(-.2, .2), rr(.1, .18), rr(.3, .6), .95, .28); g.snd.splash(f ? .16 : .08); }
    if (this.tag.visible) { const dx = p.x - this.tx, dz = p.z - this.tz, d = Math.hypot(dx, dz) || 1; if (d > 1.35) { this.tx += dx * (d - 1.35) / d; this.tz += dz * (d - 1.35) / d; } this.tag.position.set(this.tx, y + .05 + Math.sin(this.t * 2.1) * .03, this.tz); this.tag.rotation.set(Math.sin(this.t * 1.3) * .08, Math.atan2(dx, dz), Math.sin(this.t * 1.9) * .12); const P = this.line.geometry.attributes.position; P.setXYZ(0, p.x - Math.sin(p.h) * .2, y + .02, p.z - Math.cos(p.h) * .2); P.setXYZ(1, this.tx, y + .06, this.tz); P.needsUpdate = true; }
    if (this.bar) { const k = Math.round(this.air * 100); if (k !== this.k0) { this.k0 = k; this.bar.firstElementChild.firstElementChild.style.width = k + '%'; this.bar.classList.toggle('low', !!this.tired); } }
  }
}
