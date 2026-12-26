import { asset } from '../asset.js';
// 车载电台。《马桑树儿搭灯台》（桑植传统民歌，自编配器）和《沅水船歌》（原创）由 tools/folk.mjs 合成；其余为 Kevin MacLeod 作品（incompetech.com），CC BY 4.0，已转为 AAC
export const STATIONS = [
  { name: '沅澧国风', img: 'm_balloon', tag: '湘西北民歌和民乐，适合白天慢慢逛', list: [['shenyang', 'Shenyang'], ['masangshu', '马桑树儿搭灯台'], ['guzheng', 'Guzheng City'], ['chuange', '沅水船歌']] },
  { name: '穿紫河夜色', img: 'm_cruise', tag: '慢拍电子，适合夜里看灯', list: [['ethernight', 'Ethernight Club'], ['chillwave', 'Chill Wave']] },
  { name: '环湖夜驰', img: 'm_lake', tag: '合成器快歌，适合踩油门', list: [['newerwave', 'Newer Wave'], ['braindance', 'Brain Dance'], ['voltaic', 'Voltaic']] },
];
export class Music {
  constructor(snd) { this.s = snd; this.st = +(localStorage.st ?? 0); if (!(this.st >= -1 && this.st < STATIONS.length)) this.st = 0; this.tr = 0; this.vol = +(localStorage.mvol ?? .55); this.cb = []; }
  // 必须在用户点击之后调用
  on() { if (!this.s.c) return; if (this.el) { if (this.el.paused && this.st >= 0 && !document.hidden) this.el.play().catch(() => {}); return; } const c = this.s.c; this.el = new Audio(); this.el.preload = 'none'; this.g = c.createGain(); this.g.gain.value = 0; c.createMediaElementSource(this.el).connect(this.g).connect(c.destination); this.el.addEventListener('ended', () => this.next()); this.el.addEventListener('error', () => { this.bad = 1; this.tell(); }); document.addEventListener('visibilitychange', () => { if (this.st < 0) return; document.hidden ? this.el.pause() : this.el.play().catch(() => {}); }); this.play(1); }
  get now() { const s = STATIONS[this.st]; return s ? { station: s.name, title: s.list[this.tr][1] } : null; }
  tell() { for (const f of this.cb) f(this.now); }
  play(first) { if (!this.el) return this.tell(); const c = this.s.c, t = c.currentTime, n = ++this.id || (this.id = 1); this.bad = 0; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, .07); this.tell(); setTimeout(() => { if (n !== this.id) return; if (this.st < 0) return this.el.pause(); this.el.src = asset(`music/${STATIONS[this.st].list[this.tr][0]}.m4a`); this.el.play().catch(() => {}); this.g.gain.setTargetAtTime(this.vol, this.s.c.currentTime, first ? 1.2 : .25); }, first ? 0 : 260); }
  tune(st, tr = 0) { this.st = st; this.tr = tr; localStorage.st = st; if (this.el && st >= 0) this.s.env(this.s.buf, .035, .5 + Math.random() * .3); this.play(); }
  station() { this.tune(this.st + 1 >= STATIONS.length ? -1 : this.st + 1); }
  next(d = 1) { if (this.st < 0) return this.tune(0); const n = STATIONS[this.st].list.length; this.tr = (this.tr + d + n) % n; this.play(); }
  volume(v) { this.vol = v; localStorage.mvol = v; if (this.g && this.st >= 0) this.g.gain.setTargetAtTime(v, this.s.c.currentTime, .05); }
}
