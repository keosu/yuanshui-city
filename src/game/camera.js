// 镜头：追尾、远景、车头三种视角。只有楼房会挡镜头，树冠由着色器在近处淡出
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export const VIEWS = ['追尾视角', '远景视角', '车头视角'];
export class CamRig {
  constructor(game) { this.g = game; this.view = +(localStorage.view || 0) % 3; this.zoom = 1; this.d = null; this.y = null; this.free = null; this.sh = 0; }
  next() { this.view = (this.view + 1) % VIEWS.length; localStorage.view = this.view; this.d = null; return VIEWS[this.view]; }
  update(dt) {
    const g = this.g, c = g.camera, q = g.pos, w = g.world; if (this.free) { c.position.copy(this.free[0]); c.lookAt(this.free[1]); g.focus.copy(this.free[1]); return; } if (g.photo.on) return g.photo.cam(dt); if (g.tour.cam(dt)) return;
    const dr = g.driving, S = dr ? g.car.S : null, sp = dr ? Math.abs(g.car.sp) : 0; if (this.y === null || Math.abs(this.y - q.y) > 4) this.y = q.y; this.y += (q.y - this.y) * Math.min(1, dt * 10); const bo = dr ? g.car.bo || 0 : 0; let fov = 60 + (dr ? Math.min(12, sp * .34) + bo * 9 : 0);
    if (dr && this.view === 2) { const v = g.car, a = v.h + ang(g.yaw - v.h) * (g.idle < 1.6 ? 1 : .0), fx = Math.sin(v.h), fz = Math.cos(v.h), sc = !!S.two, f = S.eye ? S.eye[1] : sc ? .1 : S.L > 5 ? S.L / 2 - .1 : .62, h = S.eye ? S.eye[0] : sc ? 1.62 : S.L > 5 ? S.H * .72 : S.H - .13; c.position.set(v.x + fx * f, v.y + h, v.z + fz * f); c.lookAt(v.x + fx * f + Math.sin(a) * 10, v.y + h - .5 - Math.sin(v.pitch) * -6 - (g.idle < 1.6 ? g.pit * 6 : 0), v.z + fz * f + Math.cos(a) * 10); fov = 68 + bo * 8; }
    else {
      const far = dr && this.view === 1, D = (dr ? (S.L > 5 ? S.L * .8 + 4.6 : S.L < 2 ? 4.3 : 6.3) * (far ? 1.75 : 1) + sp * .03 : 3.5) * this.zoom, piv = dr ? S.H * .62 + .35 : q.swim ? .55 : 1.5, el = g.pit + (dr ? far ? .34 : .235 : .07), fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), ce = Math.cos(el), se = Math.sin(el), oy = this.y + piv; let d = D; for (let s = 1; s <= D; s += .4) if (w.wall(q.x - fx * ce * s, q.z - fz * ce * s, .3, oy + se * s)) { d = Math.max(dr ? 2.6 : .9, s - .5); break; }
      this.d = this.d === null || d < this.d ? d : this.d + (d - this.d) * Math.min(1, dt * 3); const k = this.d, lift = (D - k) * .28, x = q.x - fx * ce * k, z = q.z - fz * ce * k, tb = w.tubeAt(x, z, q.y, 3), hy = tb ? tb.h : w.heightAt(x, z, q.y), y = tb && tb.e.r.t === 1 ? Math.min(tb.h + 4.7, Math.max(tb.h + .5, oy + se * k)) : Math.max(oy + se * k + lift, hy + .5, q.swim ? q.y + .45 : q.y < -.3 ? (w.wet(x, z) && !tb ? (w.wet(x, z) === 1 ? -6.1 : -.9) : -9) : .5); c.position.set(x, y, z); const A = dr ? 3.2 : 1.2; c.lookAt(q.x + fx * A, oy + (dr ? .1 : .12) - Math.sin(Math.max(-.6, g.pit)) * A * .6, q.z + fz * A);
    }
    if (this.sh > .004) { const t = performance.now() * .001, s = this.sh * this.sh; c.position.x += (Math.sin(t * 61) + Math.sin(t * 97)) * .09 * s; c.position.y += (Math.sin(t * 73) + Math.sin(t * 109)) * .08 * s; c.position.z += (Math.sin(t * 67) + Math.sin(t * 89)) * .09 * s; c.rotateZ((Math.sin(t * 53) + Math.sin(t * 83)) * .014 * s); this.sh *= Math.exp(-dt * 3.6); }
    if (Math.abs(fov - c.fov) > .1) { c.fov += (fov - c.fov) * Math.min(1, dt * 3); c.updateProjectionMatrix(); }
  }
}
