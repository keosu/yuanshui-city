// 楼房立面：Canvas 画出 4 开间×4 层的图块，放进纹理数组；A 通道是玻璃蒙版（反光 + 夜间亮灯）
import * as THREE from 'three';
export const L = { OLD: 0, HIGH: 1, SHOPUP: 2, OFFICE: 3, SLAB: 4, METAL: 5, VILLAGE: 6, PUBLIC: 7, SCHOOL: 8, WOOD: 9, YINZI: 10, SHOP: 11, ROOF: 12, TILE: 13, BALC: 14, PLAIN: 15 };
export const FH = [3, 3, 3.4, 3.7, 3, 5, 3.3, 4, 3.6, 3.3, 3.6, 3.6, 4, 4, 3, 4], BW = [3.4, 3.4, 3.8, 3, 3.6, 6, 3.8, 4.2, 4, 2.8, 5, 4.2, 4, 4, 3, 4];
const S = 512, X2 = 2, NL = 16; export const uni = { uFac: { value: null }, uFn: { value: null }, uNight: { value: 0 } };
let sd = 7; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[rnd() * a.length | 0];
export function buildFacades() {
  const D = S * X2, data = new Uint8Array(D * D * 4 * NL), nd = new Uint8Array(S * S * 4 * NL), c = document.createElement('canvas'), m = document.createElement('canvas'), hc = document.createElement('canvas'); c.width = c.height = m.width = m.height = D; hc.width = hc.height = S; const hx = hc.getContext('2d', { willReadFrequently: true });
  const g = c.getContext('2d', { willReadFrequently: true }), k = m.getContext('2d', { willReadFrequently: true }), Q = S / 4; g.scale(X2, X2); k.scale(X2, X2);
  const R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, G = (x, y, w, h, f, a = 255) => { R(x, y, w, h, f); k.fillStyle = `rgb(${a},${a},${a})`; k.fillRect(x, y, w, h); hx.fillStyle = '#383838'; hx.fillRect(x, y, w, h); }, NG = (x, y, w, h, f) => { R(x, y, w, h, f); k.fillStyle = '#000'; k.fillRect(x, y, w, h); hx.fillStyle = '#b4b4b4'; hx.fillRect(x, y, w, h); };
  const noise = (n, a) => { for (let i = 0; i < n; i++) { const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3); } };
  const stain = a => { for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S, h = 30 + rnd() * 110, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(60,55,45,${a})`); q.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + rnd() * 9, h); } };
  const glass = () => pick(['#2c3a44', '#33434d', '#27333c', '#3a4a52', '#303c40']);
  const win = (x, y, w, h, n, fr = '#d8dad8') => { NG(x - 2, y - 2, w + 4, h + 4, fr); for (let i = 0; i < n; i++) { const pw = w / n; G(x + i * pw + 1.5, y + 1.5, pw - 3, h - 3, glass()); if (rnd() < .35) R(x + i * pw + 2, y + 2, pw - 4, (h - 4) * (.2 + rnd() * .5), pick(['#a89f8c88', '#c9c2b088', '#8a96a088'])); } };
  const cells = f => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) f(i * Q, j * Q, i, j); };
  const tiles = (a, sx, sy) => { g.strokeStyle = a; g.lineWidth = 1; g.beginPath(); for (let x = 0; x < S; x += sx) { g.moveTo(x, 0); g.lineTo(x, S); } for (let y = 0; y < S; y += sy) { g.moveTo(0, y); g.lineTo(S, y); } g.stroke(); };
  const draw = {
    [L.OLD]() { R(0, 0, S, S, '#c6bca8'); tiles('rgba(120,110,95,.25)', 8, 16); cells((x, y, i) => { if (i % 2) { NG(x + 8, y + 26, 112, 100, '#8f897c'); win(x + 14, y + 32, 100, 56, 4); for (let b = 0; b < 12; b++) R(x + 12 + b * 9, y + 88, 2, 34, '#6d6a64'); if (rnd() < .5) for (let q = 0; q < 5; q++) R(x + 18 + q * 18, y + 60, 12, 20 + rnd() * 14, pick(['#a33', '#357', '#ddd', '#585', '#c93'])); } else { win(x + 30, y + 38, 66, 54, 2); if (rnd() < .6) { NG(x + 92, y + 94, 32, 24, '#d9d9d2'); R(x + 96, y + 98, 16, 16, '#9a9a94'); } if (rnd() < .5) { g.strokeStyle = '#77756f'; g.lineWidth = 2; g.strokeRect(x + 24, y + 32, 78, 66); for (let b = 1; b < 7; b++) R(x + 24 + b * 11, y + 32, 1.5, 66, '#77756f'); } } }); stain(.3); },
    [L.HIGH]() { R(0, 0, S, S, '#c9b9a2'); R(0, 0, Q, S, '#a9835f'); R(2 * Q, 0, Q * .25, S, '#a9835f'); cells((x, y, i) => { if (i === 1 || i === 3) { NG(x + 4, y + 18, 120, 108, '#ded8cc'); G(x + 10, y + 26, 108, 62, glass()); for (let b = 1; b < 4; b++) NG(x + 10 + b * 27, y + 26, 2, 62, '#c8c8c4'); G(x + 6, y + 92, 116, 32, '#51666e', 120); R(x + 4, y + 122, 120, 6, '#efece4'); } else { win(x + 28, y + 32, 70, 66, 2, '#e4e2dc'); R(x + 20, y + 106, 86, 5, '#e8e4da'); } }); stain(.1); },
    [L.SHOPUP]() { R(0, 0, S, S, '#bdb6a8'); tiles('rgba(110,105,95,.3)', 12, 12); cells((x, y) => { win(x + 14, y + 30, 98, 66, 3); R(x, y + 112, Q, 8, '#a39c8e'); if (rnd() < .35) { NG(x + 82, y + 98, 34, 24, '#d6d6d0'); R(x + 86, y + 102, 16, 16, '#999'); } }); stain(.28); },
    [L.OFFICE]() { R(0, 0, S, S, '#5d7078'); cells((x, y) => { G(x + 2, y + 3, Q - 4, 84, pick(['#4b6573', '#53707f', '#466070', '#5a7684'])); G(x + 2, y + 91, Q - 4, 34, '#3f545f', 170); }); for (let i = 0; i < 8; i++) NG(i * Q / 2 - 1.5, 0, 3, S, '#aab4b8'); for (let j = 0; j < 4; j++) NG(0, j * Q - 2, S, 4, '#98a3a8'); },
    [L.SLAB]() { R(0, 0, S, S, '#d5c3ae'); for (let j = 0; j < 4; j++) R(0, j * Q + 116, S, 12, '#efe9dd'); cells((x, y, i) => { if (i % 2) { NG(x + 6, y + 20, 116, 96, '#c4b6a4'); G(x + 12, y + 26, 104, 54, glass()); for (let b = 1; b < 4; b++) NG(x + 12 + b * 26, y + 26, 2, 54, '#ddd'); NG(x + 8, y + 82, 112, 34, '#e9e2d4'); } else win(x + 26, y + 34, 74, 60, 2); }); stain(.14); },
    [L.METAL]() { R(0, 0, S, S, '#a9b3b8'); for (let x = 0; x < S; x += 10) { R(x, 0, 3, S, '#8b979d'); R(x + 3, 0, 2, S, '#c3cbcf'); } for (let i = 0; i < 4; i++) G(i * Q + 14, 150, 100, 40, '#4a5a62'); R(0, 0, S, 26, '#4a6b8a'); stain(.25); },
    [L.VILLAGE]() { R(0, 0, S, S, '#dcd8cd'); tiles('rgba(140,135,125,.35)', 10, 10); cells((x, y, i, j) => { win(x + 26, y + 34, 76, 62, 2, '#a8b0b4'); if (j < 3) R(x, y + 118, Q, 8, '#b98a6a'); }); stain(.24); },
    [L.PUBLIC]() { R(0, 0, S, S, '#cfccc4'); tiles('rgba(90,90,90,.3)', 64, 32); cells((x, y) => { G(x + 8, y + 22, Q - 16, 78, glass()); NG(x + 42, y + 22, 3, 78, '#bbb'); NG(x + 84, y + 22, 3, 78, '#bbb'); }); stain(.1); },
    [L.SCHOOL]() { R(0, 0, S, S, '#e6dfd0'); cells((x, y, i) => { NG(x, y + 14, Q, 74, '#8d8a84'); win(x + 8, y + 26, 52, 50, 2); if (i % 2) { NG(x + 74, y + 22, 34, 66, '#6b4a35'); } else win(x + 70, y + 26, 48, 50, 2); NG(x, y + 86, Q, 34, '#a8483a'); R(x, y + 84, Q, 5, '#f1ece0'); R(x, y + 118, Q, 10, '#f1ece0'); NG(x - 6, y, 12, Q, '#f1ece0'); }); stain(.08); },
    [L.WOOD]() { R(0, 0, S, S, '#5b3a26'); for (let x = 0; x < S; x += 14) R(x, 0, 2, S, 'rgba(30,16,8,.45)'); cells((x, y) => { NG(x, y + 116, Q, 12, '#3b2416'); NG(x - 5, y, 10, Q, '#3f2718'); G(x + 16, y + 26, 96, 60, '#b98a4c', 235); g.strokeStyle = '#3a2114'; g.lineWidth = 3; k.strokeStyle = '#000'; k.lineWidth = 3; for (const q of [g, k]) { q.beginPath(); for (let b = 0; b <= 8; b++) { q.moveTo(x + 16 + b * 12, y + 26); q.lineTo(x + 16 + b * 12, y + 86); } for (let b = 0; b <= 5; b++) { q.moveTo(x + 16, y + 26 + b * 12); q.lineTo(x + 112, y + 26 + b * 12); } q.stroke(); } for (let b = 0; b < 11; b++) R(x + 6 + b * 11, y + 92, 4, 24, '#7a4b2c'); }); },
    [L.YINZI]() { R(0, 0, S, S, '#a7a49b'); for (let y = 0; y < S; y += 9) for (let x = (y / 9 & 1) * 12 - 12; x < S; x += 24) R(x + 1, y + 1, 22, 7, pick(['#97958d', '#a09e95', '#8c8a83', '#aaa79d'])); cells((x, y, i, j) => { if ((i + j) % 2) { NG(x + 34, y + 34, 60, 62, '#6f6a60'); G(x + 40, y + 40, 48, 50, '#a07840', 220); for (let b = 1; b < 4; b++) NG(x + 40 + b * 12, y + 40, 2, 50, '#3c2818'); } }); R(0, 0, S, 8, '#e6e2d6'); stain(.3); },
    [L.SHOP]() { cells((x, y) => { NG(x, y, Q, Q, '#8c877d'); NG(x + 2, y + 2, Q - 4, 34, '#5c564c'); if (rnd() < .22) { NG(x + 6, y + 44, Q - 12, 82, '#a9adb0'); for (let q = 0; q < 10; q++) R(x + 6, y + 44 + q * 8, Q - 12, 1.5, '#83888c'); } else { NG(x + 4, y + 40, Q - 8, 86, '#b9bab6'); G(x + 8, y + 44, 52, 80, pick(['#6b6350', '#59615f', '#75664a'])); G(x + 66, y + 44, 26, 80, '#4b5557'); G(x + 94, y + 44, 26, 80, '#4b5557'); for (let s = 0; s < 3; s++) { R(x + 8, y + 74 + s * 17, 52, 2, '#d8cfb8'); for (let q = 0; q < 8; q++) R(x + 10 + q * 6.2, y + 74 + s * 17 - 4 - rnd() * 8, 4.6, 12, pick(['#b9763a', '#93392f', '#d8d2bd', '#3f7a92', '#6d8f4a', '#d6b24a'])); } NG(x + 90, y + 80, 2, 14, '#e6e6e2'); NG(x + 95, y + 80, 2, 14, '#e6e6e2'); g.font = 'bold 9px "Microsoft YaHei"'; g.fillStyle = '#f4e6c0'; g.textAlign = 'center'; g.fillText(pick(['营业中', '欢迎光临', '新品上市', '今日特价']), x + 34, y + 57); g.fillStyle = '#c8322a'; g.fillText(pick(['推', '拉', '请进']), x + 79, y + 66); } }); },
    [L.ROOF]() { R(0, 0, S, S, '#8f8c85'); noise(5000, .08); tiles('rgba(70,68,62,.5)', 128, 128); stain(.2); },
    [L.TILE]() { R(0, 0, S, S, '#4c5053'); for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { R(x, y, 10, 15, pick(['#54585b', '#5b5f61', '#4a4e51', '#606466'])); R(x + 10, y, 6, 16, '#33373a'); } },
    [L.BALC]() { cells((x, y) => { NG(x, y, Q, Q, '#cfc6b6'); G(x + 4, y + 16, Q - 8, 62, glass()); for (let b = 1; b < 4; b++) NG(x + 4 + b * 30, y + 16, 2.5, 62, '#d4d4d0'); R(x, y + 78, Q, 40, '#d9d1c2'); R(x, y + 118, Q, 10, '#a79f90'); if (rnd() < .4) for (let q = 0; q < 4; q++) R(x + 14 + q * 26, y + 38, 14, 28, pick(['#a44', '#46a', '#ddd', '#7a6'])); }); stain(.2); },
    [L.PLAIN]() { R(0, 0, S, S, '#c9c4b8'); noise(4000, .06); stain(.15); },
  };
  for (let l = 0; l < NL; l++) {
    k.fillStyle = '#000'; k.fillRect(0, 0, S, S); hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S); draw[l](); if (l < 12) noise(2600, .05);
    const a = g.getImageData(0, 0, D, D).data, b = k.getImageData(0, 0, D, D).data, o = l * D * D * 4; hx.globalCompositeOperation = 'soft-light'; hx.drawImage(c, 0, 0, S, S); hx.globalCompositeOperation = 'source-over'; const ha = hx.getImageData(0, 0, S, S).data, hv = (x, y) => ha[((y & 511) * S + (x & 511)) * 4], no = l * S * S * 4; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const nx = (hv(x - 1, y) - hv(x + 1, y)) / 90, ny = (hv(x, y + 1) - hv(x, y - 1)) / 90, q = 1 / Math.hypot(nx, ny, 1), d = no + ((S - 1 - y) * S + x) * 4; nd[d] = 128 + nx * q * 127; nd[d + 1] = 128 + ny * q * 127; nd[d + 2] = 128 + q * 127; nd[d + 3] = 255; }
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) { const s = (y * D + x) * 4, d = o + ((D - 1 - y) * D + x) * 4; data[d] = a[s]; data[d + 1] = a[s + 1]; data[d + 2] = a[s + 2]; data[d + 3] = b[s]; }
  }
  for (const [u, d, s] of [['uFac', data, D], ['uFn', nd, S]]) { const t = new THREE.DataArrayTexture(d, s, s, NL); t.format = THREE.RGBAFormat; if (u === 'uFac') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = u === 'uFac' ? 8 : 2; t.needsUpdate = true; uni[u].value = t; }
}
// 实例属性 iA: 墙面图层, 随机种子, 屋顶图层, 是否有底商；iS: 尺寸；iC: 颜色
export function facadeMaterial(inst) {
  const mat = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${inst ? 'attribute vec4 iA; attribute vec3 iS; attribute vec3 iC;' : 'attribute vec4 iA; attribute vec3 iC; attribute vec2 aUv; attribute float aY;'}
      varying vec2 vF; varying vec3 vC; varying float vY; varying float vFr; flat varying vec4 vA;
      const float FHT[16]=float[16](${FH.map(v => v.toFixed(2))}); const float BWT[16]=float[16](${BW.map(v => v.toFixed(2))});`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vA=iA; vC=iC; vFr=0.;
      ${inst ? `if(normal.y>.4){ vA.x=iA.z; vA.w=0.; vF=position.xz*iS.xz/14.; vY=99.; if(iA.z>12.5) vF=vec2(position.x*iS.x,position.y*iS.y+position.z*iS.z)/7.; }
      else { int l=int(iA.x+.5); float len=abs(normal.x)>.5?iS.z:iS.x; float c=abs(normal.x)>.5?position.z*-sign(normal.x):position.x*sign(normal.z+.001);
        vF=vec2((c+.5)*max(1.,floor(len/BWT[l]+.5)),position.y*max(1.,floor(iS.y/FHT[l]+.5)))/4.; vY=position.y*iS.y; vFr=normal.z>.5?1.:0.; }` : 'vF=aUv; vY=aY;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uFac,uFn; uniform float uNight; varying vec2 vF; varying vec3 vC; varying float vY; varying float vFr; flat varying vec4 vA;
      float glz=0.; float litz=0.; float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`)
      .replace('#include <map_fragment>', `
      vec4 fx=texture(uFac,vec3(vF,floor(vA.x+.5))); vec2 cell=floor(vF*4.)+vA.y; float sh=0.;
      vec4 fs=texture(uFac,vec3(vF.x+floor(vA.y)*.25,vY/3.6*.25+floor(mod(vA.y,4.))*.25,11.)); if(vA.w>.5&&vY<3.6&&vFr>.5){ fx=fs; sh=1.; }
      glz=fx.a; float r_=h21(cell); litz=glz*(sh>.5?step(.25,h21(floor(vF.xx*4.)+vA.y)):step(1.-uNight*.42,r_))*(.45+.8*h21(cell+7.));
      diffuseColor.rgb*=vec3(.86,.83,.79)*fx.rgb*mix(vC,vec3(1.),max(glz,sh))*(vY>90.?1.:mix(.55,1.,smoothstep(-.3,2.6,vY))); if(sh>.5&&vY>2.5) litz+=.7;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.1,glz);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=glz*.35;')
      .replace('#include <normal_fragment_maps>', `{ vec2 st0=dFdx(vF),st1=dFdy(vF); vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*st0.x+q0p*st1.x,Bt=q1p*st0.y+q0p*st1.y; float dt=max(dot(T,T),dot(Bt,Bt)); if(dt>0.){ vec2 cu=sh>.5?vec2(vF.x+floor(vA.y)*.25,vY/3.6*.25+floor(mod(vA.y,4.))*.25):vF; vec3 mn=texture(uFn,vec3(cu,sh>.5?11.:floor(vA.x+.5))).xyz*2.-1.; float sc=inversesqrt(dt)*(faceDirection); normal=normalize(T*mn.x*sc+Bt*mn.y*sc+normal*mn.z); } }`)
      .replace('#include <emissivemap_fragment>', `vec3 warm=mix(vec3(1.,.72,.4),vec3(.85,.92,1.),step(.72,h21(cell+3.))); if(vA.w>.5&&vY<3.6&&vFr>.5) warm=fx.rgb*1.6+.12; float shop=vA.w>.5&&vY<3.6&&vFr>.5?1.:0.; warm*=mix(.34+.4*fract(vF.y)*(.5+h21(cell+11.)),.8,shop); totalEmissiveRadiance+=warm*litz*uNight*.8;`);
  };
  mat.customProgramCacheKey = () => 'fac' + inst; return mat;
}
