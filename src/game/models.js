import * as THREE from 'three';
import { uni } from '../world/facade.js';
export { SPEC, carGeo } from './cars.js';
// 顶点色红通道 > 1.5 的面当作灯，夜里更亮
export const lightMat = o => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, ...o }); m.onBeforeCompile = s => { s.uniforms.uNight = uni.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'if(vColor.r>1.5){ diffuseColor.rgb=min(vColor.rgb*.3,vec3(1.)); totalEmissiveRadiance+=vColor.rgb*(.08+uNight*.9); }'); }; return m; };
