// 柳叶湖夜景：摩天轮彩灯、湖面倒影、烟花。都是加色叠加的薄片和粒子，白天自动熄灭
import * as THREE from 'three';
import { uT } from './flora.js';
import { LAKE_Y } from './world.js';
const V3 = THREE.Vector3, R = Math.random, R0 = 42;
// 灯光花样：外圈、内圈、八根辐条，颜色沿圆周缓慢流动。a 角度，d 离圆心距离（米）
const LED = `vec3 pal(float x){ return .56+.44*cos(6.2832*(vec3(0.,.36,.62)+x)); }
vec3 led(float a,float d,float t,float w){ vec3 c=pal(a*.1592*2.+t*.035); float s=abs(fract(a*1.27324)-.5)*2., sp=(1.-s)*d*.3927, o=0.; o+=exp(-pow((d-${R0}.)/(1.*w),2.))*(1.05+.35*sin(a*24.-t*3.)); o+=exp(-pow((d-38.6)/(.7*w),2.))*.6; o+=exp(-pow(sp/(.42*w),2.))*step(d,41.)*smoothstep(1.,6.,d)*(.4+.5*pow(.5+.5*sin(d*.34-t*2.2),2.)); o+=exp(-abs(d-${R0}.)*.19/w)*.17+exp(-d*.16)*.5; return mix(c,vec3(1.),clamp(o-1.05,0.,.6))*o; }`;
const FW = 3; // 倒影里最多同时计算的烟花数
const N2 = `float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)-.5; }`;
// 沿河人家的灯火倒影：把岸边一排房子当成一面亮窗的墙，从水面反射过去取色。c 墙脚中点，ry 墙面朝河的方向，L 长度，y 水面高
export function bankLights(w, c, ry, L, y) {
  const u = { uTm: uT, uN: { value: 0 }, uC: { value: c }, uX: { value: new V3(Math.cos(ry), 0, -Math.sin(ry)) }, uZ: { value: new V3(Math.sin(ry), 0, Math.cos(ry)) } }, m = new THREE.Mesh(new THREE.PlaneGeometry(L, 90).rotateX(-Math.PI / 2).translate(0, 0, 55), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec3 vW; varying vec2 vU;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; vU=uv; gl_Position=projectionMatrix*viewMatrix*q;\n#include <logdepthbuf_vertex>\n}', fragmentShader: `varying vec3 vW; varying vec2 vU; uniform float uTm,uN; uniform vec3 uC,uX,uZ; ${N2}\n#include <common>\n#include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec3 e=vW-cameraPosition; float D=length(e); vec3 v=e/D, s=vec3(0.); float fr=.06+.94*pow(1.-abs(v.y),4.), k=1./(1.+D*.012); vec2 g=vec2(n2(vW.xz*.55+uTm*.5)+n2(vW.xz*1.7-uTm*.8)*.6,n2(vW.xz*.6-uTm*.45+7.)+n2(vW.xz*1.9+uTm*.7)*.6)*.09*k, f=normalize(v.xz);
      for(int i=0;i<7;i++){ float o=(float(i)-3.)*.03; vec3 r=reflect(v,normalize(vec3(g.x+f.x*o,1.,g.y+f.y*o))); r.y=abs(r.y); float t=dot(uC-vW,uZ)/dot(r,uZ); if(t>0.){ vec3 q=vW+r*t-uC; float a=dot(q,uX), h=n2(vec2(floor(a/8.5),3.))+.5, b=abs(fract(a/8.5)-.5), H=h>.45?9.:6.; float on=smoothstep(.5,.4,b)*smoothstep(H+1.,H-1.,q.y)*step(0.,q.y)*step(.12,h); s+=on*(vec3(1.,.64,.22)*(.35+.65*smoothstep(-.3,.8,sin(q.y*2.094-1.2)))*(.6+h)+vec3(1.,.22,.1)*smoothstep(.09,.0,abs(b-.38))*1.4); } }
      gl_FragColor=vec4(s/7.*uN*fr*.95*smoothstep(0.,.1,vU.x)*smoothstep(1.,.9,vU.x)*smoothstep(0.,.35,vU.y),1.);
      #include <colorspace_fragment>
    }` })); m.position.set(c.x, y, c.z); m.rotation.y = ry; m.renderOrder = 4; w.scene.add(m); w.tick.push((d, t, n) => { u.uN.value = Math.max(0, n - .25) / .75; m.visible = n > .26 && Math.hypot(w.camX - c.x, w.camZ - c.z) < 700; });
}
export class NightShow {
  constructor(w, c, ry, ang) { // c 轮心，ry 轮面朝向，ang() 当前转角
    this.w = w; this.c = c; this.on = 0; this.wait = 0; this.sh = []; const base = { uTm: uT, uA: { value: 0 }, uN: { value: 0 }, uC: { value: c }, uX: { value: new V3(Math.cos(ry), 0, -Math.sin(ry)) }, uZ: { value: new V3(Math.sin(ry), 0, Math.cos(ry)) }, uF: { value: Array.from({ length: FW }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFc: { value: Array.from({ length: FW }, () => new V3()) } }; this.u = base;
    const add = o => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, ...o });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial(add({ uniforms: base, vertexShader: 'varying vec2 vP;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}', fragmentShader: `varying vec2 vP; uniform float uTm,uA,uN; ${LED}\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\nfloat d=length(vP); gl_FragColor=vec4(led(atan(vP.y,vP.x)-uA,d,uTm,1.)*uN*smoothstep(64.,46.,d),1.);\n#include <colorspace_fragment>\n}` }))); disc.position.copy(c); disc.rotation.y = ry; disc.renderOrder = 5; w.scene.add(disc); this.disc = disc;
    // 湖面倒影：从水面一点把视线反射到轮面上取色，纵向多取几次，拉成水里的光带
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(620, 620).rotateX(-Math.PI / 2), new THREE.ShaderMaterial(add({ uniforms: base, vertexShader: 'varying vec3 vW;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q;\n#include <logdepthbuf_vertex>\n}', fragmentShader: `varying vec3 vW; uniform float uTm,uA,uN; uniform vec3 uC,uX,uZ; uniform vec4 uF[${FW}]; uniform vec3 uFc[${FW}]; ${LED}\n#include <common>\n#include <logdepthbuf_pars_fragment>
      ${N2}
      void main(){
        #include <logdepthbuf_fragment>
        vec3 e=vW-cameraPosition; float L=length(e); vec3 v=e/L, s=vec3(0.); float fr=.05+.95*pow(1.-abs(v.y),4.), k=1./(1.+L*.012); vec2 g=vec2(n2(vW.xz*.55+uTm*.5)+n2(vW.xz*1.7-uTm*.8)*.6,n2(vW.xz*.6-uTm*.45+7.)+n2(vW.xz*1.9+uTm*.7)*.6)*.13*k; vec2 f=normalize(v.xz);
        for(int i=0;i<7;i++){ float o=(float(i)-3.)*.028; vec3 n=normalize(vec3(g.x+f.x*o,1.,g.y+f.y*o)), r=reflect(v,n); r.y=abs(r.y); float t=dot(uC-vW,uZ)/dot(r,uZ); if(t>0.){ vec3 q=vW+r*t-uC; vec2 p=vec2(dot(q,uX),q.y); float d=length(p); if(d<62.) s+=led(atan(p.y,p.x)-uA,d,uTm,1.7); }
          for(int j=0;j<${FW};j++){ vec3 a=uF[j].xyz-vW; float b=dot(a,r), d=length(a-r*b); s+=uFc[j]*exp(-d*d/900.)*uF[j].w*.55; } }
        gl_FragColor=vec4(s/7.*uN*fr*1.35*smoothstep(310.,200.,max(abs(vW.x-uC.x),abs(vW.z-uC.z))),1.);
        #include <colorspace_fragment>
      }` }))); pl.position.set(c.x, LAKE_Y + .05, c.z); pl.renderOrder = 4; w.scene.add(pl); this.pl = pl;
    // 烟花：每发一个球壳，火星带拖尾，升空时是一道光
    const N = 230, G = 7, d = [], q = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, m = .86 + R() * .2; for (let j = 0; j < G; j++) { d.push(Math.cos(a) * r * m, y * m, Math.sin(a) * r * m); q.push(j / G, R(), i / N); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3));
    for (let i = 0; i < 6; i++) { const m = new THREE.Points(g, new THREE.ShaderMaterial(add({ uniforms: { uP: { value: new V3() }, uG: { value: new V3() }, uE: { value: 0 }, uK: { value: new V3() }, uK2: { value: new V3() }, uS: { value: 60 }, uW: { value: 0 }, uH: { value: 700 } }, vertexShader: `attribute vec3 aQ; uniform vec3 uP,uG; uniform float uE,uS,uW,uH; varying float vA; varying float vM;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ float lag=aQ.x*(.2+.5*uW), e=uE-lag; vec3 p; if(uE<0.){ float k=clamp(1.+(uE-aQ.z*.28)/1.5,0.,1.); p=mix(uG,uP,1.-pow(1.-k,1.7)); vA=(1.-aQ.z)*step(aQ.x,.01)*.8; } else { float t=max(e,0.), D=1.7-.5*uW; p=uP+position*uS*(1.-exp(-D*t))-vec3(0.,(2.2+2.6*uW)*t*t,0.); vA=step(0.,e)*(1.-aQ.x)*pow(max(0.,1.-uE/(2.3+uW*1.6)),1.3)*(.75+.5*sin(uE*38.*aQ.y+aQ.y*40.)*smoothstep(.7,1.6,uE)); } vM=aQ.z; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uH*1.15/-mv.z,1.6,9.)*(1.-.45*aQ.x);\n#include <logdepthbuf_vertex>\n}`, fragmentShader: `uniform vec3 uK,uK2; uniform float uE; varying float vA,vM;\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\nfloat d=length(gl_PointCoord-.5)*2., a=exp(-d*d*3.2)*vA; vec3 c=mix(uK,uK2,smoothstep(.35,1.3,uE)); if(uE<0.) c=vec3(1.,.78,.45); gl_FragColor=vec4((c+vec3(1.)*exp(-max(uE,0.)*5.))*a*1.6,1.);\n#include <colorspace_fragment>\n}` }))); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; w.scene.add(m); this.sh.push({ m, e: 9 }); }
    w.tick.push((dt, t, n) => this.update(dt, n, ang()));
  }
  // 放一发：以轮心附近为准随机落点，type 1 为垂柳
  shoot() { const s = this.sh.find(q => q.e > 4.2); if (!s) return; const u = s.m.material.uniforms, C = [[1, .32, .45], [1, .74, .28], [.35, .8, 1], [.62, .45, 1], [.4, 1, .6], [1, .5, .8]], c = C[R() * C.length | 0], k = C[R() * C.length | 0], W = R() < .3 ? 1 : 0, v = this.on ? this.aim : [-330, 210]; const x = this.c.x + v[0] + (R() - .5) * 230, z = this.c.z + v[1] + (R() - .5) * 230; s.e = -1.5; s.c = c; u.uP.value.set(x, (this.on ? 100 : 118) + R() * 58, z); u.uG.value.set(x + (R() - .5) * 20, 2, z); u.uK.value.set(...(W ? [1, .72, .3] : c)); u.uK2.value.set(...(W ? [.9, .45, .12] : k)); u.uS.value = 34 + R() * 24; u.uW.value = W; s.bang = 0; }
  // 封面开场：先补几发已经在空中的
  prime() { for (const s of this.sh) s.e = 9; this.wait = .5; for (const e of [-.9, -.3, .25]) { this.shoot(); const s = this.sh.find(q => q.e === -1.5); if (s) s.e = e; } }
  update(dt, n, A) {
    const w = this.w, d = Math.hypot(w.camX - this.c.x, w.camZ - this.c.z), lit = Math.max(0, n - .25) / .75; this.u.uN.value = lit; this.u.uA.value = A; this.disc.visible = lit > .01 && d < 3600; this.pl.visible = lit > .01 && d < 900; const go = lit > .5 && (this.on || this.hour >= 20 && this.hour < 20.6 && d < 1500); if (go && (this.wait -= dt) < 0) { this.wait = .35 + R() * 1.1; this.shoot(); if (R() < .35) this.shoot(); }
    let i = 0; for (const s of this.sh) { s.e += dt; s.m.visible = s.e < 4 && lit > .05; if (!s.m.visible) continue; const u = s.m.material.uniforms; u.uE.value = s.e; u.uH.value = innerHeight; if (s.e > 0 && !s.bang) { s.bang = 1; this.boom?.(Math.hypot(u.uP.value.x - w.camX, u.uP.value.z - w.camZ)); } if (i < FW && s.e > 0) { this.u.uF.value[i].set(...u.uP.value.toArray(), Math.max(0, 1 - s.e / 2.2)); this.u.uFc.value[i].set(...s.c); i++; } } for (; i < FW; i++) this.u.uF.value[i].w = 0;
  }
}
