import * as THREE from 'three';
import { World } from './world/world.js';
import { SkySys } from './world/sky.js';
import { PLACES, place } from './world/places.js';
import { buildLandmarks } from './landmarks/index.js';
import { Game } from './game/game.js';
import { preload } from './game/vehicle.js';
import { asset } from './asset.js';
import './ui/style.css';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), say = async t => { $('#loadmsg').textContent = t + '…'; $('#loading i').style.width = Math.min(96, 8 + (say.n = (say.n || 0) + 1) * 12) + '%'; await new Promise(r => setTimeout(r, 0)); };
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .3, 9500);
const QUAL = { low: [.75, 1300, 1024], mid: [1, 2000, 2048], high: [1.5, 3000, 2048] };
async function boot() {
  await say('读取常德地图'); const [map, clips] = await Promise.all([...['map/map.json', 'people/clips.json'].map(async u => (await fetch(asset(u))).json()), preload()]);
  const world = new World(scene, map), sky = new SkySys(scene, renderer);
  await world.build(say); await say('修建地标'); buildLandmarks(world); await say('摆放楼房、树木和路灯'); world.finish();
  const game = new Game({ scene, camera, renderer, world, sky, clips, dom: renderer.domElement }); await say('请人物上街'); await game.cast();
  const setQ = q => { const [pr, v, s] = QUAL[q]; renderer.setPixelRatio(Math.min(devicePixelRatio, pr)); world.view = v; if (sky.sun.shadow.mapSize.x !== s) { sky.sun.shadow.mapSize.set(s, s); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); localStorage.q = q; game.quality = q; };
  const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); game.setQ = setQ; setQ(Q.get('q') || localStorage.q || 'mid');
  if (Q.has('h')) sky.hour = +Q.get('h'); if (Q.has('at')) game.teleport(Q.get('at')); if (Q.has('cam')) { const [x, y, z, tx, ty, tz] = Q.get('cam').split(',').map(Number); game.rig.free = [new THREE.Vector3(x, y, z), new THREE.Vector3(tx, ty, tz)]; }
  let last = performance.now(), t = 0; const frame = dt => { t += dt; for (const f of world.tick) f(dt, t, sky.night); game.update(dt, t); sky.update(dt, game.focus, game.timeSpeed, world.tunK?.(camera.position) || 0); { const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; world.camDir = [-e[8] / l, -e[10] / l]; } world.update(camera.position, sky.night, game.warp); game.warp = 0; renderer.render(scene, camera); };
  window.G = { game, world, sky, renderer, camera, scene, PLACES, place, frame, THREE };
  frame(.016); $('#loading').classList.add('done'); game.hud.menu(!Q.has('auto')); if (Q.has('auto')) game.start();
  if (!Q.has('manual')) renderer.setAnimationLoop(n => { const dt = Math.min(.05, (n - last) / 1000); last = n; if (dt > 0) frame(dt); });
}
boot().catch(e => { console.error(e); $('#loadmsg').textContent = '加载失败：' + e.message; });
