// 공룡 키우기 틀: 시간 흐름, 저장, 남은 놀이 시간, 화면 바꾸기, 누르기, 소리
// 화면은 care.js(보금자리), hatch.js(태어나기, 이름), park.js(동산)가 DinoApp.screens 에 넣는다.
(function (root) {
  'use strict';
  var K = root.Keeper, D = root.DinoData, T = D.TUNE, C = root.Coins;
  var page = document.documentElement, body = document.body;
  var $ = function (q) { return document.querySelector(q); };
  var app = root.DinoApp = { screens: {}, random: Math.random };

  // ---------- 저장과 남은 시간 ----------
  // ?nextday=1 로 게임방을 열면 하룻밤 지난 것으로 본다(시험용). 놀이 시간은 진짜 날짜로 센다
  var ahead = 0;
  try { ahead = Math.min(99, Math.max(0, Math.floor(Number(new URLSearchParams(root.parent.location.search).get('nextday')) || 0))); } catch (e) { /* 게임방 밖 */ }
  var inHub = root.top !== root, today = '', left = Infinity, heard = null;
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  app.refresh = refresh;
  function refresh() {
    var now = new Date(), real = C.dayOf(now);
    now.setDate(now.getDate() + ahead);
    today = C.dayOf(now);
    // 저장된 시간은 1초쯤 늦고, 저장이 막힌 기기에서는 줄지 않는다. 그래서 그 사이는 스스로 줄인다(loop)
    // 조금 큰 값은 늦은 값이므로 받지 않는다. 받으면 60초 앞뒤에서 해가 졌다 떴다 한다
    var n = inHub ? K.timeLeft(C, read(C.KEY), real) : Infinity;
    if (n !== heard) { heard = n; if (n < left || n > left + 3) left = n; }
  }
  app.left = function () { return left; };
  app.today = function () { return today; };
  app.load = function () { app.game = K.newGame(K.readStore(read(K.KEY), today)); app.game.glowFrom = K.glowFrom(C, read(C.KEY)); };
  app.save = function () {
    try { localStorage.setItem(K.KEY, JSON.stringify(app.game.store)); } catch (e) { /* 저장이 안 되어도 놀이는 이어진다 */ }
  };

  // ---------- 화면 바꾸기 ----------
  var now = null, timers = [];
  app.show = function (name, props) {
    if (now && now.leave) now.leave();
    timers = []; calm = null; letGo(); app.hush();
    body.dataset.screen = name;
    app.game.busy = name === 'hatch' || name === 'name';      // 장면이 나오는 동안에는 규칙이 멈춘다
    now = app.screens[name];
    now.enter(props || {});
  };
  app.start = function () {                       // 저장된 상태에 맞는 첫 화면
    var s = app.game.store, d = K.unnamed(s);
    if (!s.dinos.length) app.show('first');
    else if (d) app.show('name', { id: d.id });
    else app.show('nest');
  };
  // 게임방이 멈추면 함께 멈추는 예약. 화면이 바뀌면 사라진다
  app.later = function (ms, fn) { timers.push({ ms: ms, fn: fn }); };
  // 새로 누르는 손이 ms 동안 없으면 fn. 알을 두드리던 손이 바뀐 화면의 버튼을 누르지 않게 한다. 닿아 있기만 한 손바닥은 막지 않는다
  var calm = null, still = 0;
  app.calm = function (ms, fn) { calm = { ms: ms, fn: fn }; };
  document.addEventListener('pointerdown', function () { still = 0; }, true);
  function runCalm(ms) {
    still += ms;
    if (calm && still >= calm.ms) { var c = calm; calm = null; c.fn(); }
  }
  function runTimers(ms) {
    var due = [];
    timers = timers.filter(function (t) { t.ms -= ms; if (t.ms > 0) return true; due.push(t); return false; });
    due.forEach(function (t) { t.fn(); });
  }

  // ---------- 시간 흐름 ----------
  function hubPaused() { return page.hasAttribute('data-hub-paused'); }
  function portrait() { return innerHeight > innerWidth; }
  var last = 0, second = 0, words = 0;
  function loop(at) {
    requestAnimationFrame(loop);
    var ms = Math.max(0, Math.min(T.maxFrameMs, at - last));
    last = at;
    if (hubPaused()) return;                      // 게임방은 멈출 때 이미 예약된 한 프레임을 막지 못한다
    second += ms; left = Math.max(0, left - ms / 1000);
    if (second >= 1000) { second = 0; refresh(); }
    if (portrait()) return;                       // 게임방의 시간은 세로에서도 흐른다
    if (words > 0) { words -= ms; if (words <= 0) app.hush(); }
    runTimers(ms); runHeld(ms); runCalm(ms); runSlow(ms);
    var ev = K.tick(app.game, ms, left, today, app.random);
    if (ev.length) app.save();
    if (now.frame) now.frame(ms, ev);
  }
  app.hush = function () { $('#say').classList.remove('on'); };
  app.say = function (text) { var e = $('#say'); e.textContent = text; e.classList.add('on'); words = 3500; };

  // ---------- 누르기 ----------
  // 다른 손가락이 닿아 있으면 click 이 오지 않으므로 손가락마다 직접 받는다. 한 자리는 한 손가락만 받는다
  // how.tap() / how.hold = { ms, on() 지금 받을지, move(0~1), done() }
  var held = [], rubs = [];                       // 지금 눌린 자리들, 문지르는 자리들
  function deaf() { return hubPaused() || portrait(); }
  function letGo() { held.slice().forEach(function (h) { h.drop(); }); rubs.forEach(function (stop) { stop(); }); }
  app.press = function (el, how) {
    var grip = null;
    function inside(e, room) { var r = el.getBoundingClientRect(); return e.clientX >= r.left - room && e.clientX <= r.right + room && e.clientY >= r.top - room && e.clientY <= r.bottom + room; }
    function drop() {
      if (!grip) return;
      var g = grip; grip = null;
      held = held.filter(function (h) { return h !== g; });
      el.classList.remove('down');
      if (g.hold && !g.over && g.hold.move) g.hold.move(0);
    }
    el.addEventListener('pointerdown', function (e) {
      if (grip || deaf()) return;
      grip = { el: el, id: e.pointerId, t: 0, over: false, drop: drop, hold: how.hold && how.hold.on() ? how.hold : null };
      held.push(grip); el.classList.add('down');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* 이미 뗀 손가락 */ }
    });
    el.addEventListener('pointermove', function (e) { if (grip && e.pointerId === grip.id && !inside(e, 40)) drop(); });
    el.addEventListener('pointerup', function (e) {
      if (!grip || e.pointerId !== grip.id) return;
      var over = grip.over;
      drop();
      if (how.tap && !over && !deaf()) how.tap(e);
    });
    ['pointercancel', 'lostpointercapture'].forEach(function (n) {
      el.addEventListener(n, function (e) { if (grip && e.pointerId === grip.id) drop(); });
    });
    el.addEventListener('click', function (e) { if (e.detail === 0 && how.tap && !deaf()) how.tap(e); });   // 키보드
    return el;
  };
  // 두드리기: 닿는 손가락마다 센다. 한 손을 대고 있어도 다른 손으로 두드릴 수 있다
  app.knock = function (el, fn) { el.addEventListener('pointerdown', function (e) { if (!deaf()) fn(e); }); };
  function runHeld(ms) {
    held.slice().forEach(function (g) {
      if (!g.hold || g.over) return;
      if (!g.el.isConnected || !g.hold.on()) { g.drop(); return; }      // 누르는 사이에 접었거나 잠들었다
      g.t += ms;
      if (g.hold.move) g.hold.move(Math.min(1, g.t / g.hold.ms));
      if (g.t >= g.hold.ms) { g.over = true; g.hold.done(); }
    });
  }
  // 문지르기: 넓은 자리 하나에서 받고, 손가락이 어디 있는지는 부른 쪽이 본다. fn(움직인 거리, 이벤트), end() 은 모두 뗐을 때
  app.rub = function (el, fn, end) {
    var at = {};
    function lift(id) { if (id) delete at[id]; else at = {}; if (!Object.keys(at).length) end(); }
    rubs.push(function () { lift(); });
    el.addEventListener('pointerdown', function (e) { if (!deaf()) { at[e.pointerId] = [e.clientX, e.clientY]; fn(0, e); } });
    el.addEventListener('pointermove', function (e) {
      var p = at[e.pointerId];
      if (!p || deaf()) return;
      if (e.pointerType === 'mouse' && !e.buttons) { lift(e.pointerId); return; }        // 화면 밖에서 뗀 마우스
      at[e.pointerId] = [e.clientX, e.clientY];
      fn(Math.hypot(e.clientX - p[0], e.clientY - p[1]), e);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { root.addEventListener(n, function (e) { if (at[e.pointerId]) lift(e.pointerId); }); });
  };
  root.addEventListener('blur', letGo);           // 다른 창에 다녀오면 손을 뗀 것을 모를 수 있다

  // ---------- 그림 ----------
  // 그림을 못 불러오거나 너무 늦으면 같은 자리에 이모지를 보여 준다. 늦게라도 오면 그림으로 바꾼다
  var slow = [];
  function runSlow(ms) {
    slow = slow.filter(function (x) {
      if (x.img.dataset.src !== x.src || x.img.complete) return false;
      x.t += ms;
      if (x.t < T.slowMs) return true;
      x.box.classList.add('fail'); return false;
    });
  }
  app.paint = function (box, src, emoji) {
    var img = box.querySelector('img');
    if (!img) { img = new Image(); img.alt = ''; img.draggable = false; box.prepend(img); }
    if (img.dataset.src === src) return box;
    img.dataset.src = src; box.dataset.emoji = emoji; box.classList.remove('fail');
    img.onload = function () { if (img.dataset.src === src) box.classList.remove('fail'); };
    img.onerror = function () { if (img.dataset.src === src) box.classList.add('fail'); };
    img.src = src; slow.push({ box: box, img: img, src: src, t: 0 });
    return box;
  };
  app.dino = function (box, d, pose) { return app.paint(box, D.art(d.kind, d.color, pose), d.kind === 'trex' ? '🦖' : '🦕'); };
  app.prop = function (box, name) {
    var emoji = { egg: '🥚', meat: '🍖', fish: '🐟', leaf: '🌿', berry: '🍒', syringe: '💉', sponge: '🧽', ball: '🏐', blanket: '🛏️', spot: '🟤' };
    return app.paint(box, 'art/props/' + name + '.webp', emoji[name]);
  };
  var kept = {};                                  // 바꿔 낄 때 깜빡이지 않게 미리 불러 둔다
  app.preload = function (list) {
    var wait = { left: list.length };
    list.forEach(function (src) {
      if (!kept[src]) { kept[src] = new Image(); kept[src].src = src; }
      var ok = function () { wait.left--; };
      if (kept[src].decode) kept[src].decode().then(ok, ok); else ok();
    });
    return wait;
  };
  app.loaded = function (list) { return list.every(function (src) { return kept[src] && kept[src].complete; }); };
  app.el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  app.replay = function (el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };   // 움직임을 처음부터 다시
  app.kind = function (id) { return D.DINOS.filter(function (k) { return k.id === id; })[0]; };
  // 받침에 맞는 조사: josa('콩이', '이', '가') → '콩이가'
  app.josa = function (word, closed, open) { var c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? closed : open); };

  // ---------- 소리 ----------
  var audio = null;
  function unlock() {
    var A = root.AudioContext || root.webkitAudioContext;
    if (!audio && A) { try { audio = new A(); } catch (e) { /* 소리 없이 */ } }
    if (audio && audio.state !== 'running' && !hubPaused()) audio.resume().catch(function () {});
  }
  // 음 하나: [시작(초), 높이, 길이, 모양, 크기, 끝 높이]
  var SOUNDS = {
    tap: [[0, 620, .07, 'triangle', .12]],
    bite: [[0, 260, .09, 'square', .07, 140]],
    heart: [[0, 660, .1, 'triangle', .14], [.09, 990, .18, 'triangle', .14]],
    no: [[0, 330, .12, 'sine', .14, 280], [.14, 280, .18, 'sine', .14, 230]],
    pet: [[0, 520, .16, 'sine', .1, 700]],
    rub: [[0, 900, .05, 'sine', .05, 1200]],
    ball: [[0, 300, .12, 'sine', .16, 520]],
    note1: [[0, 523, .3, 'triangle', .16]], note2: [[0, 659, .3, 'triangle', .16]], note3: [[0, 784, .45, 'triangle', .16]],
    shot: [[0, 700, .08, 'sine', .1, 900], [.12, 880, .2, 'triangle', .12]],
    egg: [[0, 392, .14, 'triangle', .14], [.14, 523, .14, 'triangle', .14], [.28, 659, .3, 'triangle', .14]],
    knock: [[0, 210, .07, 'square', .08, 130]],
    crack: [[0, 1500, .05, 'square', .06, 500], [.05, 900, .08, 'square', .06, 250]],
    peep: [[0, 1100, .1, 'sine', .14, 1700], [.16, 1200, .12, 'sine', .14, 1900]],
    open: [[0, 300, .5, 'sawtooth', .05, 1200], [.1, 600, .5, 'triangle', .1, 1500]],
    born: [[0, 523, .16, 'triangle', .16], [.15, 659, .16, 'triangle', .16], [.3, 784, .16, 'triangle', .16], [.45, 1047, .55, 'triangle', .18], [.45, 659, .55, 'sine', .1]],
    grow: [[0, 440, .14, 'triangle', .14], [.12, 587, .14, 'triangle', .14], [.24, 880, .35, 'triangle', .15]],
    sleep: [[0, 523, .4, 'sine', .1], [.35, 440, .4, 'sine', .1], [.7, 349, .8, 'sine', .1]],
    yawn: [[0, 420, .7, 'sine', .1, 200]]
  };
  app.sound = function (name) {
    if (!audio || audio.state !== 'running' || hubPaused()) return;
    SOUNDS[name].forEach(function (n) {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + n[0];
      o.type = n[3]; o.frequency.setValueAtTime(n[1], t);
      if (n[5]) o.frequency.exponentialRampToValueAtTime(n[5], t + n[2]);
      g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(n[4], t + .015); g.gain.exponentialRampToValueAtTime(.001, t + n[2]);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + n[2] + .02);
    });
  };
  ['pointerdown', 'pointerup', 'keydown'].forEach(function (n) { document.addEventListener(n, unlock, true); });
  new MutationObserver(function () {
    if (hubPaused()) { letGo(); if (audio) audio.suspend().catch(function () {}); } else { refresh(); unlock(); }
  }).observe(page, { attributes: true, attributeFilter: ['data-hub-paused'] });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // 다른 창에서 놀았으면 여기 있던 오래된 값을 버리고 다시 읽는다
  root.addEventListener('storage', function (e) { if (e.key === K.KEY || e.key === null) { refresh(); app.load(); app.start(); } });

  // 나머지 화면 파일을 읽은 뒤 시작한다
  root.addEventListener('DOMContentLoaded', function () {
    refresh(); app.load(); app.start();
    last = performance.now();
    requestAnimationFrame(loop);
  });
})(self);
