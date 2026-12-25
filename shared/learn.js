// 학습 놀이터 공통 진행: 단계 고르기 → 5문제 → 결과. 문제는 각 게임이 만든다.
// 코인은 여기서 주지 않는다. 결과를 게임방(부모 화면)에 알리면 거기서 판단한다.
//
// Learn.start({ title, icon, lang, text, modes: [{ id, name, icon, make() 또는 run(api) }] })
//   make() → { key, ask, show(Node|string), picks: [{ t, ok }], say: [[글, 언어]], after: [[글, 언어]], grey }
//   run(api) → 보기 고르기가 아닌 놀이. 화면을 직접 그리고 끝나면 api.finish([{ key, ok }] 5개)를 부른다.
//     api: clear()는 비운 #app 을 돌려줌, speak, beep, menu(), finish(items),
//          later(ms, fn)는 그 판이 끝나거나 메뉴로 나가면 부르지 않는다
//   text → { goal, good(별 수), bad } 메뉴의 코인 안내, 성공, 실패 문구. 없으면 보기 고르기의 문구를 쓴다
(function () {
  'use strict';
  var N = 5, NEED = 4, UNLOCK = 3, app, cfg, live = null;
  var profile = { start: 2, progress: {}, coins: false, full: false };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls, fn) { var b = el('button', cls, text); b.onclick = fn; return b; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[rnd(0, a.length - 1)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 정답 근처의 서로 다른 숫자 보기 3개
  function nums(ans, min, max, far) {
    var s = [ans];
    while (s.length < 3) { var n = ans + rnd(-far, far); if (n >= min && n <= max && s.indexOf(n) < 0) s.push(n); }
    return shuffle(s).map(function (n) { return { t: String(n), ok: n === ans }; });
  }

  // ---------- 소리 ----------
  var synth = window.speechSynthesis, voices = [], keep = [], timer = 0, ac = null;
  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); }
  function hasVoice(lang) {
    if (!synth) return false;
    return !voices.length || voices.some(function (v) { return v.lang.replace('_', '-').slice(0, 2) === lang.slice(0, 2); });
  }
  function speak(list) {
    if (!synth || !list) return;
    clearTimeout(timer);
    var go = function () {
      keep = list.map(function (x) { // 말하는 중에 사라지지 않도록 keep 에 담아 둔다
        var u = new SpeechSynthesisUtterance(x[0]); u.lang = x[1]; u.rate = x[1] === 'en-US' ? 0.8 : 0.95;
        var v = voices.find(function (v) { return v.lang.replace('_', '-') === x[1] && /Samantha|Google|Yuna/.test(v.name); });
        if (v) u.voice = v;
        synth.speak(u); return u;
      });
    };
    // 첫 소리는 터치한 순간 바로 말해야 iPad 에서 들린다. 말하는 중이면 끊고 잠깐 뒤에 말한다.
    if (synth.speaking || synth.pending) { synth.cancel(); timer = setTimeout(go, 80); } else go();
  }
  function beep(list) {
    try {
      var A = window.AudioContext || window.webkitAudioContext; ac = ac || new A(); if (ac.state === 'suspended') ac.resume();
      list.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.1; o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.22);
      });
    } catch (e) { /* 소리 없이 진행 */ }
  }

  // ---------- 화면 ----------
  function clear() { app.textContent = ''; return app; }
  function words() { return cfg.text || {}; }
  function good(id) { return (profile.progress[id] || {}).good || 0; }
  // 앞 단계를 4개 이상 맞힌 판이 3번이면 다음 단계가 열린다
  function opened(i) { return i < profile.start || (opened(i - 1) && good(cfg.modes[i - 1].id) >= UNLOCK); }

  function menu() {
    var c = el('div', 'center'), g = el('div', 'modes');
    c.append(el('h1', '', cfg.icon + ' ' + cfg.title));
    c.append(el('p', '', !profile.coins ? '무엇을 해 볼까요?' : profile.full ? '오늘 받을 코인은 다 받았어요! 연습은 더 할 수 있어요.' : words().goal || '5문제 중에 4개를 맞히면 🎟 코인 1개!'));
    cfg.modes.forEach(function (m, i) {
      var on = opened(i), b = el('button', on ? '' : 'shut');
      b.append(el('i', '', on ? m.icon : '🔒'), document.createTextNode(m.name));
      if (!on) b.append(el('small', '', opened(i - 1) ? '앞 단계를 ' + (UNLOCK - good(cfg.modes[i - 1].id)) + '번 더 성공하면 열려요' : '앞 단계부터 해요'));
      else if (good(m.id)) b.append(el('small', '', '⭐ ' + good(m.id)));
      b.onclick = function () { if (on) play(m); else beep([300, 240]); };
      g.append(b);
    });
    c.append(g); clear().append(c);
  }

  // 이 기기에서 처음 열 때 소리가 나는지 확인한다
  function voiceCheck() {
    var key = 'learn_voice_' + cfg.lang;
    if (localStorage.getItem(key)) { menu(); return; }
    var c = el('div', 'center'), hello = cfg.lang === 'en-US' ? [['Hello! Cat.', 'en-US']] : [['안녕! 같이 놀자.', 'ko-KR']];
    var row = el('div', 'btns'), done = function () { localStorage.setItem(key, '1'); menu(); };
    c.append(el('h2', '', '소리가 잘 들리나요?'), btn('🔊 들어 보기', 'hear', function () {
      speak(hello);
      if (!row.firstChild) row.append(btn('👍 들려요', 'go', done), btn('안 들려요', '', function () {
        c.textContent = '';
        var ul = el('ul');
        ['소리 크기를 키우고 무음 모드를 꺼 주세요.', '기기 설정에서 ' + (cfg.lang === 'en-US' ? '영어(미국)' : '한국어') + ' 음성을 내려받아 주세요.', '소리가 안 나와도 글자를 보고 풀 수 있어요.']
          .forEach(function (t) { ul.append(el('li', '', t)); });
        var b = el('div', 'btns'); b.append(btn('다시 들어 보기', '', voiceCheck), btn('그냥 할래요', 'go', done));
        c.append(el('h2', '', '🔇 어른과 함께 확인해요'), ul, b);
      }));
    }), row);
    if (!hasVoice(cfg.lang)) c.append(el('p', '', '이 기기에 ' + (cfg.lang === 'en-US' ? '영어' : '한국어') + ' 음성이 없는 것 같아요.'));
    clear().append(c);
  }

  function play(mode) {
    if (mode.run) { run(mode); return; }
    var qs = [], seen = {}, guard = 0;
    while (qs.length < N && guard++ < 300) { var q = mode.make(); if (!seen[q.key]) { seen[q.key] = 1; qs.push(q); } }
    var items = [], again = [], at = 0, review = false;

    function next() {
      if (!review && at === N) { if (again.length) { review = true; qs = again; at = 0; } else return finish(mode, items); }
      if (review && at === qs.length) return finish(mode, items);
      ask(qs[at]);
    }
    function ask(q) {
      var top = el('div', 'top'), dots = el('div', 'dots'), done = false;
      for (var i = 0; i < N; i++) {
        var d = el('i', items[i] ? (items[i].ok ? 'ok' : 'no') : '', items[i] && items[i].ok ? '✓' : '');
        if (!review && i === at) d.className = 'now'; dots.append(d);
      }
      var replay = btn('🔊', '', function () { speak(q.say); }); replay.setAttribute('aria-label', '다시 듣기');
      var back = btn('⬅', '', menu); back.setAttribute('aria-label', '단계 고르기');
      top.append(back, dots, replay);
      var askLine = el('div', 'ask'); if (review) askLine.append(el('span', 'tag', '한 번 더!')); askLine.append(q.ask);
      var show = el('div', 'show'); show.append(q.show);
      var picks = el('div', 'picks' + (q.grey ? ' grey' : '')), say = el('div', 'say');
      q.picks.forEach(function (p) {
        var b = el('button', '', p.t); b.dataset.ok = p.ok ? '1' : '';
        b.onclick = function () {
          if (done) return; done = true;
          if (!review) { items.push({ key: q.key, ok: !!p.ok }); if (!p.ok) again.push(q); }
          picks.querySelector('[data-ok="1"]').classList.add('good');
          if (p.ok) { beep([660, 880]); say.textContent = pick(['정답이에요! 👏', '잘했어요! 🌟', '맞아요! 🎉']); }
          else { b.classList.add('bad'); beep([330, 260]); say.textContent = '괜찮아요! 초록색이 정답이에요.'; }
          var here = app.firstChild;
          setTimeout(function () { speak(q.after || q.say); }, 250);
          setTimeout(function () { if (app.firstChild !== here) return; at++; next(); }, p.ok ? 1500 : 3000);
        };
        picks.append(b);
      });
      clear().append(top, askLine, show, picks, say); speak(q.say);
    }
    next();
  }

  function run(mode) {
    var me = live = {}, on = function () { return live === me; };
    mode.run({
      clear: clear, speak: speak, beep: beep,
      later: function (ms, fn) { setTimeout(function () { if (on()) fn(); }, ms); },
      menu: function () { live = null; menu(); },
      finish: function (items) { if (!on()) return; live = null; finish(mode, items); },
    });
  }

  // 결과를 보여 주고 게임방에 알린다. 보기 고르기와 run 이 함께 쓴다.
  function finish(mode, items) {
    var score = items.filter(function (i) { return i.ok; }).length, ok = score >= NEED;
    var c = el('div', 'center'), b = el('div', 'btns'), msg = el('p', '', '');
    c.append(el('h1', '', '⭐'.repeat(score) + '☆'.repeat(N - score)), el('h2', '', ok ? '참 잘했어요!' : '조금만 더 하면 돼요!'), msg);
    msg.textContent = ok ? (words().good ? words().good(score) : '5문제 중에 ' + score + '개 맞혔어요.') : profile.coins && !profile.full ? words().bad || '4개를 맞히면 코인을 받아요. 다시 해 볼까요?' : '다시 해 볼까요?';
    b.append(btn(ok ? '한 판 더' : '🔁 다시 하기', 'go', function () { play(mode); }), btn('다른 놀이', '', menu)); c.append(b);
    clear().append(c); if (ok) beep([523, 659, 784, 1047]);
    speak([[ok ? '참 잘했어요!' : '조금만 더 하면 돼요. 다시 해 볼까요?', 'ko-KR']]);
    onSaved = function (r) { if (r.granted) msg.textContent += ' 🎟 코인 1개를 받았어요!'; else if (r.capped) msg.textContent += ' 오늘 받을 코인은 다 받았어요.'; };
    send({ type: ok ? 'earn-coin' : 'round-result', amount: ok ? 1 : 0, score: score, mode: mode.id, items: items });
  }

  // ---------- 게임방과 주고받기 ----------
  var onSaved = null, ready = false;
  function send(m) { if (window.parent !== window) window.parent.postMessage(m, location.origin); }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== window.parent || !e.data) return;
    if (e.data.type !== 'learn-profile' && e.data.type !== 'round-saved') return;
    profile = e.data;
    if (e.data.type === 'round-saved' && onSaved) { onSaved(e.data); onSaved = null; }
    if (!ready) { ready = true; voiceCheck(); }
  });

  window.Learn = {
    rnd: rnd, pick: pick, shuffle: shuffle, nums: nums, el: el,
    start: function (c) { cfg = c; app = document.getElementById('app'); send({ type: 'learn-hello' }); },
  };
})();
