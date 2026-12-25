// 别的车也会受损：每辆车最多记 4 处凹痕，写在实例属性里，由顶点着色器把附近的面推进去、弄皱、弄花。车流和路边停车共用
import * as THREE from 'three';
let id = 0; const N4 = [0, 1, 2, 3];
export const dentable = m => {
  const f = m.onBeforeCompile, n = ++id; m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 d0,d1,d2,d3; varying float vDt;
float dH(vec3 p){ p=floor(p*90.+.5); return fract(sin(dot(p,vec3(12.99,78.2,37.7)))*43758.5); }
void dent(vec4 D,vec3 p,inout vec3 q,inout vec3 n){ if(D.x<.004) return; float R=.62+D.x*2.4; vec3 e=vec3(p.x-D.y,(p.y-.64)*.75,p.z-D.z); float d=dot(e,e)/(R*R); if(d>=1.) return; float w=(1.-d)*(1.-d),h=dH(p); q.xz+=vec2(sin(D.w),cos(D.w))*D.x*w*(.55+.9*h); q.y-=D.x*w*(h-.4)*.5; n+=(vec3(h,dH(p.zxy),dH(p.yzx))-.5)*w*min(1.,D.x*7.)*.9; vDt=max(vDt,w*min(.62,D.x*3.2)*(h>.45?1.:.35)); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 dQ=position; vDt=0.; dent(d0,position,dQ,objectNormal); dent(d1,position,dQ,objectNormal); dent(d2,position,dQ,objectNormal); dent(d3,position,dQ,objectNormal); objectNormal=normalize(objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=dQ;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDt;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=1.-vDt;');
  }; m.customProgramCacheKey = () => 'dent' + n; return m;
};
export const dentAttr = n => N4.map(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
// 共用原几何体的顶点，只多挂凹痕属性
export const withDents = (g, A) => { const q = new THREE.BufferGeometry(); q.setIndex(g.index); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); A.forEach((a, i) => q.setAttribute('d' + i, a)); return q; };
export const noDent = (A, i) => { for (const a of A) if (a.getX(i)) { a.setX(i, 0); a.needsUpdate = true; } };
// 在车 c 的 (px,pz) 处按方向 n（把车推开的方向）压进去 k 米；离得近的旧凹痕加深，否则占一个新位置
export function addDent(A, i, c, px, pz, nx, nz, k) {
  const C = Math.cos(c.h), s = Math.sin(c.h), dx = px - c.x, dz = pz - c.z, x = dx * C - dz * s, z = dx * s + dz * C, a = Math.atan2(nx * C - nz * s, nx * s + nz * C); let t = null, lo = 9; for (const q of A) { const d = q.getX(i); if (d && Math.hypot(q.getY(i) - x, q.getZ(i) - z) < .55) { t = q; break; } if (d < lo) { lo = d; t = q; } }
  const d = t.getX(i), near = d && Math.hypot(t.getY(i) - x, t.getZ(i) - z) < .55; t.setXYZW(i, near ? Math.min(.42, d + k * .6) : Math.max(d, Math.min(.38, k)), near ? t.getY(i) : x, near ? t.getZ(i) : z, near ? t.getW(i) : a); t.needsUpdate = true;
}
