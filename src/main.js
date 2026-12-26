import * as THREE from 'three';
import { World } from './world/world.js';
import { SkySys } from './world/sky.js';
import { Weather, WX } from './world/weather.js';
import { PLACES, place } from './world/places.js';
import { buildLandmarks } from './landmarks/index.js';
import { Game } from './game/game.js';
import { preload } from './game/vehicle.js';
import { asset } from './asset.js';
import { T, TIPS as TOUCH } from './ui/touch.js';
import { release } from './world/lean.js';
import { pwa, tidy } from './pwa.js';
import './ui/style.css';
import './ui/pages.css';
import './ui/touch.css';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), say = async t => { $('#loadmsg').textContent = t + '…'; $('#loading i').style.width = Math.min(96, 8 + (say.n = (say.n || 0) + 1) * 12) + '%'; await new Promise(r => setTimeout(r, 0)); };
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
// 着色器在某些手机上编译失败时记下来，显示在设置页，方便排查
const bad = []; renderer.debug.onShaderError = (gl, pr, vs, fs) => { const t = [gl.getProgramInfoLog(pr), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join(' ').trim().slice(0, 160); bad.push(t); console.error('着色器', t); };
const gfx = () => { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); return `显卡：${n.slice(0, 80)} · ${renderer.domElement.width}×${renderer.domElement.height}${bad.length ? ` · 着色器错误 ${bad.length}：${bad[0]}` : ''}`; };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .3, 9500);
const QUAL = { low: [.75, 1300, 1024], mid: [1, 2000, 2048], high: [1.5, 3000, 2048] };
pwa(); const TIPS = T.on ? TOUCH : ['按 M 打开地图，点任何地方都能传送过去。', '按 N 换电台，按 J 切到下一首。', '超跑在车库里，极速接近 220 km/h，记得提前刹车。', '沅江隧道里会自动亮起车灯。', '车撞坏了，下车按 V 换一辆新的。', '按住 T 可以快进时间，看看夜里的河街。', '按 K 换天气，下雪的武陵阁值得看一眼。', '按 P 举起相机，八处地标都能打卡。', '菜单里可以换主角，十个人任你选。', '市一中的校门开着，可以走进去逛。', '雨天路滑，刹车要早一点。', '地图上的道路按 OpenStreetMap 的真实数据修建。'];
{ let i = Math.random() * TIPS.length | 0; const e = $('#tip'), f = () => { e.textContent = TIPS[i++ % TIPS.length]; if (!$('#loading').classList.contains('done')) setTimeout(f, 3600); }; f(); }
async function boot() {
  await say('读取常德地图'); const [map, clips] = await Promise.all([...['map/map.json', 'people/clips.json'].map(async u => (await fetch(asset(u))).json()), preload()]);
  const world = new World(scene, map), sky = new SkySys(scene, renderer); world.eye = camera;
  await world.build(say); await say('修建地标'); release(renderer, scene); buildLandmarks(world); release(renderer, scene); await say('摆放楼房、树木和路灯'); world.finish(); release(renderer, scene);
  const weather = new Weather(scene, sky, world), game = new Game({ scene, camera, renderer, world, sky, weather, clips, dom: renderer.domElement }); await say('请人物上街'); await game.cast(); release(renderer, scene);
  // 手机屏幕小而密，按总像素数定清晰度；跑不动时再自动降一点
  let res = 1; const ratio = q => T.on ? Math.min(devicePixelRatio, Math.sqrt({ low: .62, mid: 1, high: 1.7 }[q] * 1e6 / (innerWidth * innerHeight))) * res : Math.min(devicePixelRatio, QUAL[q][0]);
  const setQ = q => { const [, v, s] = QUAL[q]; res = 1; renderer.setPixelRatio(ratio(q)); world.view = v; if (sky.sun.shadow.mapSize.x !== s) { sky.sun.shadow.mapSize.set(s, s); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } resize(); localStorage.q = q; game.quality = q; };
  const resize = () => { if (T.on) renderer.setPixelRatio(ratio(localStorage.q || 'low')); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (game.title.on) game.title.lay(); }; addEventListener('resize', resize); game.setQ = setQ; game.gfx = gfx; setQ(Q.get('q') || localStorage.q || (T.on ? 'low' : 'mid')); renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); game.toast('显存不够，画面停住了。请刷新页面，并把画质调到低'); });
  if (Q.has('h')) sky.hour = +Q.get('h'); if (Q.has('at')) game.teleport(Q.get('at')); if (Q.has('cam')) { const [x, y, z, tx, ty, tz] = Q.get('cam').split(',').map(Number); game.rig.free = [new THREE.Vector3(x, y, z), new THREE.Vector3(tx, ty, tz)]; }
  let last = performance.now(), t = 0; const frame = raw => { if (game.garage.on) { const a = WX[0], b = WX[1]; WX[0] = WX[1] = 0; game.garage.render(raw); WX[0] = a; WX[1] = b; return; } let dt = raw; if (game.slow > 0) { game.slow -= raw; dt *= game.slow > .12 ? .3 : 1 - game.slow / .12 * .7; } t += dt; if (world.show) world.show.hour = sky.hour; for (const f of world.tick) f(dt, t, sky.night); if (game.title.on) game.title.update(dt); else game.update(dt, t); const tun = world.tunK?.(camera.position) || 0; weather.update(dt, camera, game.focus, tun, game.title.on, game); sky.update(dt, game.focus, game.title.on ? 0 : game.timeSpeed, tun); for (const o of [sky.sky, sky.dome, sky.stars]) o.position.copy(camera.position); { const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; world.camX = camera.position.x; world.camZ = camera.position.z; world.camDir = [-e[8] / l, -e[10] / l]; } world.update(camera.position, sky.night, game.warp); game.warp = 0; renderer.render(scene, camera); game.photo.after(renderer.domElement); };
  if (Q.has('wx')) weather.set(Q.get('wx'), true); window.G = { game, world, sky, weather, renderer, camera, scene, PLACES, place, frame, THREE };
  if (Q.has('auto')) game.start(); else { game.title.start(); game.hud.title(); } frame(.016); release(renderer, scene); $('#loading i').style.width = '100%'; $('#loading').classList.add('done');
  tidy(); let fn = 0, ft = 0; if (!Q.has('manual')) renderer.setAnimationLoop(n => { const raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; if (T.on && game.play && raw < .3) { ft += raw; if (++fn === 100) { if (ft > 3.7 && res > .64) { res *= .88; renderer.setPixelRatio(ratio(game.quality)); } fn = ft = 0; } } if (dt > 0) frame(dt); });
}
boot().catch(e => { console.error(e); $('#loadmsg').textContent = '加载失败：' + e.message; });
