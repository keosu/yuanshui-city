import { PLACES } from '../world/places.js';
import { KINDS } from '../game/game.js';
import { SPEC } from '../game/models.js';
import { VIEWS } from '../game/camera.js';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), COLORS = ['#8c1526', '#1f6f5c', '#33526b', '#e8c25a', '#e9eaeb', '#8d9399', '#17191c', '#c56a2c'], hm = h => `${String(h | 0).padStart(2, '0')}:${String(h % 1 * 60 | 0).padStart(2, '0')}`;
export class Hud {
  constructor(g) {
    this.g = g; this.t = this.n = this.f = 0; $('#go').onclick = () => { g.start(); g.lock(); };
    for (const b of $$('#menu [data-t]')) b.onclick = () => { const t = b.dataset.t; if (t === 'map') { g.start(); g.map.toggle(); return; } this.tab(this.cur === t ? null : t); };
    for (const b of $$('#ql button')) b.onclick = () => { g.setQ(b.dataset.q); this.sync(); }; $('#hour').oninput = e => { g.sky.hour = +e.target.value % 24; this.sync(); }; for (const b of $$('#hq [data-h]')) b.onclick = () => { g.sky.hour = +b.dataset.h; this.sync(); }; $('#flow').onclick = () => { g.flow = g.flow ? 0 : 1; this.sync(); }; $('#vol').value = g.snd.vol; $('#vol').oninput = e => g.snd.volume(+e.target.value); $('#sens').value = g.sens; $('#sens').oninput = e => { g.sens = +e.target.value; localStorage.sens = g.sens; };
    for (const k of KINDS) { const b = document.createElement('button'); b.textContent = SPEC[k].name; b.dataset.k = k; b.onclick = () => { if (g.driving) { b.blur(); return this.toast('下车后才能换车型'); } g.summon(k); this.sync(); }; $('#kinds').append(b); } for (const c of COLORS) { const b = document.createElement('button'); b.style.background = c; b.dataset.c = c; b.title = '换成这个颜色'; b.onclick = () => { g.setPaint(c); this.sync(); }; $('#paints').append(b); }
  }
  tab(t) { this.cur = t; for (const p of $$('.pane')) p.classList.toggle('on', p.id === 'p-' + t); for (const b of $$('#menu [data-t]')) b.classList.toggle('on', b.dataset.t === t); this.sync(); }
  sync() { const g = this.g, h = g.sky.hour; for (const b of $$('#ql button')) b.classList.toggle('on', b.dataset.q === g.quality); $('#hour').value = h; $('#hv').textContent = hm(h); $('#flow').textContent = g.flow ? '时间流动' : '时间暂停'; $('#flow').classList.toggle('on', !g.flow); for (const b of $$('#kinds button')) b.classList.toggle('on', b.dataset.k === g.car?.type); for (const b of $$('#paints button')) b.classList.toggle('on', b.dataset.c === g.color(g.car?.type)); }
  menu(v) { const g = this.g; $('#menu').style.display = v ? 'flex' : 'none'; $('#hud').style.visibility = v ? 'hidden' : 'visible'; $('#go').textContent = g.hi ? '继续游玩' : '开始游玩'; g.play = !v; if (v) { this.sync(); g.snd.eng(0, 0, false); } }
  toast(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = t ? 1 : 0; clearTimeout(this.to); this.to = setTimeout(() => e.style.opacity = 0, 3000); }
  hint(L) { return L.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''); }
  update(dt) {
    const g = this.g, q = g.pos; this.t += dt; this.f++; if (++this.n % 2 === 0) g.map.mini(q, g.yaw); if (g.driving) $('#dash b').textContent = Math.round(Math.abs(g.car.sp) * 3.6); if (this.t < .3) return; $('#fps').textContent = Math.round(this.f / this.t) + ' fps'; this.t = this.f = 0; $('#clock').textContent = hm(g.sky.hour);
    $('#dash').style.display = g.driving ? 'grid' : 'none'; if (g.driving) $('#dash em').textContent = `${g.car.S.name} · ${VIEWS[g.rig.view]}`; $('#road').textContent = g.world.roadAt(q.x, q.z, 6, q.y + 2)?.e.r.name || '';
    let b = null, d = 190; for (const s of [...PLACES, ...g.map.sch]) { const e = Math.hypot(s.x - q.x, s.z - q.z) * (s.id === 'wulingge' ? .55 : 1); if (e < (s.sch ? 110 : 190) && e < d || s.id === 'hejie' && !b && e < 480) { d = e; b = s; } } $('#place').textContent = b?.name || '常德';
    const m = g.missions.near(q), c = g.car, on = !g.driving && c && Math.hypot(c.x - q.x, c.z - q.z) < c.S.L / 2 + 2.4, t = m ? ['E', `接任务：${m.name}（${m.tip}）`] : on ? ['F', `上车（${c.S.name}）`] : null, e = $('#prompt'); e.style.display = t ? 'block' : 'none'; if (t) e.innerHTML = `<kbd>${t[0]}</kbd>${t[1]}`;
    const k = g.driving ? 'd' : 'w'; if (k !== this.kk) { this.kk = k; $('#keys').innerHTML = this.hint(k === 'd' ? [['C', '视角'], ['空格', '手刹'], ['F', '下车'], ['H', '喇叭'], ['M', '地图'], ['Esc', '菜单']] : [['Shift', '奔跑'], ['空格', '跳跃'], ['V', '叫车'], ['B', '换车型'], ['M', '地图与传送'], ['Esc', '菜单']]); }
  }
}
