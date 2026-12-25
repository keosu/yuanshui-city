import { PLACES } from '../world/places.js';
import { VIEWS } from '../game/camera.js';
import { Menu, stars } from './menu.js';
import { say } from './touch.js';
const $ = s => document.querySelector(s), hm = h => `${String(h | 0).padStart(2, '0')}:${String(h % 1 * 60 | 0).padStart(2, '0')}`;
export class Hud {
  constructor(g) { this.g = g; this.t = this.n = this.f = this.ka = 0; this.m = new Menu(g); this.rv = $('#dash .rv'); this.sb = $('#dash b'); this.gb = $('#dash strong'); this.hv = $('#dash u i'); this.hu = $('#hurt'); }
  title() { this.m.title(); }
  menu(v) { v ? this.m.show() : this.m.hide(); }
  toast(t) { const e = $('#toast'); e.textContent = say(t); e.classList.toggle('on', !!t); clearTimeout(this.to); this.to = setTimeout(() => e.classList.remove('on'), 3200); }
  hurt(k) { const e = this.hu; e.style.transition = 'none'; e.style.opacity = Math.min(1, .15 + k * 1.1); void e.offsetWidth; e.style.transition = `opacity ${.5 + k}s`; e.style.opacity = 0; }
  flash(k) { const e = $('#flash'); e.style.transition = 'none'; e.style.opacity = k * .85; void e.offsetWidth; e.style.transition = 'opacity .5s'; e.style.opacity = 0; }
  // 测速和拍照的成绩卡
  card(t, big, sub, n, cv) { const e = $('#score'); e.innerHTML = `${cv ? '<img alt="">' : ''}<div><h3>${t}</h3>${big ? `<b>${big}</b>` : ''}<p>${sub}</p>${big ? stars(n) : ''}</div>`; if (cv) e.querySelector('img').src = cv.toDataURL('image/jpeg', .7); e.classList.add('on'); clearTimeout(this.co); this.co = setTimeout(() => e.classList.remove('on'), 3600); }
  // 任务结算横幅
  result(r) { const e = $('#result'); e.className = r.ok ? 'on ok' : 'on'; e.innerHTML = `<h2>${r.ok ? '任务完成' : '任务失败'}</h2><p>${r.name}</p>${r.ok ? `${stars(r.star)}<dl><dt>${r.unit || '得分'}</dt><dd>${r.score}</dd><dt>用时</dt><dd>${r.t.toFixed(0)} 秒</dd><dt>最高分</dt><dd>${r.best}</dd></dl>${r.rec ? '<em>新纪录</em>' : ''}` : `<p class="why">${r.why}</p>`}`; clearTimeout(this.ro); this.ro = setTimeout(() => e.className = '', 5200); }
  hint(L) { return L.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''); }
  update(dt) {
    const g = this.g, q = g.pos; if (g.photo.on) { this.t = this.f = 0; return; } this.t += dt; this.f++; if (!g.play) return; if (++this.n % 2 === 0) g.map.mini(q, g.yaw); if (g.driving) { const b = g.snd.box, s = String(Math.round(Math.abs(g.car.sp) * 3.6)); if (s !== this.s0) this.sb.textContent = this.s0 = s; if (b.n !== this.g0) this.gb.textContent = this.g0 = b.n; const k = Math.min(1, b.k || 0); this.rv.style.strokeDashoffset = (100 - k * 100).toFixed(1); this.rv.classList.toggle('hot', k > .86); } if ((this.ka += dt) > 14 && !this.kh) { this.kh = 1; $('#keys').classList.add('off'); } if (this.t < .3) return; $('#fps').textContent = Math.round(this.f / this.t) + ' fps'; this.t = this.f = 0; $('#clock').innerHTML = `<small>${g.weather.label}</small>${hm(g.sky.hour)}`;
    $('#dash').classList.toggle('on', g.driving); if (g.driving) { const h = 100 - g.car.dmg; $('#dash em').textContent = `${g.car.S.name} · ${VIEWS[g.rig.view]}`; this.hv.style.width = h + '%'; this.hv.className = h < 25 ? 'bad' : h < 60 ? 'mid' : ''; } $('#road').textContent = g.world.roadAt(q.x, q.z, 6, q.y + 2)?.e.r.name || '';
    let b = null, d = 190; for (const s of [...PLACES, ...g.map.sch]) { const e = Math.hypot(s.x - q.x, s.z - q.z) * (s.id === 'wulingge' ? .55 : 1); if (e < (s.hr || (s.sch ? 110 : 190)) && (e < d || s.hr && !b) || s.id === 'hejie' && !b && e < 480) { d = e; b = s; } } const nm = b?.name || '常德', w = $('#where'); if (nm !== this.nm) { this.nm = nm; $('#place').textContent = nm; w.classList.remove('new'); void w.offsetWidth; w.classList.add('new'); }
    const m = g.missions.near(q), c = g.car, on = !g.driving && c && Math.hypot(c.x - q.x, c.z - q.z) < c.S.L / 2 + 2.4, t = m ? ['E', `接任务：${m.name}`] : on ? ['F', `上车（${c.S.name}）`] : null, e = $('#prompt'), h = t ? `<kbd>${t[0]}</kbd>${t[1]}` : ''; if (h !== this.ph) { this.ph = h; if (t) e.innerHTML = h; e.classList.toggle('on', !!t); }
    const k = g.tour.on || (g.driving ? 'd' : 'w'); if (k !== this.kk) { this.kk = k; this.ka = this.kh = 0; $('#keys').classList.remove('off'); $('#keys').innerHTML = this.hint(k === 'boat' ? [['C', '视角'], ['Shift', '快进'], ['WASD', '在船上走动'], ['P', '拍照'], ['F', '靠岸下船'], ['N', '换电台'], ['Esc', '菜单']] : k === 'balloon' ? [['C', '视角'], ['Shift', '快进'], ['空格', '上升'], ['Q', '下降'], ['WASD', '自己飞'], ['G', '回航线'], ['P', '拍照'], ['Esc', '菜单']] : k === 'd' ? [['C', '视角'], ['空格', '手刹'], ['F', '下车'], ['H', '喇叭'], ['N', '换电台'], ['M', '地图'], ['Esc', '菜单']] : [['Shift', '奔跑'], ['V', '叫车'], ['B', '换车型'], ['P', '拍照'], ['N', '换电台'], ['M', '地图与传送'], ['Esc', '菜单']]); }
  }
}
