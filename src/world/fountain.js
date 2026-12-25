// 喷泉：每滴水按抛物线独立飞行（全在着色器里算），落水处有水花、涟漪和泡沫
import * as THREE from 'three';
import { uT } from './flora.js';
const V3 = THREE.Vector3, R = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
const FOG = { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 9 }, fogDensity: { value: 0 } };
const HEAD = 'attribute vec4 aP, aV, aR; uniform float uTm; varying vec3 vQ; varying float vH;\n#include <common>\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n';
// jets：{ x, y, z 喷口；dx, dz 落点相对喷口；h 喷高；drop 落点比喷口低多少；n 水滴数；s 水滴粗细；sp 散开程度；ph 相位 }
// show：GLSL 表达式，返回 0..1 的水柱高度比例（t 为该水滴喷出的时刻，ph 为相位），缺省时只有轻微起伏
export function jets(w, list, { show = '.93+.07*sin(t*1.7+ph)', far = 420, lamp = 1 } = {}) {
  const N = list.reduce((a, j) => a + j.n, 0), P = new Float32Array(N * 4), V = new Float32Array(N * 4), Q = new Float32Array(N * 4), g = new THREE.InstancedBufferGeometry(); let i = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const j of list) { x0 = Math.min(x0, j.x); x1 = Math.max(x1, j.x); z0 = Math.min(z0, j.z); z1 = Math.max(z1, j.z); for (let k = 0; k < j.n; k++, i++) { P.set([j.x, j.y, j.z, j.ph || 0], i * 4); V.set([j.dx || 0, j.dz || 0, j.h, (k + R() * .8) / j.n], i * 4); Q.set([(j.s || .03) * (.6 + R() * .8), j.drop || 0, R(), j.sp ?? .035], i * 4); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(V, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(Q, 4)); g.instanceCount = N;
  const U = { ...THREE.UniformsUtils.clone(FOG), uC: { value: new V3() }, uL: { value: 0 } }; U.uTm = uT;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, fog: true, transparent: true, depthWrite: false, side: 2, vertexShader: HEAD + `
    float amp(float t,float ph){ return clamp(${show},0.,1.); }
    vec3 h3(float n){ return fract(sin(vec3(n,n+37.1,n+71.7)*vec3(12.9898,78.233,39.425))*43758.5453)-.5; }
    void main(){
      float H=aV.z, D=aR.y, P0=sqrt(2.*H/9.8)+sqrt(2.*(H+D)/9.8), c=uTm/P0+aV.w, tau=fract(c)*P0, h=H*amp(uTm-tau,aP.w), v=sqrt(19.6*h), T=v/9.8+sqrt(2.*(h+D)/9.8);
      vec3 j=h3(mod(floor(c),511.)*1.37+aR.z*311.+aV.w*97.)*aR.w*(v+1.), a=vec3(aV.x/T,v,aV.y/T)+j*vec3(1.,.6,1.), p=aP.xyz+a*tau; p.y-=4.9*tau*tau; a.y-=9.8*tau;
      vec4 mvPosition=viewMatrix*vec4(p,1.); vec3 d=(viewMatrix*vec4(a,0.)).xyz, u=normalize(d+vec3(0.,1e-4,0.)), s=normalize(cross(u,mvPosition.xyz)); float wd=max(aR.x*(1.+tau*1.1),-mvPosition.z*.0011), ln=wd+length(d)*.02, ok=step(tau,T)*step(.03,h);
      mvPosition.xyz+=(s*position.x*wd+u*position.y*ln)*ok; vQ=vec3(position.xy,(.5+.5*aR.z)*min(1.,aR.x*(1.+tau*1.1)/wd*1.3)*(1.-.35*tau/T)*ok); vH=p.y-aP.y+aP.w*.6; gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`, fragmentShader: `uniform vec3 uC; uniform float uL; varying vec3 vQ; varying float vH;
    #include <common>
    #include <fog_pars_fragment>
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      float e=1.-vQ.x*vQ.x, a=e*(1.-pow(abs(vQ.y),4.))*vQ.z; if(a<.01) discard; vec3 l=mix(vec3(1.,.62,.24),vec3(.25,.75,1.),.5+.5*sin(vH*.9+1.)); gl_FragColor=vec4(uC*(.72+.5*e*e)+l*uL,a*.82);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 3; w.scene.add(m); w.tiles.push([m, x0 - 4, x1 + 4, z0 - 4, z1 + 4, far]); w.tick.push((d, t, n) => { const k = 1 - n * .9; U.uC.value.set(.86 * k, .93 * k, k); U.uL.value = n * .85 * lamp; }); return m;
}
// 落点水花：在给定点周围溅起的小水滴
export const splash = (x, y, z, { r = .16, h = .22, n = 12, ph = 0, k = 3 } = {}) => Array.from({ length: k }, (_, i) => { const a = i / k * 6.283 + ph * 3; return { x: x + Math.cos(a) * r * .3, y, z: z + Math.sin(a) * r * .3, dx: Math.cos(a) * r, dz: Math.sin(a) * r, h, n: Math.round(n / k), s: .016, sp: .22, ph }; });
// 池水：src 为落点（世界坐标），以它们为中心扩散涟漪，近处带泡沫
export function pool(w, geo, x, y, z, src, { c = 0x4f8f92, far = 420, foam = 1 } = {}) {
  const S = src.slice(0, 40).map(p => new THREE.Vector2(p[0], p[1])), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .06, metalness: .1, envMapIntensity: 1.5, emissive: 0x2a9fc0, emissiveIntensity: 0 }));
  m.material.customProgramCacheKey = () => `pool${S.length},${foam}`; m.material.onBeforeCompile = s => { s.uniforms.uTm = uT; s.uniforms.uS = { value: S }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW; uniform float uTm; uniform vec2 uS[${S.length}]; vec3 gR; float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 g=vec2(0.); float fo=0.; for(int i=0;i<${S.length};i++){ vec2 d=vW-uS[i]; float r=length(d)+.02, e=exp(-r*1.5), q=r*15.-uTm*9.+float(i)*1.7; g+=d/r*cos(q)*e; fo+=exp(-r*r*7.); } float nz=n2(vW*9.+vec2(uTm*.7,-uTm*.5))*.6+n2(vW*21.-uTm*.9)*.4; g+=(vec2(n2(vW*3.+uTm*.6),n2(vW*3.+9.-uTm*.5))-.5)*.8; gR=vec3(g,clamp(fo*1.3*smoothstep(.25,.75,nz+fo*.25),0.,1.)*${foam.toFixed(2)}); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.97,1.),gR.z*.85); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,gR.z);').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gR.x*.24,1.,gR.y*.24,0.)).xyz);'); };
  m.position.set(x, y, z); m.receiveShadow = true; w.scene.add(m); w.tiles.push([m, x - 8, x + 8, z - 8, z + 8, far]); w.tick.push((d, t, n) => m.material.emissiveIntensity = n * .35); return m;
}
// 溢流水幕：从碗沿 (r0,y0) 垂到 (r1,y1) 的一圈水膜
let FM = null; export function film(w, x, z, r0, y0, r1, y1, far = 260) {
  if (!FM) { const U = { ...THREE.UniformsUtils.clone(FOG), uC: { value: new V3() } }; U.uTm = uT; FM = new THREE.ShaderMaterial({ uniforms: U, fog: true, transparent: true, depthWrite: false, side: 2, vertexShader: 'varying vec2 vU; varying vec3 vN2, vE;\n#include <common>\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vU=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); vN2=normalMatrix*normal; vE=mvPosition.xyz; gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>\n#include <fog_vertex>\n}', fragmentShader: `varying vec2 vU; varying vec3 vN2, vE; uniform float uTm; uniform vec3 uC;
    #include <common>
    #include <fog_pars_fragment>
    #include <logdepthbuf_pars_fragment>
    float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); i.x=mod(i.x,512.); return mix(mix(h1(i.x+i.y*57.),h1(i.x+1.+i.y*57.),f.x),mix(h1(i.x+i.y*57.+57.),h1(i.x+58.+i.y*57.),f.x),f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      float y=1.-vU.y, s=n2(vec2(vU.x*150.,sqrt(y+.02)*7.-uTm*3.2)), q=n2(vec2(vU.x*46.,sqrt(y+.02)*3.-uTm*2.)), a=smoothstep(.25+y*.32,.95,s*.55+q*.6); float f=1.-abs(dot(normalize(vN2),normalize(vE))); gl_FragColor=vec4(uC,(a*.6+.05)*(.55+.6*f)*(1.-.25*y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` }); w.tick.push((d, t, n) => { const k = 1 - n * .8; FM.uniforms.uC.value.set(.85 * k, .93 * k, k); }); }
  const p = [], u = [], ix = [], A = 64, B = 6; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.2832, t = j / B, r = r0 + (r1 - r0) * Math.sqrt(t); p.push(Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r); u.push(i / A, 1 - t); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; ix.push(k, k + 1, k + A + 1, k + A + 1, k + 1, k + A + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, FM); m.position.set(x, 0, z); m.renderOrder = 2; w.scene.add(m); w.tiles.push([m, x - r1, x + r1, z - r1, z + r1, far]); return m;
}
// 欧式叠水喷泉：石盆、两层水碗、中央高喷、一圈内喷弧线。k 为已放好原点的 Kit
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
export function tiered(w, k, { y = 0, r = 6, h = 2.6, n = 16, c = 0xe9e3d6 } = {}) {
  const [X, Z] = [k.o.x, k.o.z], Y = k.o.y + y, q = r / 6, G = (p, m = 48, col = c) => k.geo('stone', lathe(p.map(([a, b]) => [a * q, y + b * q]), m), col);
  G([[6, 0], [6.35, 0], [6.35, .18], [6.1, .26], [6.05, .62], [6.3, .74], [6.42, .86], [6.38, .98], [5.66, .98], [5.6, .9], [5.6, 0]], 64); k.geo('stone', new THREE.CircleGeometry(5.7 * q, 48).rotateX(-Math.PI / 2).translate(0, y + .12 * q, 0), 0x5f8f8c);
  G([[0, .1], [1.25, .1], [1.25, .85], [1.05, .98], [.62, 1.1], [.42, 1.45], [.5, 1.85], [.85, 2.02], [1.7, 2.16], [2.18, 2.42], [2.26, 2.52], [2.16, 2.54], [1.6, 2.34], [.5, 2.24], [.34, 2.3], [.26, 2.75], [.36, 3.1], [.62, 3.24], [1.02, 3.42], [1.1, 3.52], [1.02, 3.54], [.6, 3.42], [.2, 3.4], [.24, 3.62], [.14, 3.9], [.05, 3.98], [0, 3.98]]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.geo('stone', new THREE.SphereGeometry(.2 * q, 8, 6).scale(1, 1.6, 1).translate(Math.cos(a) * 1.55 * q, y + 2.06 * q, Math.sin(a) * 1.55 * q), c); }
  const L = [], hit = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r0 = 5.15 * q, r1 = 3.1 * q, C = Math.cos(a), S = Math.sin(a); L.push({ x: X + C * r0, y: Y + .82 * q, z: Z + S * r0, dx: C * (r1 - r0), dz: S * (r1 - r0), h, n: 74, s: .026, sp: .02, ph: i * .8 }); hit.push([X + C * r1, Z + S * r1]); L.push(...splash(X + C * r1, Y + .8 * q, Z + S * r1, { ph: i * .8 })); k.cyl('metal', C * r0, y + .5 * q, S * r0, .05, .035, .36 * q, 6, { c: 0x8a7a50 }); }
  L.push({ x: X, y: Y + 3.96 * q, z: Z, h: h * 1.25, n: 240, s: .034, sp: .05, ph: 0 }); L.push({ x: X, y: Y + 3.96 * q, z: Z, h: h * .8, n: 120, s: .028, sp: .11, ph: 1 });
  for (const [R0, y0, y1, m] of [[2.27, 2.52, .8, 34], [1.11, 3.52, 2.44, 18]]) for (let i = 0; i < m; i++) { const a = i / m * 6.2832 + .1, C = Math.cos(a), S = Math.sin(a); L.push({ x: X + C * R0 * q, y: Y + y0 * q, z: Z + S * R0 * q, dx: C * .16, dz: S * .16, h: .02, drop: (y0 - y1) * q, n: 16, s: .02, sp: .1, ph: i }); if (R0 > 2 && i % 2) hit.push([X + C * (R0 * q + .16), Z + S * (R0 * q + .16)]); }
  jets(w, L); pool(w, new THREE.RingGeometry(1.1 * q, 5.62 * q, 48, 1).rotateX(-Math.PI / 2), X, Y + .8 * q, Z, hit); pool(w, new THREE.CircleGeometry(2.1 * q, 32).rotateX(-Math.PI / 2), X, Y + 2.46 * q, Z, [[X, Z], [X + .6, Z], [X - .4, Z + .5]]); film(w, X, Z, 2.26 * q, Y + 2.52 * q, 2.42 * q, Y + .8 * q); film(w, X, Z, 1.1 * q, Y + 3.52 * q, 1.2 * q, Y + 2.46 * q);
}
