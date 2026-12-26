// 选车条：按 V 打开，只列这个地方用得上的载具。滚轮、方向键或 B 挑选，数字键直选，再按 V 确定
import { KINDS } from '../game/game.js';
import { SPEC } from '../game/models.js';
import { asset } from '../asset.js';
import { T } from './touch.js';
export const WORD = { sedan: '满街都是它，哪里都停得下', taxi: '去高铁站接客就开它', suv: '底盘高，路边台子直接上', van: '方头方脑，街坊拉货都用它', truck: '装得多，转弯要早点减速', super: '上了大桥再踩到底', scooter: '小巷子里比谁都快', bicycle: '入夜以后，轮圈会拖出一道光', skate: '翻板、横滑，攒满就冲', foil: '离开水面，就只剩风声', sword: '沅有芷兮，踏剑看全城' };
const GROUP = [['汽车', ['sedan', 'taxi', 'suv', 'van', 'truck', 'super']], ['两轮', ['scooter', 'bicycle']], ['板与剑', ['skate', 'foil', 'sword']]];
export class Ride {
  constructor(g) {
    this.g = g; this.on = false; this.L = []; this.i = 0; const e = this.el = document.createElement('div'); e.id = 'ride'; document.querySelector('#hud').append(e);
    e.addEventListener('click', q => { const b = q.target.closest('button'); if (!b || !this.on) return; this.i = this.L.indexOf(b.dataset.k); this.ok(); });
    addEventListener('wheel', q => { if (!this.on) return; q.stopImmediatePropagation(); this.move(q.deltaY > 0 ? 1 : -1); }, { capture: true, passive: true });
  }
  open() {
    const g = this.g; if (g.race.on || g.tour.on || g.missions.cur && g.driving) return g.toast('任务做完或放弃后才能换'); const L = g.fits(); if (g.driving && L.length < 2) return g.toast(g.car.type === 'foil' ? '先靠岸再换别的' : '这里没有别的可换'); if (!L.length) return g.toast('这里叫不到车，走到路边或空地再试');
    this.L = GROUP.flatMap(q => q[1]).filter(t => L.includes(t)); const cur = g.driving ? g.car.type : KINDS[g.kind]; this.i = Math.max(0, this.L.indexOf(cur)); let n = 0;
    this.el.innerHTML = `<div class="gs">${GROUP.map(([name, k]) => [name, k.filter(t => L.includes(t))]).filter(q => q[1].length).map(([name, k]) => `<section style="--n:${k.length}"><h4>${name}</h4>${k.map(t => `<button data-k="${t}"${g.driving && t === cur ? ' class="use"' : ''}><img src="${asset('ui/v_' + t + '.jpg')}" alt=""><b>${SPEC[t].name}</b>${++n < 11 ? `<i>${n % 10}</i>` : ''}</button>`).join('')}</section>`).join('')}</div><p></p>${T.on ? '' : '<div class="ks"><span><kbd>滚轮</kbd>挑选</span><span><kbd>1</kbd>直选</span><span><kbd>V</kbd>确定</span><span><kbd>X</kbd>取消</span></div>'}`;
    this.on = true; this.el.classList.add('on'); document.body.dataset.ride = 1; g.snd.ui('move'); this.draw();
  }
  draw() { const t = this.L[this.i]; for (const b of this.el.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === t); this.el.querySelector('p').textContent = WORD[t]; this.t = performance.now(); if (T.on) this.el.querySelector('button.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  move(d) { this.i = (this.i + d + this.L.length) % this.L.length; this.g.snd.ui('move'); this.draw(); }
  close() { if (!this.on) return; this.on = false; this.el.classList.remove('on'); delete document.body.dataset.ride; }
  ok() { const g = this.g, t = this.L[this.i]; this.close(); if (g.driving && g.car.type === t) return; g.snd.ui('ok'); g.driving ? g.swap(t) : g.summon(t); }
  // 打开时按键先到这里，返回 true 表示已处理；走路和方向键 WASD 不拦
  key(c) {
    if (!this.on) return false; const d = /^(?:Digit|Numpad)(\d)$/.exec(c); if (d) { const i = (+d[1] + 9) % 10; if (i < this.L.length) { this.i = i; this.ok(); } return true; }
    if (c === 'KeyV' && T.on || c === 'KeyX' || c === 'Escape') { this.g.snd.ui('back'); this.close(); return true; } if (c === 'KeyV' || c === 'Enter' || c === 'KeyF') { this.ok(); return true; }
    if (c === 'ArrowRight' || c === 'KeyB' || c === 'KeyE') { this.move(1); return true; } if (c === 'ArrowLeft' || c === 'KeyQ') { this.move(-1); return true; } if (/^Key[MPEGCRNJKT]$/.test(c)) this.close(); return false;
  }
  update() { if (!this.on) return; const g = this.g; if (!g.play || g.photo.on || g.map.open || g.race.on || g.tour.on || performance.now() - this.t > 8000) return this.close(); if (g.driving) g.slow = Math.max(g.slow, .2); }
}
