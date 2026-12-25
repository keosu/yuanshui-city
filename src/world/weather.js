// 天气：晴、多云、小雨、雷雨、雾、雪，也可以自动变化。
// 湿地面、积水、积雪写进所有标准材质共用的着色器，由 WX 一处控制：x 湿度 y 积雪 z 时间 w 雨强
import * as THREE from 'three';
export const WX = new Float32Array(4);
const LIB = THREE.ShaderLib.physical, CK = THREE.ShaderChunk; LIB.uniforms.uWx = { value: WX }; // 类型化数组克隆时保留引用，所有材质共享
CK.lights_physical_pars_fragment += `
#ifndef DRY
uniform vec4 uWx; float wxH(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float wxN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wxH(i),wxH(i+vec2(1.,0.)),f.x),mix(wxH(i+vec2(0.,1.)),wxH(i+vec2(1.,1.)),f.x),f.y); }
#endif
`;
CK.lights_physical_fragment = `
#ifndef DRY
if(uWx.x+uWx.y>.002){
  vec3 wn=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz), wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz, uv_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float cv=smoothstep(-2.6,-1.4,wp.y), up=max(wn.y,0.), nz=wxN(wp.xz*.21)*.65+wxN(wp.xz*.9)*.35, w=uWx.x*cv;
  if(w>.002){
    float pd=smoothstep(.55,.66,nz)*smoothstep(.985,.998,wn.y)*smoothstep(.4,1.,w)*(1.-smoothstep(1.01,1.07,diffuseColor.g/max(diffuseColor.r,.004)))*(1.-.7*smoothstep(12.,90.,length(vViewPosition)));
    diffuseColor.rgb*=1.-w*(.14+.3*up)-pd*.2; roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.36),w*up*.9); roughnessFactor=mix(roughnessFactor,.05,pd); normal=normalize(mix(normal,uv_,pd*.96));
    float fr=length(vViewPosition); if(pd>.05&&uWx.w>.02&&fr<45.){ vec2 q=wp.xz*2.1,i=floor(q); float a=wxH(i),t=fract(uWx.z*(.9+.5*a)+a*7.); vec2 c=fract(q)-.5-(vec2(wxH(i+3.1),wxH(i+9.7))-.5)*.5; float d=length(c)+1e-4,r=sin((d-t*.46)*46.)*smoothstep(.09,0.,abs(d-t*.42))*(1.-t); normal=normalize(normal+(viewMatrix*vec4(c.x/d*r,0.,c.y/d*r,0.)).xyz*.34*pd*uWx.w*(1.-fr/45.)); }
  }
  float s=uWx.y*cv; if(s>.002){
    float g=nz*.55+wxN(wp.xz*3.4)*.45, k=smoothstep(0.,.2,smoothstep(.25,.7,wn.y)*s-g*(1.-.74*s)*.9);
    #ifdef ROAD
      k*=.18+.62*smoothstep(.42,.62,wxN(wp.xz*vec2(.5,.5)+17.)); diffuseColor.rgb*=1.-.35*s; roughnessFactor=mix(roughnessFactor,.45,s*.7);
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.81,.88)*(.94+.1*g),k); roughnessFactor=mix(roughnessFactor,.8,k); metalnessFactor*=1.-k; normal=normalize(mix(normal,(viewMatrix*vec4(wn,0.)).xyz,k*.6));
  }
}
#endif
` + CK.lights_physical_fragment + `
#ifndef DRY
if(uWx.x>.002) material.specularF90*=1.-.5*uWx.x;
#endif
`;
export const dry = m => { m.defines = { ...m.defines, DRY: '' }; return m; };
const T = {
  clear: { n: '晴', cov: 0, sun: 1, amb: 1, den: .00055, tone: 1, gl: 0, rain: 0, snow: 0, wet: 0, sno: 0, cl: .4, ex: 1, env: 1, ct: .8, fk: 1, wind: 1, grip: 1 },
  cloudy: { n: '多云', cov: .6, sun: .4, amb: 2, den: .00075, tone: .97, gl: 0, rain: 0, snow: 0, wet: 0, sno: 0, cl: .72, ex: 1.08, env: 1.25, ct: .7, fk: .94, wind: 1.4, grip: 1 },
  rain: { n: '小雨', cov: .97, sun: .09, amb: 4.4, den: .0018, tone: .8, gl: .22, rain: .5, snow: 0, wet: 1, sno: 0, cl: .8, ex: 1.22, env: 1.45, ct: .36, fk: .84, wind: 1.6, grip: .8 },
  storm: { n: '雷雨', cov: 1, sun: .03, amb: 3.6, den: .0027, tone: .56, gl: .55, rain: 1, snow: 0, wet: 1, sno: 0, cl: .9, ex: 1.25, env: 1.4, ct: .7, fk: .8, wind: 3.6, grip: .7 },
  fog: { n: '大雾', cov: 1, sun: .12, amb: 4.6, den: .0125, tone: 1.02, gl: .3, rain: 0, snow: 0, wet: .3, sno: 0, cl: .5, ex: 1.12, env: 1.5, ct: .04, fk: 1, wind: .4, grip: .92 },
  snow: { n: '下雪', cov: .97, sun: .15, amb: 4, den: .0034, tone: 1.03, gl: .15, rain: 0, snow: 1, wet: 0, sno: 1, cl: .7, ex: 1.14, env: 1.5, ct: .14, fk: .96, wind: 1.2, grip: .52 },
};
export const KIND = [['auto', '自动'], ...Object.entries(T).map(([k, v]) => [k, v.n])];
const R = Math.random, rr = (a, b) => a + (b - a) * R(), VS = '#include <common>\n', FE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export class Weather {
  constructor(scene, sky, world) {
    this.sky = sky; this.w = world; this.mode = T[localStorage.weather] || localStorage.weather === 'auto' ? localStorage.weather : 'auto'; this.type = this.mode === 'auto' ? 'clear' : this.mode; this.s = { ...T.clear }; this.t = 0; this.next = 420; this.fl = 0; this.bolt = 6; this.fast = 1; this.pc = new THREE.Vector3(); this.cv = new THREE.Vector3(); sky.wx = this.s; world.grip = 1; world.rain = 0;
    // 雨丝：一批细长面片，在镜头周围的盒子里循环下落
    const inst = (n, pos, ix) => { const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); return g; }, add = (g, m) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.renderOrder = 5; scene.add(q); return q; }, Q = [[-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]];
    const U = this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3(0, -1, 0) }, uA: { value: 0 }, uL: { value: new THREE.Color() }, uY: { value: 0 }, uP: { value: 800 } };
    this.rain = add(inst(3200, ...Q), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, vertexShader: VS + `attribute vec4 aS; uniform vec3 uC,uO,uD; uniform float uA,uP; varying vec2 vU; varying float vF; void main(){ vec3 B=vec3(34.,22.,34.); vec3 p=mod(aS.xyz*B+uO*(.85+.3*aS.w)-uC,B)-B*.5+uC; vec3 e=p-uD*(.034+.022*aS.w); vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(e,1.); vec2 d=b.xy/max(-b.z,.05)-a.xy/max(-a.z,.05); d=normalize(d+vec2(1e-5)); vec4 q=mix(a,b,position.y); float z=max(-q.z,.05); q.xy+=vec2(-d.y,d.x)*position.x*max(.0045,z/uP*.62); vU=position.xy; vF=smoothstep(17.,7.,z)*smoothstep(.5,1.6,z)*step(aS.w,uA*1.05)*step(.05,-a.z)*step(.05,-b.z); gl_Position=projectionMatrix*q; }`, fragmentShader: `uniform vec3 uL; varying vec2 vU; varying float vF; void main(){ if(vF<.01) discard; gl_FragColor=vec4(uL,vF*.5*(1.-abs(vU.x))*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y));${FE}}` }));
    // 地面溅起的水花
    this.spl = add(inst(420, [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], Q[1]), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, vertexShader: VS + `attribute vec4 aS; uniform vec3 uC; uniform float uT,uA,uY; varying vec2 vU; varying float vK; void main(){ float t=uT*(2.4+aS.w)+aS.w*9.,k=fract(t),n=floor(t); vec2 h=fract(sin(vec2(n*12.99+aS.x*78.2,n*39.3+aS.y*41.7))*43758.55); vec2 g=mod(h*26.-uC.xz,26.)-13.+uC.xz; vec4 p=viewMatrix*vec4(g.x,uY+.02,g.y,1.); p.xy+=vec2(position.x*(.016+.028*k),position.y*(.03+.03*k)); vU=position.xy; vK=(1.-k)*step(aS.z,uA*1.1)*smoothstep(15.,8.,-p.z); gl_Position=projectionMatrix*p; }`, fragmentShader: `uniform vec3 uL; varying vec2 vU; varying float vK; void main(){ float r=length(vec2(vU.x,vU.y*1.1)); float a=vK*smoothstep(.45,.7,r)*smoothstep(1.,.75,r)*.5; if(a<.01) discard; gl_FragColor=vec4(uL,a);${FE}}` }));
    this.snow = add(inst(7500, [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], Q[1]), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: VS + `attribute vec4 aS; uniform vec3 uC,uO; uniform float uT,uP,uA; varying vec2 vU; varying float vF; void main(){ vec3 B=vec3(38.,20.,38.); vec3 s=vec3(sin(uT*.7+aS.w*40.),0.,cos(uT*.6+aS.x*40.))*.5; vec3 p=mod(aS.xyz*B+uO*(.75+.5*aS.w)+s-uC,B)-B*.5+uC; vec4 q=viewMatrix*vec4(p,1.); float z=max(-q.z,.05); q.xy+=position.xy*max(.015+.02*aS.w,z/uP*1.15); vU=position.xy; vF=smoothstep(19.,8.,z)*smoothstep(.4,1.2,z)*step(aS.w*.999,uA); gl_Position=projectionMatrix*q; }`, fragmentShader: `uniform vec3 uL; varying vec2 vU; varying float vF; void main(){ float a=vF*smoothstep(1.,.35,length(vU))*.9; if(a<.01) discard; gl_FragColor=vec4(uL,a);${FE}}` }));
    // 闪电
    this.bg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 18), 3)); this.bm = new THREE.Mesh(this.bg, new THREE.MeshBasicMaterial({ color: 0xe6ecff, fog: false, side: 2, toneMapped: false, transparent: true, opacity: .95, depthWrite: false })); this.bm.frustumCulled = false; this.bm.visible = false; scene.add(this.bm);
    if (this.mode !== 'auto') this.set(this.mode, true);
  }
  get label() { return T[this.type].n; }
  get photo() { return { rain: -3, storm: -5, fog: -5, snow: 4 }[this.type] || 0; }
  // now：立即到位，不过渡
  set(m, now) { this.mode = m; localStorage.weather = m; if (m === 'auto') { this.next = 300; return; } this.go(m, now); }
  go(t, now) { this.type = t; this.fast = 1; if (now) { Object.assign(this.s, T[t]); WX[0] = T[t].wet; WX[1] = T[t].sno; } else this.fast = this.mode === 'auto' ? .09 : 1; } // 自动天气慢慢变，约半分钟过渡完
  cycle() { const K = Object.keys(T); this.set(K[(K.indexOf(this.type) + 1) % K.length]); return this.label; }
  strike(cam, snd) { const a = Math.atan2(this.dx || 0, this.dz || 1) + rr(-.9, .9), d = rr(900, 2300), P = this.bg.attributes.position, ox = cam.x + Math.sin(a) * d, oz = cam.z + Math.cos(a) * d, sx = Math.cos(a), sz = -Math.sin(a); let n = 0; const seg = (x0, y0, x1, y1, w) => { if (n >= 60 * 6) return; const l = Math.hypot(x1 - x0, y1 - y0) || 1, u = (y1 - y0) / l * w, v = -(x1 - x0) / l * w, p = (x, y) => P.setXYZ(n++, ox + sx * x, y, oz + sz * x); p(x0 - u, y0 - v); p(x0 + u, y0 + v); p(x1 + u, y1 + v); p(x0 - u, y0 - v); p(x1 + u, y1 + v); p(x1 - u, y1 - v); }, run = (x, y, end, w, st, k) => { while (y > end && n < 340) { const X = x + rr(-1, 1) * st + k * st, Y = y - rr(18, 46); seg(x, y, X, Y, w); if (w > 1.4 && R() < .2) run(X, Y, Y - rr(80, 260), w * .45, st * .9, R() < .5 ? -.7 : .7); x = X; y = Y; } }; run(0, 760, 0, d / 620, 17, 0); this.bg.setDrawRange(0, n); P.needsUpdate = true; this.fl = 1; this.bt = .24; this.pend = d / 340 * .45; this.pk = 1 - d / 3200; }
  // off：标题画面不下雨；tun：镜头在隧道里的程度
  update(dt, cam, focus, tun, off, g) {
    this.t += dt; const s = this.s, to = off ? T.clear : T[this.type], k = 1 - Math.exp(-dt * .55 * this.fast), K = 1 - Math.exp(-dt * 60); if (!off && this.mode === 'auto' && (this.next -= dt) < 0) { this.next = rr(420, 840); const h = this.sky.hour, L = [['clear', 40], ['cloudy', 26], ['rain', 15], ['storm', 6], ['fog', h > 5 && h < 9 ? 14 : 3], ['snow', 5]].filter(q => q[0] !== this.type); let r = R() * L.reduce((a, q) => a + q[1], 0); this.go(L.find(q => (r -= q[1]) < 0)[0]); }
    for (const q in to) if (typeof to[q] === 'number') s[q] += (to[q] - s[q]) * (off ? K : k); const rn = s.rain, up = (a, b, r) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), dt * r); WX[0] = off ? 0 : up(WX[0], Math.max(to.wet, WX[1] > .05 && !to.sno ? .8 : 0) * Math.min(1, to.rain ? .2 + rn * 2 : 1), to.wet ? .07 * this.fast + .02 : .014); WX[1] = off ? 0 : up(WX[1], to.sno, to.sno ? .035 * this.fast : .03); WX[2] = this.t % 1000; WX[3] = rn; this.w.grip = off ? 1 : s.grip; this.w.rain = off ? 0 : rn; this.w.snowy = off ? 0 : s.snow;
    const U = this.u, in_ = 1 - Math.min(1, tun * 1.6), day = 1 - this.sky.raw, L = .32 + .85 * day, c = cam.position; const wind = s.wind, vy = s.snow > rn ? -1.5 : -10.5; if (dt > 0) { this.cv.copy(c).sub(this.pc).divideScalar(Math.max(dt, .004)); if (this.cv.length() > 90) this.cv.set(0, 0, 0); this.pc.copy(c); } this.dx = -cam.matrixWorld.elements[8]; this.dz = -cam.matrixWorld.elements[10];
    U.uT.value = this.t % 600; U.uC.value.copy(c); const wx = s.snow > rn ? wind * .5 : wind * .9; U.uO.value.x += wx * dt; U.uO.value.y += vy * dt; U.uO.value.z += wx * .4 * dt; U.uD.value.set(wx, vy, wx * .4).addScaledVector(this.cv, -.55); U.uL.value.setRGB(L * .92, L * .97, L * 1.05); U.uP.value = innerHeight * .9; U.uY.value = focus.y + .02;
    const on = in_ > .1 && !off; this.rain.visible = on && rn > .03; this.spl.visible = this.rain.visible && !(g && (g.rig.free || g.tour.on === 'balloon' && g.tour.air.y > 2 || g.driving && g.car.alt > 2)); /* 飞在半空时脚下没有水花 */ this.snow.visible = on && s.snow > .03; if (this.rain.visible) U.uA.value = rn; if (this.snow.visible) U.uA.value = s.snow; if (this.rain.visible && s.snow > rn) this.rain.visible = this.spl.visible = false;
    // 雷电
    this.fl = Math.max(0, this.fl - dt * 4.5); this.sky.flash = this.fl * (.55 + .45 * Math.sin(this.t * 70)) * in_; if (this.bt > 0) this.bt -= dt; this.bm.visible = this.bt > 0 && in_ > .5; if (!off && this.type === 'storm' && rn > .6 && (this.bolt -= dt) < 0) { this.bolt = rr(6, 17); this.strike(c); } if (this.pend > 0 && (this.pend -= dt) <= 0) g?.snd.thunder(this.pk * in_); g?.snd.weather(off || !g.play ? 0 : rn * (.35 + .65 * in_), off || !g.play ? 0 : (wind - 1) / 3 * in_, g.driving);
  }
}
