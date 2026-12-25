// 音效全部由 WebAudio 合成。发动机：逐缸点火脉冲叠加排气共振，做成三段首尾相接的循环，按转速变速并交叉淡化
const TAU = Math.PI * 2, R = Math.random, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// cy 气缸数；idle/red 怠速与红线转速；g 各挡拉到红线时的车速（占极速的比例，末挡大于 1，永远不会顶到断油）；body 排气共振 [频率, 衰减, 强度]；nz 进气噪声
const ENG = {
  sedan: { cy: 4, idle: 820, red: 6400, g: [.2, .35, .54, .76, 1.14], body: [[88, 34, 1], [176, 55, .7], [410, 120, .3], [980, 260, .12]], nz: .1, v: 1 },
  suv: { cy: 6, idle: 720, red: 5800, g: [.19, .33, .5, .72, 1.14], body: [[74, 30, 1], [150, 46, .75], [340, 100, .3], [820, 240, .1]], nz: .1, v: 1.05 },
  van: { cy: 4, idle: 780, red: 5000, g: [.21, .37, .57, .8, 1.14], body: [[82, 34, 1], [240, 70, .6], [620, 170, .26]], nz: .18, v: 1 },
  truck: { cy: 6, idle: 580, red: 2700, g: [.13, .22, .34, .5, .72, 1.14], body: [[52, 24, 1], [118, 38, .8], [300, 90, .4], [1500, 420, .16]], nz: .3, v: 1.25 },
  super: { cy: 10, idle: 1050, red: 8600, g: [.24, .38, .53, .69, .87, 1.12], body: [[120, 42, .8], [265, 60, 1], [610, 120, .7], [1450, 260, .34]], nz: .12, v: 1.15 },
  scooter: { el: 1, idle: 0, red: 6000, g: [1.12], v: .55 },
  bicycle: { el: 1, bk: 1, idle: 0, red: 6000, g: [1.12], v: .3 },
}; ENG.taxi = ENG.sedan;
// 自动变速箱：升降挡阈值分开（不会在临界车速来回跳），换挡有间隔，转速平滑跟随
export class Box {
  constructor() { this.g = 0; this.rpm = 0; this.ld = 0; this.wait = 0; this.cut = 0; this.e = null; }
  step(dt, type, vmax, sp, th) {
    const e = ENG[type], v = Math.abs(sp) / vmax, T = e.g; if (this.e !== e) { this.e = e; this.rpm = e.idle; this.wait = 0; this.g = 0; while (this.g < T.length - 1 && v / T[this.g] > .7) this.g++; } this.wait = Math.max(0, this.wait - dt); this.cut = Math.max(0, this.cut - dt); this.ld += ((this.cut ? .12 : th) - this.ld) * Math.min(1, dt * 9); const r = v / T[this.g]; this.up = 0;
    if (!this.wait) { if (r > .66 + .27 * th && this.g < T.length - 1 && sp > 0) { this.g++; this.wait = .6; this.cut = .17; this.up = 1; } else if (this.g && r < .25 + .13 * th) { this.g--; this.wait = .45; } }
    const to = Math.max(e.idle + th * (e.red - e.idle) * .24 * cl(1 - v / (T[0] * .6)), e.red * v / T[this.g]); this.rpm += (Math.min(to, e.red) - this.rpm) * Math.min(1, dt * (this.cut ? 15 : 9)); this.k = this.rpm / e.red; this.n = sp < -.4 ? 'R' : e.el ? 'D' : Math.abs(sp) < .4 && !th ? 'N' : this.g + 1; return this;
  }
}
const loops = {};
function engineLoops(c, type) { // 三段循环：低、中、高转速
  const e = ENG[type]; if (loops[type]) return loops[type]; const sr = c.sampleRate, C = e.el ? [1200, 3600] : [e.idle * 1.35, e.red * .42, e.red * .82];
  return loops[type] = C.map(rpm => {
    const cyc = 120 / rpm, n = Math.max(8, Math.round(1.5 / cyc)), N = Math.round(n * cyc * sr), b = c.createBuffer(1, N, sr), d = b.getChannelData(0);
    if (e.bk) { for (let k = 0; k < n * 2; k++) for (let i = 0, o = k * N / n / 2 | 0; i < 260 && i + o < N; i++) d[i + o] += (R() * 2 - 1) * Math.exp(-i / 26) * (.7 + .3 * R()); } // 链条和飞轮的嗒嗒声
    else if (e.el) { for (let i = 0; i < N; i++) { const p = i / N * n * TAU; d[i] = .5 * Math.sin(p * 8) + .22 * Math.sin(p * 16 + .4) + .12 * Math.sin(p * 24) + .3 * Math.sin(p * 2) + .05 * Math.sin(p * 48); } }
    else { const L = Math.min(N, sr * .1 | 0), ir = new Float32Array(L), w = 1 + rpm / e.red * .8; for (const [f, k, a] of e.body) for (let i = 0; i < L; i++) { const t = i / sr; ir[i] += a * Math.sin(TAU * f * t) * Math.exp(-k * w * t); } const A = Array.from({ length: e.cy }, () => .8 + R() * .4), F = n * e.cy; for (let i = 0; i < F; i++) { const at = Math.round((i + (R() - .5) * .05) / F * N + N) % N, g = A[i % e.cy] * (.93 + R() * .14); for (let j = 0; j < L; j++) d[(at + j) % N] += g * (ir[j] + (R() * 2 - 1) * e.nz * Math.exp(-j / sr * 170)); } }
    let q = 0, m = 0; for (let i = 0; i < N; i++) m += d[i]; m /= N; for (let i = 0; i < N; i++) { d[i] -= m; q += d[i] * d[i]; } q = .26 / Math.sqrt(q / N); for (let i = 0; i < N; i++) d[i] = Math.tanh(d[i] * q * 1.25); return { b, rpm };
  });
}
export class Sound {
  constructor() { this.c = null; this.vol = +(localStorage.vol ?? .8); this.box = new Box(); this.pl = {}; }
  on() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const c = this.c = new AudioContext(), cp = c.createDynamicsCompressor(), M = this.M = c.createGain(); cp.threshold.value = -14; cp.ratio.value = 5; M.gain.value = this.vol; M.connect(cp).connect(c.destination);
    const b = this.buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; const noise = (ty, f, q) => { const n = c.createBufferSource(), x = c.createBiquadFilter(), g = c.createGain(); n.buffer = b; n.loop = true; x.type = ty; x.frequency.value = f; x.Q.value = q; g.gain.value = 0; n.connect(x).connect(g).connect(M); n.start(0, R() * 2); return { g: g.gain, f: x.frequency }; };
    this.rn = noise('highpass', 3200, .3); this.rl = noise('lowpass', 620, .3); this.wi = noise('bandpass', 380, .8); this.wind = noise('lowpass', 420, .3); this.road = noise('lowpass', 140, .6); this.tyre = noise('bandpass', 1150, 7); this.tyre2 = noise('bandpass', 1720, 9); this.scr = noise('bandpass', 2600, 1.4); this.wind.g.value = .01;
    this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 600; this.eg = c.createGain(); this.eg.gain.value = 0; this.ef.connect(this.eg).connect(M); this.metal = [0, 1, 2].map(() => this.mkMetal()); this.glass = this.mkGlass(); document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume());
  }
  volume(v) { this.vol = v; localStorage.vol = v; if (this.M) this.M.gain.value = v; }
  use(type) { if (this.ty === type) return; this.ty = type; const c = this.c; for (const l of this.ls || []) { l.g.gain.setTargetAtTime(0, c.currentTime, .04); l.s.stop(c.currentTime + .3); } this.ls = engineLoops(c, type).map(o => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = o.b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.ef); s.start(); return { s, g, rpm: o.rpm }; }); }
  // 每帧更新行驶声；v 为空表示没在开车
  drive(dt, v, th, slip = 0, scrape = 0) {
    const b = v ? this.box.step(dt, v.type, v.S.vmax, v.sp, th) : null; if (!this.c) return; const t = this.c.currentTime, set = (p, x, k = .05) => p.setTargetAtTime(x, t, k); if (!v) { set(this.eg.gain, 0, .1); set(this.wind.g, .01, .2); for (const n of [this.road, this.tyre, this.tyre2, this.scr]) set(n.g, 0, .06); return; }
    this.use(v.type); const e = b.e, r = Math.max(60, b.rpm), L = this.ls, x = Math.log(r), w = L.map((l, i) => { const m = Math.log(l.rpm), a = i ? Math.log(L[i - 1].rpm) : -1e3, z = i + 1 < L.length ? Math.log(L[i + 1].rpm) : 1e3; return x <= m ? i ? cl((x - a) / (m - a)) : 1 : i + 1 < L.length ? cl((z - x) / (z - m)) : 1; });
    L.forEach((l, i) => { set(l.s.playbackRate, r / l.rpm, .025); set(l.g.gain, Math.sin(w[i] * Math.PI / 2), .03); }); const sp = Math.abs(v.sp), k = b.k, hurt = v.dmg > 60 ? .82 + .18 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1; set(this.ef.frequency, e.el ? 5200 : 380 + b.ld * 1500 + k * k * 3400, .06); set(this.eg.gain, e.v * hurt * (e.el ? .09 * Math.min(1, sp / 5) * (.4 + .6 * b.ld) : .13 + .13 * b.ld + .1 * k), .05);
    set(this.wind.g, .01 + Math.min(.16, sp * sp * .00013), .15); set(this.wind.f, 380 + sp * 22, .2); set(this.road.g, Math.min(.2, sp * .008), .12); set(this.tyre.g, cl(slip * .1, 0, .3), .05); set(this.tyre2.g, cl(slip * .06, 0, .18), .05); set(this.tyre.f, 1050 + sp * 9 + R() * 40, .06); set(this.scr.g, scrape * .22, .03);
  }
  env(b, v, rate = 1, w = 0) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(this.M); s.start(c.currentTime + w); }
  mk(sec, f) { const c = this.c, n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate); f(b.getChannelData(0), c.sampleRate, n); return b; }
  mkMetal() { return this.mk(1.3, (d, sr, n) => { const hits = [[0, 1], ...Array.from({ length: 5 }, () => [.05 + R() * .5, .1 + R() * .3])], ms = Array.from({ length: 13 }, () => [140 + R() * R() * 3600, 7 + R() * 16, .3 + R() * .7, R() * 6]); let lp = 0; for (const [at, a] of hits) { const o = at * sr | 0; for (let i = 0; i + o < n; i++) { const t = i / sr; if (t > .7) break; let x = 0; for (const [f, k, g, p] of ms) x += g * Math.sin(TAU * f * t + p) * Math.exp(-k * t); lp += ((R() * 2 - 1) - lp) * .5; d[i + o] += a * (x * .09 * Math.min(1, t * 900) + lp * 1.3 * Math.exp(-t * 19)); } } for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.5); }); }
  mkGlass() { return this.mk(1.1, (d, sr, n) => { for (let q = 0; q < 46; q++) { const o = (.02 + R() * R() * .75) * sr | 0, f = 2600 + R() * 6200, k = 45 + R() * 110, a = .05 + R() * .16; for (let i = 0; i + o < n && i < sr * .09; i++) d[i + o] += a * Math.sin(TAU * f * i / sr) * Math.exp(-k * i / sr); } for (let i = 0; i < sr * .12; i++) d[i] += (R() * 2 - 1) * .3 * Math.exp(-i / sr * 42); }); }
  crash(k) { if (!this.c) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(36, t + .3); g.gain.setValueAtTime(.35 + k * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(g).connect(this.M); o.start(t); o.stop(t + .45); this.env(this.metal[R() * 3 | 0], .18 + k * .75, 1.25 - k * .4 + R() * .15); if (k > .38) this.env(this.glass, .25 + k * .55, .9 + R() * .25, .03); }
  tone(f, d, v = .12, ty = 'sine', w = 0) { if (!this.c) return; const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + w; o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.M); o.start(t); o.stop(t + d); }
  // 拨弦音色（古筝），用作界面和任务提示音
  pluck(f, v = .3, w = 0) { if (!this.c) return; this.env(this.pl[f] ||= this.mk(1.2, (d, sr, n) => { const P = Math.round(sr / f), q = Float32Array.from({ length: P }, () => R() * 2 - 1); let j = 0; for (let i = 0; i < n; i++) { const a = q[j], b = q[(j + 1) % P]; d[i] = a * (1 - i / n); q[j] = (a * .55 + b * .45) * .996; j = (j + 1) % P; } }), v, 1, w); }
  ui(k) { ({ move: () => this.pluck(880, .07), ok: () => { this.pluck(587, .2); this.pluck(880, .16, .07); }, back: () => this.pluck(440, .14) })[k]?.(); }
  chime(ok) { (ok ? [587, 740, 880, 1175] : [440, 392, 294]).forEach((f, i) => this.pluck(f, .34, i * .11)); }
  horn(v = 1) { for (const f of this.ty === 'truck' ? [196, 247] : this.ty === 'bicycle' ? [2093, 2637] : this.ty === 'scooter' ? [620] : [392, 494]) this.tone(f, .45, .07 * v, 'square'); }
  // 雨声、风声、雷声；在车里时雨声变闷
  weather(r, w, car) { if (!this.c || !this.rn) return; const t = this.c.currentTime; this.rn.g.setTargetAtTime(r * (car ? .035 : .075), t, .4); this.rl.g.setTargetAtTime(r * (car ? .2 : .1), t, .4); this.wi.g.setTargetAtTime(Math.max(0, w) * .16 * (1 + .5 * Math.sin(t * .7) * Math.sin(t * .23)), t, .5); }
  // 远处烟花炸开：闷响加一串噼啪
  bang(k) { if (!this.c || k < .02) return; this.bn ||= this.mk(1.6, (d, sr, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += ((R() * 2 - 1) - a) * .09; d[i] = a * 2.6 * Math.exp(-t * 7) + (R() < .004 * Math.exp(-t * 2) ? (R() * 2 - 1) * .5 : 0) * (t > .12 ? 1 : 0); } }); this.env(this.bn, k * .5, .85 + R() * .3); }
  thunder(k) { if (!this.c || k < .02) return; this.thu ||= this.mk(4.6, (d, sr, n) => { let a = 0, b = 0; const H = Array.from({ length: 6 }, (_, i) => [i ? .1 + R() * 2.2 : 0, i ? .25 + R() * .5 : 1, 1.4 + R() * 2.5]); for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const [o, g, q] of H) if (t > o) e += g * Math.min(1, (t - o) * 30) * Math.exp(-(t - o) * q); a += ((R() * 2 - 1) - a) * (.02 + .1 * Math.exp(-t * 4)); b += (a - b) * .5; d[i] = Math.tanh(b * e * 9) * Math.min(1, 4.6 - t); } }); this.env(this.thu, .25 + k * .75, .75 + R() * .4); }
  splash(k) { if (!this.c) return; this.env(this.spl ||= this.mk(1.1, (d, sr, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += ((R() * 2 - 1) - a) * (.12 + .3 * Math.exp(-t * 7)); b += (a - b) * .02; d[i] = (a - b) * 1.9 * Math.min(1, t * 60) * Math.exp(-t * 4.6) * (1 + .5 * Math.sin(t * 60 + Math.sin(t * 23) * 3)); } }), .05 + k * .6, 1.25 - k * .4 + R() * .2); }
  shutter() { if (!this.c) return; this.env(this.sht ||= this.mk(.22, (d, sr, n) => { for (const [at, a, k, f] of [[0, 1, 260, 2100], [.012, .5, 120, 900], [.085, .8, 240, 1700], [.1, .45, 110, 700]]) for (let i = 0, o = at * sr | 0; i + o < n; i++) { const t = i / sr; d[i + o] += a * ((R() * 2 - 1) * .6 + Math.sin(TAU * f * t) * .5) * Math.exp(-t * k); } }), .5); }
  thud(v) { this.crash(cl(v * .03)); }
}
