// 车辆碰撞：矩形对矩形（分离轴），带质量、转动和摩擦的冲量求解。刚体字段：x z h vx vz om m S{L,W}
const half = b => [b.S.L / 2, b.S.W / 2];
const corners = (x, z, fx, fz, l, w) => [[l, w], [l, -w], [-l, w], [-l, -w]].map(([a, b]) => [x + fx * a - fz * b, z + fz * a + fx * b]);
// 返回把 a 推离 b 的法线 n、深度 k、接触点 p
export function sat(ax, az, ah, al, aw, bx, bz, bfx, bfz, bl, bw) {
  const afx = Math.sin(ah), afz = Math.cos(ah), dx = ax - bx, dz = az - bz, c = Math.abs(afx * bfx + afz * bfz), s = Math.abs(afx * bfz - afz * bfx); let k = 1e9, nx = 0, nz = 0;
  for (const [x, z, r] of [[afx, afz, al + bl * c + bw * s], [-afz, afx, aw + bl * s + bw * c], [bfx, bfz, bl + al * c + aw * s], [-bfz, bfx, bw + al * s + aw * c]]) { const d = dx * x + dz * z, o = r - Math.abs(d); if (o <= 0) return null; if (o < k) { k = o; const q = d < 0 ? -1 : 1; nx = x * q; nz = z * q; } }
  let px = 0, pz = 0, n = 0; const inside = (p, x, z, fx, fz, l, w) => { const u = p[0] - x, v = p[1] - z; if (Math.abs(u * fx + v * fz) <= l + .02 && Math.abs(v * fx - u * fz) <= w + .02) { px += p[0]; pz += p[1]; n++; } }; for (const p of corners(ax, az, afx, afz, al, aw)) inside(p, bx, bz, bfx, bfz, bl, bw); for (const p of corners(bx, bz, bfx, bfz, bl, bw)) inside(p, ax, az, afx, afz, al, aw); if (!n) { px = (ax + bx) / 2; pz = (az + bz) / 2; n = 1; }
  return { nx, nz, k, px: px / n, pz: pz / n };
}
const inertia = b => b.m * (b.S.L ** 2 + b.S.W ** 2) / 12 * 1.25;
// 冲量求解；b 为空表示固定物体。返回撞击速度
export function impulse(a, b, h, e, mu) {
  const ra = [h.px - a.x, h.pz - a.z], rb = b ? [h.px - b.x, h.pz - b.z] : null, vel = () => { let x = a.vx + a.om * ra[1], z = a.vz - a.om * ra[0]; if (b) { x -= b.vx + b.om * rb[1]; z -= b.vz - b.om * rb[0]; } return [x, z]; }, mass = (x, z) => { let k = 1 / a.m + (ra[1] * x - ra[0] * z) ** 2 / inertia(a); if (b) k += 1 / b.m + (rb[1] * x - rb[0] * z) ** 2 / inertia(b); return k; }, push = (x, z, j) => { a.vx += x * j / a.m; a.vz += z * j / a.m; a.om += (ra[1] * x - ra[0] * z) * j / inertia(a); if (b) { b.vx -= x * j / b.m; b.vz -= z * j / b.m; b.om -= (rb[1] * x - rb[0] * z) * j / inertia(b); } };
  let v = vel(); const vn = v[0] * h.nx + v[1] * h.nz; if (vn >= 0) return 0; a.lh = h; if (-vn > (a.hv || 0)) { a.hv = -vn; a.hp = h; } const j = -(1 + e) * vn / mass(h.nx, h.nz); push(h.nx, h.nz, j); v = vel(); const tx = -h.nz, tz = h.nx, vt = v[0] * tx + v[1] * tz; push(tx, tz, Math.max(-mu * j, Math.min(mu * j, -vt / mass(tx, tz)))); a.om = Math.max(-3, Math.min(3, a.om)); if (b) b.om = Math.max(-3, Math.min(3, b.om)); return -vn;
}
export function hitStatic(w, a, y = 0) { // 与楼房、花坛、停放车辆、灯杆等固定物体
  const [l, wd] = half(a), fx = Math.sin(a.h), fz = Math.cos(a.h), seen = new Set(); let hit = 0; for (const s of l > 1.5 ? [0, 1, -1] : [0]) for (const o of w.col.at(a.x + fx * l * s, a.z + fz * l * s)) { if (seen.has(o)) continue; seen.add(o); if (y > o.top - .4 || o.walk || (o.bot ?? -1) > y + a.S.H) continue; const dx = o.x - a.x, dz = o.z - a.z, R = Math.hypot(o.hw, o.hd) + l + 1; if (dx * dx + dz * dz > R * R) continue; const h = sat(a.x, a.z, a.h, l, wd, o.x, o.z, o.s, o.c, o.hd, o.hw); if (!h) continue;
    const vn = o.soft || o.mv ? -((a.vx + a.om * (h.pz - a.z)) * h.nx + (a.vz - a.om * (h.px - a.x)) * h.nz) : 0; if (o.soft && (a.bed > 0 || vn > 2.4)) { a.bed = 1.2; o.soft.crush?.(a); continue; } if (o.mv && w.smash && vn > o.mv.th) { hit = Math.max(hit, w.smash.knock(o, a, h, vn)); continue; } a.x += h.nx * h.k; a.z += h.nz * h.k; hit = Math.max(hit, impulse(a, null, h, .12, .25)); } return hit;
}
export function hitPair(a, b) { // 两辆车
  const [al, aw] = half(a), [bl, bw] = half(b), dx = a.x - b.x, dz = a.z - b.z, R = al + bl + 1; if (dx * dx + dz * dz > R * R || Math.abs((a.y || 0) - (b.y || 0)) > 2) return 0; const h = sat(a.x, a.z, a.h, al, aw, b.x, b.z, Math.sin(b.h), Math.cos(b.h), bl, bw); if (!h) return 0; const q = b.m / (a.m + b.m); a.x += h.nx * h.k * q; a.z += h.nz * h.k * q; b.x -= h.nx * h.k * (1 - q); b.z -= h.nz * h.k * (1 - q); return impulse(a, b, h, .15, .3) + 1e-4;
}
export function pushOut(p, r, b) { // 行走的人与车
  const [l, w] = half(b), fx = Math.sin(b.h), fz = Math.cos(b.h), dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (l + r + 1) ** 2 || Math.abs((p.y || 0) - (b.y || 0)) > 1.4) return false; const u = dx * fx + dz * fz, v = dz * fx - dx * fz, cu = Math.max(-l, Math.min(l, u)), cv = Math.max(-w, Math.min(w, v)); let eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev); if (d >= r) return false; if (d < 1e-5) { if (w - Math.abs(v) < l - Math.abs(u)) { eu = 0; ev = Math.sign(v) || 1; d = Math.abs(v) - w; } else { ev = 0; eu = Math.sign(u) || 1; d = Math.abs(u) - l; } } else { eu /= d; ev /= d; } const k = r - d; p.x += (eu * fx - ev * fz) * k; p.z += (eu * fz + ev * fx) * k; return true;
}
