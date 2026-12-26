// 操作页：电脑上画一张键盘，用到的键亮起来；手机上列出按钮。五种方式共用一套通用键
import { T } from './touch.js';
const ROWS = [[['Escape', 'Esc', 1.35], 'QWERTYUIOP'], [['', '', 1.7], 'ASDFGHJKL', ['', '', .65]], [['ShiftLeft', 'Shift', 2.15], 'ZXCVBNM', ['', '', 2.2]], [['', '', 2.15], ['Space', '空格', 6.6], ['', '', 2.6]]];
const ALL = { Escape: '菜单', KeyM: '地图', KeyN: '换台', KeyJ: '下一首', KeyK: '换天气', KeyT: '快进', KeyR: '回路上', KeyG: '直达', KeyX: '放弃' };
// m 移动，a 动作；n 是提示；t 是手机按钮
const HELP = [
  { n: '步行', m: { KeyW: '前进', KeyS: '后退', KeyA: '向左', KeyD: '向右', ShiftLeft: '奔跑' }, a: { Space: '跳', KeyF: '上车', KeyV: '选车', KeyE: '接任务', KeyP: '拍照' }, s: [['选车', 'V 打开选车条，只列这里能用的；滚轮挑，再按 V 确定。'], ['接任务', '走进光圈按 E，或者从任务页直接开始。'], ['拍照', 'P 举起相机，C 换自拍和风景，空格按快门。']], t: [['摇杆', '走路，推到底奔跑'], ['跳', '跳上台子和花坛'], ['选车', '只列这里能用的，点一下就来'], ['拍照', '举起相机，双指变焦'], ['红色提示', '上车、接任务时点它']] },
  { n: '驾驶', m: { KeyW: '油门', KeyS: '刹车', KeyA: '左转', KeyD: '右转', ShiftLeft: '冲刺' }, a: { Space: '手刹', KeyF: '下车', KeyC: '换视角', KeyV: '换车', KeyH: '喇叭' }, s: [['冲刺', '漂移和腾空会攒能量，按住 Shift 用掉。'], ['倒车', '停稳后继续按 S。'], ['换车', '按 V 直接换，不用下车。']], t: [['摇杆', '左右转方向'], ['油门', '按住加速'], ['刹车', '停稳后继续按会倒车'], ['手刹', '急转弯时用'], ['冲刺', '漂移和腾空攒能量'], ['喇叭', '按住长鸣'], ['视角', '车外、引擎盖、车内'], ['换车', '在右上角，不用下车'], ['脱困', '车卡住时才会出现']] },
  { n: '滑板', m: { KeyW: '蹬地', KeyS: '横滑', KeyA: '左转', KeyD: '右转', ShiftLeft: '冲刺' }, a: { Space: '翻板跳', KeyF: '下板', KeyC: '换视角' }, s: [['翻板', '空格起跳，在空中按 A、D 转体。'], ['横滑', '速度快时按住 S，急停也会攒冲刺。'], ['比赛', '掉出赛道按 R 回去。']], t: [['摇杆', '前推蹬地，左右转弯'], ['跳', '翻板，空中推左右转体'], ['横滑', '急停，也会攒冲刺'], ['冲刺', '做动作攒满再按'], ['下板', '收板走路'], ['视角', '换远近']] },
  { n: '踏浪水翼', m: { KeyW: '泵浪', KeyS: '减速', KeyA: '左压弯', KeyD: '右压弯', ShiftLeft: '冲刺' }, a: { Space: '跃起', KeyF: '下水', KeyC: '换视角' }, s: [['下水', '先到江边或湖边，按 V 就能看到水翼。'], ['起飞', '按住 W 泵浪，快起来就会离开水面。'], ['压弯', '左右压弯和跳跃都会攒冲刺。']], t: [['摇杆', '前推泵浪，左右压弯'], ['跳', '跃出水面'], ['减速', '慢慢落回水面'], ['冲刺', '压弯和跳跃攒能量'], ['下水', '离开水翼'], ['视角', '换远近']] },
  { n: '沅芷剑', m: { KeyW: '前进', KeyS: '减速', KeyA: '左转', KeyD: '右转', ShiftLeft: '疾行' }, a: { Space: '上升', KeyQ: '下降', KeyF: '收剑', KeyC: '换视角' }, s: [['升降', '空格上升，Q 下降，松开就停在这个高度。'], ['疾行', '按住 Shift，剑影会展开。'], ['收剑', '按 F，在半空会先落到地面。']], t: [['摇杆', '前推飞行，左右转弯'], ['上升', '按住升高'], ['下降', '按住降低'], ['疾行', '剑影展开，飞得更快'], ['收剑', '半空会先落到地面'], ['视角', '换远近']] },
];
const TAP = [['小地图', '打开大地图，可以传送'], ['电台', '换台，最后一档是关闭'], ['空白处', '拖动转视角，双指调远近']];
export class Help {
  constructor(g) {
    this.i = 0; const s = document.querySelector('#hsub'); s.innerHTML = HELP.map((h, i) => `<button data-i="${i}">${h.n}</button>`).join('');
    s.onclick = e => { const i = e.target.dataset.i; if (i) { g.snd.ui('move'); this.i = +i; this.draw(); } };
  }
  // 打开时先翻到正在用的那种方式
  open(k) { this.i = Math.max(0, ['', 'car', 'skate', 'foil', 'sword'].indexOf(k)); this.draw(); }
  draw() {
    const h = HELP[this.i]; document.querySelectorAll('#hsub button').forEach((b, i) => b.classList.toggle('on', i === this.i)); const el = document.querySelector('#help');
    if (T.on) { el.innerHTML = `<ul class="taps">${[...h.t.map(q => ['', ...q]), ...TAP.map(q => ['c', ...q])].map(([c, a, b]) => `<li class="${c}"><i>${a}</i>${b}</li>`).join('')}</ul>`; return; }
    const key = (c, n, w) => { const l = h.m[c] || h.a[c] || ALL[c], k = !n ? 'gap' : h.m[c] ? 'mv' : h.a[c] ? 'ac' : ALL[c] ? 'al' : 'no'; return `<div class="${k}" style="flex:${w} 1 0">${n}${l ? `<b>${l}</b>` : ''}</div>`; };
    el.innerHTML = `<div class="desk"><div class="kbd">${ROWS.map(r => `<div>${r.map(q => typeof q === 'string' ? [...q].map(c => key('Key' + c, c, 1)).join('') : key(...q)).join('')}</div>`).join('')}</div><div class="mouse"><i></i><p><b>移动</b>转视角</p><p><b>滚轮</b>调远近</p></div></div><dl class="tips">${h.s.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  }
}
