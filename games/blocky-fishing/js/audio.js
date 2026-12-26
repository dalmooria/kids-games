'use strict';
// ───────── 합성 오디오: 지역 음악 · 보스 음악 · 효과음 · 엔진음 ─────────
const SCALES = { maj: [0, 2, 4, 5, 7, 9, 11], pent: [0, 2, 4, 7, 9], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10] };
// bpm, 으뜸음, 음계, 화음 진행, 리드 음색, 리드 밀도, 드럼(0~2), 환경음
const SONGS = {
  grass: [104, 60, 'maj', [0, 4, 5, 3], 'triangle', .62, 1, 'birds'], forest: [80, 57, 'dor', [0, 3, 0, 6], 'sine', .42, 0, 'birds'], river: [112, 62, 'maj', [0, 5, 3, 4], 'triangle', .6, 1, 'stream'],
  beach: [96, 65, 'maj', [0, 3, 0, 4], 'square', .5, 1, 'waves'], tropic: [116, 60, 'pent', [0, 3, 4, 3], 'marimba', .72, 2, 'waves'], ice: [76, 69, 'lyd', [0, 1, 0, 4], 'bell', .4, 0, 'wind'],
  deep: [84, 50, 'min', [0, 5, 3, 4], 'triangle', .4, 1, 'waves'], icesea: [72, 64, 'min', [0, 5, 2, 6], 'bell', .38, 0, 'wind'], volcano: [120, 52, 'hijaz', [0, 1, 0, 6], 'square', .5, 2, 'rumble'], abyss: [66, 49, 'phr', [0, 1, 5, 0], 'bell', .34, 0, 'rumble'],
  b_shark: [138, 40, 'phr', [0, 0, 1, 0], 'sawtooth', .5, 3, null], b_carp: [152, 50, 'pent', [0, 3, 0, 4], 'marimba', .8, 3, null], b_kraken: [128, 45, 'min', [0, 5, 6, 0], 'bell', .7, 3, 'wind'], b_dragon: [168, 47, 'hijaz', [0, 1, 0, 6], 'square', .8, 3, 'rumble'], b_whale: [116, 37, 'phr', [0, 5, 1, 0], 'sawtooth', .6, 3, 'rumble'],
};
const AU = {
  vol: { music: .6, sfx: .8 }, song: null, step: 0, next: 0,
  start() {
    if (this.c) { this.c.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { this.c = new AC(); } catch { return; }
    const c = this.c; this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); this.mus = c.createGain(); this.sfx = c.createGain(); this.mus.connect(this.out); this.sfx.connect(this.out);
    const dl = c.createDelay(1), fb = c.createGain(), dg = c.createGain(); dl.delayTime.value = .31; fb.gain.value = .32; dg.gain.value = .28; this.echo = dl; dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(this.mus);
    const len = c.sampleRate * 2, b = this.noiseB = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.amb = c.createBufferSource(); this.amb.buffer = b; this.amb.loop = true; this.ambF = c.createBiquadFilter(); this.ambG = c.createGain(); this.ambG.gain.value = 0; this.amb.connect(this.ambF); this.ambF.connect(this.ambG); this.ambG.connect(this.mus); this.amb.start();
    this.setVol(); setInterval(() => this.sched(), 70); if (this.song) this.next = c.currentTime + .1;
  },
  setVol() { if (!this.c) return; this.mus.gain.value = this.vol.music * .5; this.sfx.gain.value = this.vol.sfx * .7; },
  play(name) { if (this.song === name) return; this.song = name; this.step = 0; const r = rng([...name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0); const S = SONGS[name]; const mk = () => { let d = 7; return Array.from({ length: 16 }, (_, i) => { d = clamp(d + Math.round((r() - .5) * 5), 3, 14); return r() < S[5] + (i % 4 === 0 ? .25 : 0) ? d : null; }); }; const A = mk(), B = mk(); this.mel = [A, A.map((x, i) => i > 11 ? B[i] : x), B, A]; if (this.c) this.next = this.c.currentTime + .15; },
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  tone(f, t, dur, type, vol, dst, slide, echo) { const c = this.c; if (!c) return; const o = c.createOscillator(), g = c.createGain(); let a = .008; if (type === 'bell' || type === 'marimba') { o.type = 'sine'; const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.value = f * (type === 'bell' ? 2.76 : 4); g2.gain.setValueAtTime(vol * .4, t); g2.gain.exponentialRampToValueAtTime(.0001, t + (type === 'bell' ? .5 : .08)); o2.connect(g2); g2.connect(dst); o2.start(t); o2.stop(t + .6); if (type === 'bell') dur *= 2.4; } else o.type = type; if (type === 'square' || type === 'sawtooth') vol *= .4; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dst); if (echo) g.connect(this.echo); o.start(t); o.stop(t + dur + .05); },
  noise(t, dur, vol, freq, type = 'bandpass', dst, to) { const c = this.c; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseB; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dst || this.sfx); s.start(t, Math.random()); s.stop(t + dur + .05); },
  sched() {
    const c = this.c; if (!c || !this.song || c.state !== 'running') return; const [bpm, root, sc, ch, wave, , drum, amb] = SONGS[this.song], S = SCALES[sc], st = 60 / bpm / 2; if (this.next < c.currentTime - 1) this.next = c.currentTime + .05;
    const deg = d => root + S[((d % S.length) + S.length) % S.length] + 12 * Math.floor(d / S.length); const M = this.mus, calm = World.isNight && drum < 3 ? .6 : 1;
    while (this.next < c.currentTime + .28) {
      const t = this.next, i = this.step, bar = i >> 3, k = i & 7, cd = ch[bar % ch.length]; // 8분음표 단위
      if (k === 0 && drum < 3) for (const o of [0, 2, 4]) this.tone(this.hz(deg(cd + o)), t, st * 8.5, 'sine', .07, M);
      if (drum >= 3) { this.tone(this.hz(deg(cd) - 12), t, st * .9, 'sawtooth', .3, M); if (k % 2 === 0) this.tone(this.hz(deg(cd + (k === 4 ? 4 : 0))), t, st * .5, 'square', .16, M); } else if (k === 0 || k === 5 || (drum > 1 && k === 3)) this.tone(this.hz(deg(cd) - 12), t, st * 1.8, 'triangle', .2, M);
      if (drum < 3 && k % 2 === 1) this.tone(this.hz(deg(cd + [0, 2, 4, 2][k >> 1]) + 12), t, st * .8, wave === 'marimba' ? 'marimba' : 'sine', .045, M);
      const m = this.mel[(bar >> 1) % 4][(bar & 1) * 8 + k]; if (m != null && (bar >> 3) % 3 !== 2 | drum >= 3) this.tone(this.hz(deg(m) + (root > 58 ? 0 : 12)), t, st * 1.5, wave, .13 * calm, M, 0, true);
      if (drum) { if (k % 4 === 0) this.tone(120, t, .16, 'sine', drum > 2 ? .5 : .2, M, 42); if (k % 4 === 2 && drum > 0) this.noise(t, .1, drum > 2 ? .2 : .05, 1800, 'highpass', M); if (drum > 1) this.noise(t, .035, .04, 7000, 'highpass', M); }
      if (amb === 'birds' && !World.isNight && Math.random() < .035) { const f = 2200 + Math.random() * 1500; for (let q = 0; q < 3; q++) this.tone(f + q * 180, t + q * .11, .08, 'sine', .03, M, f * 1.3); }
      if (World.isNight && (amb === 'birds' || amb === 'stream') && k % 4 < 2 && Math.random() < .4) this.tone(4300, t, .05, 'sine', .012, M);
      this.step++; this.next += st;
    }
    const n = c.currentTime, w = .5 + .5 * Math.sin(n * .7), A = { waves: ['lowpass', 500 + w * 500, .05 + w * .1], stream: ['bandpass', 1100, .09], wind: ['bandpass', 380 + w * 420, .05 + w * .08], rumble: ['lowpass', 110, .28], birds: ['lowpass', 320, .025] }[amb] || ['lowpass', 200, 0]; this.ambF.type = A[0]; this.ambF.frequency.setTargetAtTime(A[1], n, .3); this.ambG.gain.setTargetAtTime(A[2], n, .4);
  },
  fx(name, a) {
    const c = this.c; if (!c) return; const t = c.currentTime, S = this.sfx, arp = (ns, d, ty, v) => ns.forEach((m, i) => this.tone(this.hz(m), t + i * d, d * 2.6, ty, v, S));
    switch (name) {
      case 'click': this.tone(660, t, .06, 'square', .18, S, 880); break; case 'open': arp([72, 79], .05, 'triangle', .2); break; case 'close': arp([79, 72], .05, 'triangle', .15); break;
      case 'cast': this.noise(t, .4, .3, 700, 'bandpass', S, 3200); break; case 'splash': this.noise(t, .45, .5 * (a || 1), 1500, 'lowpass', S, 300); this.tone(320, t, .16, 'sine', .22, S, 90); break;
      case 'nibble': this.tone(520, t, .07, 'sine', .3, S, 380); this.noise(t, .1, .1, 1000); break; case 'bite': this.tone(880, t, .1, 'square', .5, S); this.tone(1320, t + .09, .16, 'square', .5, S); this.noise(t, .3, .4, 1200, 'lowpass'); break;
      case 'reel': this.noise(t, .025, .13, 2600 + (a || 0) * 14, 'bandpass'); break; case 'surge': this.noise(t, .5, .25, 500, 'lowpass', S, 200); this.tone(150, t, .35, 'sawtooth', .3, S, 90); break;
      case 'snap': this.tone(1500, t, .1, 'square', .5, S, 200); this.noise(t, .25, .4, 3000, 'highpass'); arp([60, 56, 51], .15, 'triangle', .25); break; case 'coin': arp([88, 93], .06, 'square', .3); break; case 'buy': arp([72, 76, 79, 84], .06, 'square', .3); break; case 'deny': arp([50, 46], .11, 'square', .35); break;
      case 'catch': arp([[67, 72, 76], [67, 72, 76, 79], [67, 71, 74, 79, 83], [64, 69, 73, 76, 81, 85], [60, 64, 67, 72, 76, 79, 84], [60, 66, 70, 72, 78, 82, 84, 90]][a || 0], .09, 'triangle', .35); if (a >= 3) arp([84, 88, 91, 96], .14, 'bell', .2); break;
      case 'level': arp([60, 64, 67, 72, 67, 72, 76, 84], .08, 'square', .35); break; case 'warn': for (let i = 0; i < 4; i++) { this.tone(440, t + i * .5, .24, 'sawtooth', .5, S, 620); this.tone(310, t + i * .5 + .25, .24, 'sawtooth', .5, S, 250); } break;
      case 'good': arp([79, 86], .05, 'square', .35); break; case 'bad': this.tone(140, t, .3, 'sawtooth', .6, S, 60); break; case 'tick': this.tone(990, t, .04, 'square', .2, S); break;
      case 'roar': { const R = { b_shark: [90, 38, 'sawtooth', 1.4, 300], b_carp: [620, 1240, 'triangle', .9, 2500], b_kraken: [70, 160, 'square', 1.7, 420], b_dragon: [420, 95, 'sawtooth', 1.5, 1900], b_whale: [130, 48, 'sine', 3.2, 200] }[a]; this.tone(R[0], t, R[3], R[2], .9, S, R[1]); this.tone(R[0] * 1.5, t + .1, R[3], R[2], .45, S, R[1] * 1.4); if (a === 'b_whale') this.tone(300, t + .9, 2.2, 'sine', .4, S, 170); if (a === 'b_carp') arp([72, 76, 79, 84, 88], .07, 'bell', .3); this.noise(t, R[3], .4, R[4], 'lowpass', S, 80); break; }
      case 'bosswin': arp([60, 64, 67, 72, 76, 79, 84, 88, 91, 96], .12, 'square', .4); [48, 53, 55, 60].forEach((m, i) => this.tone(this.hz(m), t + i * .35, .8, 'sawtooth', .5, S)); break;
    }
  },
  // 보트 엔진: 나무 보트는 노 젓는 물소리, 나머지는 각기 다른 배기음
  engine(i, sp) {
    const c = this.c; if (!c) return; if (i < 0) { if (this.eng) { const e = this.eng; e.g.gain.setTargetAtTime(0, c.currentTime, .1); e.o.forEach(o => o.stop(c.currentTime + .6)); this.eng = null; } return; } const P = [null, ['square', 46, 1.02, .2, 420], ['sawtooth', 88, 1.5, .22, 1300], ['square', 27, 1.5, .36, 260], ['triangle', 110, 2, .34, 2200]][i];
    if (!P) { if (sp > .8 && (this.oar || 0) < c.currentTime) { this.oar = c.currentTime + .75; this.noise(c.currentTime, .4, .22, 800, 'lowpass', this.sfx, 250); this.tone(170, c.currentTime + .05, .06, 'triangle', .15, this.sfx, 120); } return; }
    if (!this.eng) { const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = P[4]; g.gain.value = 0; f.connect(g); g.connect(this.sfx); const o = [1, P[2]].map(m => { const x = c.createOscillator(); x.type = P[0]; x.frequency.value = P[1] * m; x.connect(f); x.start(); return x; }); const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'square'; lfo.frequency.value = i === 3 ? 5 : 11; lg.gain.value = .07; lfo.connect(lg); lg.connect(g.gain); lfo.start(); this.eng = { g, o: [...o, lfo], lfo, i }; }
    const k = clamp(Math.abs(sp) / BOATS[i].speed, 0, 1), t = c.currentTime; this.eng.g.gain.setTargetAtTime(P[3] * (.35 + k * .65), t, .1); this.eng.o[0].frequency.setTargetAtTime(P[1] * (1 + k * 1.2), t, .12); this.eng.o[1].frequency.setTargetAtTime(P[1] * P[2] * (1 + k * 1.2), t, .12); this.eng.lfo.frequency.setTargetAtTime((i === 3 ? 5 : 11) * (1 + k * 2), t, .1);
  },
};
// 게임방이 게임을 멈추면(data-hub-paused) 음악과 효과음도 멈추고, 이어서 하면 다시 튼다
new MutationObserver(() => {
  if (AU.c) AU.c[document.documentElement.hasAttribute('data-hub-paused') ? 'suspend' : 'resume']().catch(() => {});
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-paused'] });
