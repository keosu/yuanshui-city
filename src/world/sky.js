import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { uni } from './facade.js';
const lerp = THREE.MathUtils.lerp, sm = THREE.MathUtils.smoothstep;
const TC = new THREE.Color(1, .95, .84), TF = new THREE.Color(.16, .15, .13);
export class SkySys {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.hour = 16.2; this.sky = new Sky(); this.sky.scale.setScalar(9000); this.sky.frustumCulled = false; scene.add(this.sky);
    const u = this.sky.material.uniforms; u.rayleigh.value = 1.6; u.mieCoefficient.value = .018; u.mieDirectionalG.value = .8;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -150; c.right = c.top = 150; c.near = 10; c.far = 900; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .35; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd4ea, 0x6d6a5c, .6); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xb8c4cc, .00055);
    const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random() * .95 + .05; p[i * 3] = Math.cos(a) * Math.sqrt(1 - e * e) * 7000; p[i * 3 + 1] = e * 7000; p[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - e * e) * 7000; }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.stars.frustumCulled = false; scene.add(this.stars);
    { const g = new THREE.SphereGeometry(1, 32, 24), P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const e = Math.max(0, P.getY(i)), k = Math.exp(-e * 5); c.set([.012 + k * .075, .02 + k * .062, .05 + k * .07], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.glow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); this.glow.frustumCulled = false; this.glow.scale.setScalar(8000); scene.add(this.glow); }
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.last = -9; this.dir = new THREE.Vector3();
  }
  update(dt, focus, speed = 1, tun = 0) { // tun：镜头深入隧道的程度，0 到 1
    this.hour = (this.hour + dt * speed / 60) % 24; const h = this.hour, a = (h - 6) / 12 * Math.PI, el = Math.sin(a);
    this.dir.set(Math.cos(a) * .8, Math.max(el, -.35), .55 * Math.max(.2, el)).normalize(); const day = sm(el, -.08, .22), gold = 1 - sm(el, .05, .5), night = 1 - sm(el, -.12, .12);
    this.night = night; uni.uNight.value = night;
    const u = this.sky.material.uniforms; u.sunPosition.value.copy(this.dir); this.sky.position.copy(focus); this.stars.position.copy(focus); this.stars.material.opacity = night * .9; this.stars.visible = night > .05; this.glow.position.copy(focus); this.glow.material.opacity = night; this.glow.visible = night > .02;
    if (night > .5) { this.sun.color.set(0x8fa6d8); this.sun.intensity = .75 * night; this.sd = new THREE.Vector3(.4, .8, .35); } else { this.sun.color.setRGB(1, lerp(.96, .68, gold), lerp(.9, .42, gold)); this.sun.intensity = 3.4 * day; this.sd = this.dir.clone(); this.sd.y = Math.max(.12, this.sd.y); }
    const q = 2.4; this.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sd.normalize(), 420); this.sun.target.updateMatrixWorld();
    this.hemi.intensity = lerp(1.15, .4, day) + gold * day * .5; this.hemi.color.setRGB(lerp(.22, .75, day), lerp(.29, .83, day), lerp(.5, .92, day));
    this.scene.fog.color.setRGB(lerp(.07, lerp(.70, .78, gold), day), lerp(.068, lerp(.76, .66, gold), day), lerp(.1, lerp(.80, .56, gold), day));
    this.r.toneMappingExposure = lerp(1.25, .4, day) + gold * day * .12;
    if (Math.abs(h - this.last) > .25) { this.last = h; this.scene.remove(this.sky); this.envScene.add(this.sky, this.glow); this.glow.position.set(0, 0, 0); this.glow.scale.setScalar(80); const p = this.sky.position.clone(); this.sky.position.set(0, 0, 0); this.sky.scale.setScalar(90); this.rt?.dispose(); this.rt = this.pm.fromScene(this.envScene, 0, .1, 200); this.sky.scale.setScalar(9000); this.sky.position.copy(p); this.glow.position.copy(p); this.glow.scale.setScalar(8000); this.scene.add(this.sky, this.glow); this.scene.environment = this.rt.texture; }
    this.scene.environmentIntensity = lerp(1.3, .42, day) + gold * day * .55;
    if (tun > 0) { this.sun.intensity *= 1 - tun; this.hemi.intensity = lerp(this.hemi.intensity, 1.5, tun); this.hemi.color.lerp(TC, tun); this.scene.environmentIntensity *= 1 - tun * .75; this.r.toneMappingExposure = lerp(this.r.toneMappingExposure, .62, tun); this.scene.fog.color.lerp(TF, tun); }
  }
}
