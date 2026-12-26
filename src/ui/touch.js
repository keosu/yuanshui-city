// 手机触控：左边摇杆，右边按钮，空白处拖动转视角，双指缩放。按钮走键盘同一套入口（g.k 和 g.key）
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), cl = (x, a, b) => Math.max(a, Math.min(b, x)), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
// 只有手机和平板默认打开；带触屏的电脑等真的碰了屏幕再切换
const coarse = Q.get('touch') === '1' || navigator.maxTouchPoints > 0 && (/Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
import { app } from '../pwa.js';
export const T = { on: coarse }; if (coarse) document.documentElement.classList.add('touch');
// 每种状态的按钮：[键, 名称, 位置, 按法]。按法 t 为开关，其余按住有效
const SET = {
  walk: [['Space', '跳', 'a'], ['KeyV', '选车', 'b'], ['KeyP', '拍照', 'c']],
  drive: [['KeyW', '油门', 'gas'], ['KeyS', '刹车', 'brk'], ['Space', '手刹', 'hb'], ['KeyF', '下车', 'r1'], ['KeyC', '视角', 'r2'], ['KeyH', '喇叭', 'r3'], ['ShiftLeft', '冲刺', 'bo'], ['KeyR', '脱困', 'r4']],
  skate: [['Space', '跳', 'gas'], ['KeyS', '横滑', 'brk'], ['ShiftLeft', '冲刺', 'bo hb'], ['KeyF', '下板', 'r1'], ['KeyC', '视角', 'r2'], ['KeyR', '脱困', 'r4']],
  foil: [['Space', '跳', 'gas'], ['KeyS', '减速', 'brk'], ['ShiftLeft', '冲刺', 'bo hb'], ['KeyF', '下水', 'r1'], ['KeyC', '视角', 'r2']],
  sword: [['Space', '上升', 'gas'], ['KeyQ', '下降', 'brk'], ['ShiftLeft', '疾行', 'bo hb'], ['KeyF', '收剑', 'r1'], ['KeyC', '视角', 'r2']],
  swim: [],
  boat: [['ShiftLeft', '快进', 'a', 't'], ['KeyC', '视角', 'b'], ['KeyP', '拍照', 'c'], ['KeyF', '下船', 'd']],
  balloon: [['Space', '上升', 'gas'], ['KeyQ', '下降', 'brk'], ['ShiftLeft', '快进', 'hb', 't'], ['KeyG', '航线', 'r1'], ['KeyC', '视角', 'r2'], ['KeyP', '拍照', 'r3'], ['KeyF', '下来', 'r4']],
  photo: [['Enter', '快门', 'a'], ['KeyC', '换向', 'b'], ['KeyP', '收起', 'd']],
};
// 提示里的按键说法换成触控说法
const RE = [['C 切换视角 · 空格 手刹', '左边转方向，右边踩油门'], ['按 V 换一辆', '点右上角“换车”换一辆'], [/C 换视角，F 靠岸下船\nWASD 在甲板走动，按住 Shift 快进/, '左边摇杆在甲板走动，点“快进”开快一点'], [/C 换视角，P 拍照，按住 Shift 快进\nWASD 自己飞，空格 上升，Q 下降，G 回到航线/, '推摇杆自己飞，点“航线”回到自动飞行'], ['按住 Shift 加速', '摇杆推到底加速'], [/按住 Q 降下去再下/, '按住“下降”，落地再下'], ['按 G 回到航线', '点“航线”回去'], [/按住 Q 落下去再收剑/, '按住“下降”，落地再收剑'], ['按 N 重新打开', '在电台里重新打开']];
export const say = t => T.on && t ? RE.reduce((s, [a, b]) => s.replace(a, b), t) : t;
export const TIPS = ['左边摇杆推到底就会跑起来。', '在画面空白处拖动，可以转视角。', '双指捏合，可以拉远拉近镜头。', '点左上角的小地图，可以打开大地图传送。', '开车时左边转方向，右边踩油门。', '车卡住了，会出现“脱困”按钮。', '设置里可以把游戏安装到桌面，离线也能玩。'];
export class Touch {
  constructor(g) {
    this.g = g; g.joy = { x: 0, y: 0, run: 0 }; this.held = new Map(); this.stuck = 0; const o = this.el = document.createElement('div'); o.id = 'touch'; o.innerHTML = '<div id="stick"><i><s></s></i></div><div id="pad"></div><div id="bar"><button data-b="ride">换车</button><button data-b="radio">电台</button><button data-b="map">地图</button><button data-b="menu">菜单</button></div>'; $('#hud').after(o); this.pad = o.querySelector('#pad'); this.stick(o.querySelector('#stick')); this.look(g.dom);
    this.pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 合成事件没有真实指针 */ } this.down(b, e.pointerId); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) this.pad.addEventListener(n, e => this.up(e.pointerId));
    o.querySelector('#bar').addEventListener('click', e => { const b = e.target.dataset.b; if (b === 'menu') g.photo.on ? g.photo.stop() : g.hud.menu(true); if (b === 'map') g.key('KeyM'); if (b === 'radio') g.music.station(); if (b === 'ride') { this.clear(); g.key('KeyV'); return; } if (b) this.clear(); });
    $('#radar').addEventListener('click', () => { if (T.on) { this.clear(); g.key('KeyM'); } }); $('#prompt').addEventListener('click', () => T.on && g.key($('#prompt kbd')?.textContent === 'E' ? 'KeyE' : 'KeyF')); $('#mission').addEventListener('click', e => { const k = e.target.dataset.k; if (k) g.key(k); });
    // 有触屏的电脑：碰屏幕就切到触控，用键盘鼠标就切回来
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.set(true); else if (!coarse && e.pointerType === 'mouse') this.set(false); }, true); addEventListener('keydown', e => { if (e.isTrusted && !coarse && !/INPUT/.test(e.target.tagName)) this.set(false); }, true); addEventListener('contextmenu', e => T.on && e.preventDefault()); addEventListener('blur', () => this.clear());
    // 触屏上“按下”不算用户操作，声音要在抬手时再开一次
    addEventListener('pointerup', e => { if (document.body.dataset.s !== 'load' && !e.target.closest?.('#full,input')) this.full(); if (e.pointerType !== 'touch') return; const s = g.snd, m = g.music; if (s.c && s.c.state !== 'running') s.c.resume(); if (m.el?.src && m.st >= 0 && m.el.paused && !document.hidden) m.el.play().catch(() => {}); }, true); $('#turn button').onclick = () => document.body.classList.add('up');
  }
  set(v) { if (T.on === v) return; T.on = v; document.documentElement.classList.toggle('touch', v); this.clear(); if (this.g.missions.cur) { this.g.missions.uk = null; this.g.missions.ui(); } }
  // 手机和安装到桌面的版本默认全屏并横过来，从后台回来再点一下也会恢复；在设置里关掉过就不再打扰
  full() { const d = document, s = localStorage.full; if (s === '0' || !(T.on || app.own || s === '1') || d.fullscreenElement || !d.fullscreenEnabled || matchMedia('(display-mode: fullscreen)').matches) return; d.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => T.on && screen.orientation?.lock?.('landscape')).catch(() => {}); }
  down(b, id) { const c = b.dataset.k, k = this.g.k; navigator.vibrate?.(8); if (b.dataset.t) { k[c] = k[c] ? 0 : 1; b.classList.toggle('dn', !!k[c]); return; } this.held.set(id, b); b.classList.add('dn'); k[c] = 1; this.g.key(c); }
  up(id) { const b = this.held.get(id); if (!b) return; this.held.delete(id); b.classList.remove('dn'); if ([...this.held.values()].some(q => q.dataset.k === b.dataset.k)) return; this.g.k[b.dataset.k] = 0; if (b.dataset.k === 'KeyH') this.g.snd.hornOff(); }
  clear() { for (const id of [...this.held.keys()]) this.up(id); for (const b of this.pad.querySelectorAll('[data-t].dn')) { b.classList.remove('dn'); this.g.k[b.dataset.k] = 0; } this.end?.(); this.pts?.clear(); }
  stick(z) {
    const R = 52, J = this.g.joy, i = z.querySelector('i'), s = z.querySelector('s'); let id = null, ox = 0, oy = 0; const mv = e => { let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y), m = Math.min(1, l / R), f = l > R ? R / l : 1; x *= f; y *= f; s.style.transform = `translate(${x}px,${y}px)`; const d = m < .16 ? 0 : (m - .16) / .84 / (m * R); J.x = x * d; J.y = -y * d; J.run = m > .9 ? 1 : 0; i.classList.toggle('run', !!J.run && !this.g.driving); };
    this.end = () => { id = null; J.x = J.y = J.run = 0; s.style.transform = ''; i.style.cssText = ''; i.className = ''; }; z.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { z.setPointerCapture(id); } catch { /* 同上 */ } const b = z.getBoundingClientRect(); ox = cl(e.clientX, b.left + R + 8, b.right - R); oy = cl(e.clientY, b.top + R, b.bottom - R - 8); i.style.left = ox - b.left + 'px'; i.style.top = oy - b.top + 'px'; i.className = 'on'; mv(e); }); z.addEventListener('pointermove', e => e.pointerId === id && mv(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, e => e.pointerId === id && this.end());
  }
  look(c) {
    const P = this.pts = new Map(), g = this.g, span = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || P.size > 1) return; P.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch { /* 同上 */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, e => P.delete(e.pointerId));
    c.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q || !g.play) return; const ph = g.photo.on; if (P.size === 2) { const a = span(); q[0] = e.clientX; q[1] = e.clientY; const r = a / Math.max(20, span()); if (ph) g.photo.fov = cl(g.photo.fov * r, 18, 78); else g.rig.zoom = cl(g.rig.zoom * r, .65, 1.9); return; } const s = g.sens * (ph ? g.photo.fov / 60 : 1) * .0052; g.yaw = ang(g.yaw - (e.clientX - q[0]) * s); g.pit = cl(g.pit + (e.clientY - q[1]) * s * .8, ph ? -1.1 : -.3, ph ? .7 : 1.05); g.idle = 0; q[0] = e.clientX; q[1] = e.clientY; });
  }
  update(dt) {
    if (!T.on) return; const g = this.g, m = g.photo.on ? 'photo' : g.tour.on || (g.driving ? g.car.S.bd ? g.car.type : 'drive' : g.p.swim ? 'swim' : 'walk'); if (m !== this.m) { this.clear(); this.m = m; this.el.dataset.m = document.body.dataset.m = m; this.pad.innerHTML = SET[m].map(([k, n, p, t]) => `<button class="${p}" data-k="${k}"${t ? ' data-t="1"' : ''}>${n}</button>`).join(''); this.stuck = 0; this.free = 0; }
    // 踩着油门却不动，说明卡住了，给一个“脱困”
    if (m === 'drive' || m === 'skate') { this.stuck = (g.k.KeyW || g.k.KeyS || m === 'skate' && Math.abs(g.joy.y) > .5) && Math.abs(g.car.sp) < 1.2 ? this.stuck + dt : 0; if (this.stuck > 1.6) this.free = 7; this.free -= dt; this.pad.querySelector('.r4').classList.toggle('hid', !(this.free > 0)); }
    if (m === 'balloon') this.pad.querySelector('.r4').classList.toggle('hid', g.tour.air.y - g.tour.floor() > 1.2);
  }
}
