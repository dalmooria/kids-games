// 차곡차곡 블록 화면: 이벤트 받기, 그리기, 저장. 규칙은 모두 rules.js 에 있다.
// 게임방은 requestAnimationFrame 을 바꿔치기해서 게임을 멈춘다. 그래서 이 함수를 변수에 담지 않고,
// 시간은 모두 여기서 받은 시간 차이로 잰다(다른 타이머를 쓰지 않는다).
(function () {
  'use strict';
  var S = self.Stack;
  var $ = function (q) { return document.querySelector(q); };
  var COLORS = {
    I: ['#FF6B6B', '#C92A2A'], O: ['#4DABF7', '#1864AB'], T: ['#FFD43B', '#E08A00'], S: ['#B197FC', '#6741D9'],
    Z: ['#3DDBB0', '#0B8A68'], J: ['#FF9A3C', '#C25400'], L: ['#FF9BC2', '#D6336C']
  };
  var NAMES = { I: '막대', O: '네모', T: 'T 모양', S: 'S 모양', Z: 'Z 모양', J: 'J 모양', L: 'L 모양' };
  var KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down' };
  var EFFECT_MS = { clear: 350, help: 500 };
  var SOUNDS = { lock: [196], clear: [523, 784], help: [392, 523, 659], done: [523, 659, 784, 1047] };
  var TOP = 2;                                          // 보이지 않는 줄 수

  var board = $('#board'), pads = document.querySelectorAll('[data-b]'), cards = document.querySelectorAll('.card');
  var store = load(), game = null, size = null, last = 0, seen = '', dirty = true;

  // ---------- 저장 ----------
  function load() {
    var text = null;
    try { text = localStorage.getItem(S.KEY); } catch (e) { /* 읽을 수 없으면 처음부터 */ }
    return S.readStore(text);
  }
  function save() {
    try { localStorage.setItem(S.KEY, JSON.stringify(store)); } catch (e) { /* 저장하지 못해도 계속 논다 */ }
  }

  // ---------- 소리 ----------
  var audio = null;
  function unlockAudio() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!audio && A) audio = new A();
    if (audio && audio.state === 'suspended') audio.resume().catch(function () {});
  }
  function tones(list) {
    if (!audio || audio.state !== 'running') return;
    list.forEach(function (f, i) {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.17);
    });
  }
  function play(events) {                               // 한꺼번에 일어난 일은 뒤의 것만 들려준다
    var last = events.filter(function (e) { return SOUNDS[e]; }).pop();
    if (last) tones(SOUNDS[last]);
  }

  // ---------- 그리기 (한 칸을 40으로 놓고 그린다) ----------
  function prepare(canvas, cols, rows, cell) {
    var dpr = Math.min(window.devicePixelRatio || 1, 3), ctx = canvas.getContext('2d');
    canvas.width = Math.round(cols * cell * dpr);       // 크기를 다시 넣으면 지워진다
    canvas.height = Math.round(rows * cell * dpr);
    canvas.style.width = cols * cell + 'px';
    canvas.style.height = rows * cell + 'px';
    ctx.scale(canvas.width / cols / 40, canvas.height / rows / 40);
    return ctx;
  }
  function box(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function drawBlock(ctx, col, row, kind) {
    var x = col * 40, y = row * 40;
    box(ctx, x + 0.8, y + 0.8, 38.4, 38.4, 5, COLORS[kind][1]);
    box(ctx, x + 0.8, y + 0.8, 38.4, 32.4, 5, COLORS[kind][0]);
    box(ctx, x + 6, y + 6.5, 22, 4, 2, 'rgba(255,255,255,.6)');
  }
  function drawEdge(ctx, cells) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    cells.forEach(function (c) {
      var x = c[0] * 40, y = (c[1] - TOP) * 40;
      [[0, -1, 1, 1, 39, 1], [0, 1, 1, 39, 39, 39], [-1, 0, 1, 1, 1, 39], [1, 0, 39, 1, 39, 39]].forEach(function (e) {
        if (cells.some(function (o) { return o[0] === c[0] + e[0] && o[1] === c[1] + e[1]; })) return;
        ctx.moveTo(x + e[2], y + e[3]);
        ctx.lineTo(x + e[4], y + e[5]);
      });
    });
    ctx.stroke();
  }
  function drawBoard() {
    var ctx = prepare(board, 10, 20, size.cell), effect = game.effect;
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cells = effect || !game.piece ? [] : S.cells(game.piece), path = cells.length ? S.cells(S.landing(game)) : [];
    // 블록 아래부터 멈출 자리까지. 한쪽이 먼저 걸리면 다른 쪽도 거기서 끝나서 아래에 남을 빈칸이 어둡게 보인다
    function onPath(x, y) {
      function low(list) { return Math.max.apply(null, list.filter(function (c) { return c[0] === x; }).map(function (c) { return c[1]; })); }
      return y > low(cells) && y <= low(path);
    }
    (effect ? effect.before : game.board).forEach(function (row, y) {
      if (y < TOP) return;
      var going = effect && effect.rows.indexOf(y) >= 0;
      row.forEach(function (kind, x) {
        box(ctx, x * 40 + 1.5, (y - TOP) * 40 + 1.5, 37, 37, 8, onPath(x, y) ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.06)');
        if (!kind || (going && calm)) return;
        ctx.globalAlpha = going ? effect.left / EFFECT_MS[effect.type] : 1;
        drawBlock(ctx, x, y - TOP, kind);
        ctx.globalAlpha = 1;
      });
    });
    if (!cells.length) return;
    cells.forEach(function (c) { if (c[1] >= TOP) drawBlock(ctx, c[0], c[1] - TOP, game.piece.kind); });
    drawEdge(ctx, cells);
  }

  // ---------- 화면 ----------
  function drawCards() {
    cards.forEach(function (card) {
      var level = card.dataset.level, goal = S.LEVELS[level].goal, cell = Math.floor(innerHeight * 0.04);
      card.querySelector('.stars').textContent = '⭐ ' + store.stars[level];
      card.querySelector('.go').textContent = store.games[level] ? '이어서 하기' : '시작하기';
      var ctx = prepare(card.querySelector('canvas'), 5, goal, cell);
      for (var y = 0; y < goal; y++) for (var x = 0; x < 5; x++) drawBlock(ctx, x, y, S.KINDS[(goal - y) % 7]);
    });
  }
  function drawNext() {
    var cells = S.cells({ kind: game.next, r: 0, x: 0, y: 0 });
    var xs = cells.map(function (c) { return c[0]; }), ys = cells.map(function (c) { return c[1]; });
    var top = Math.min.apply(null, ys), cols = Math.max.apply(null, xs) + 1, rows = Math.max.apply(null, ys) - top + 1;
    var ctx = prepare($('#next'), cols, rows, size.button * 44 / 148);
    cells.forEach(function (c) { drawBlock(ctx, c[0], c[1] - top, game.next); });
    $('#next').setAttribute('aria-label', NAMES[game.next]);
  }
  function drawBars() {
    var on = Math.min(game.lines, game.goal);
    $('#goal').textContent = game.goal + '줄 모으기';
    $('#bars').setAttribute('aria-label', game.goal + '줄 가운데 ' + on + '줄 모음');
    $('#bars').replaceChildren.apply($('#bars'), Array.from({ length: game.goal }, function (_, i) {
      var bar = document.createElement('i');
      bar.className = i < on ? 'on' : '';
      return bar;
    }));
  }
  function draw() {
    $('#turn').hidden = !size.portrait;
    $('#start').hidden = !!game;
    $('#play').hidden = !game;
    if (!game) return drawCards();
    drawBoard();
    drawNext();
    drawBars();
    $('#msg').hidden = !(game.effect && game.effect.type === 'help');
    var over = game.status === 'done' && !game.effect, got = S.stars(game.helps);
    $('#result').hidden = !over;
    $('#idle').hidden = game.status !== 'idle' || !!game.effect;
    $('#result .stars').textContent = '⭐'.repeat(got);
    $('#result .stars').setAttribute('aria-label', '별 ' + got + '개');
  }
  function fit() {
    size = S.layout(innerWidth, innerHeight);
    if (size.portrait) letGo();
    var css = document.documentElement.style;
    css.setProperty('--cell', size.cell + 'px');
    css.setProperty('--button', size.button + 'px');
    css.setProperty('--u', size.button / 148 + 'px');
    dirty = true;
  }

  // ---------- 진행 ----------
  function start(level) { game = S.startGame(store, level, Math.random); dirty = true; }
  function goHome() { game = null; dirty = true; }
  function letGo() { if (game) S.releaseAll(game); }
  function hubPaused() { return document.documentElement.hasAttribute('data-hub-paused'); }
  function canPress() { return game && !size.portrait && !hubPaused(); }
  function look() {                                     // 이 값이 바뀌면 다시 그린다
    var p = game && game.piece, e = game && game.effect;
    return (p ? [p.kind, p.r, p.x, p.y].join() : '') + '/' + (e ? e.left : '');
  }
  function loop(now) {
    requestAnimationFrame(loop);
    var ms = now - last, events = [];
    last = now;
    if (game && !size.portrait) events = S.frame(game, ms);
    if (events.indexOf('lock') >= 0) { store = S.record(store, game); save(); }
    play(events);
    if (dirty || events.length || look() !== seen) { dirty = false; seen = look(); draw(); }
  }

  // ---------- 입력 ----------
  // 카드와 안내 버튼. 다른 손가락이 화면에 닿아 있으면 click 이 오지 않으므로 손을 뗄 때 직접 받는다
  function onTap(button, fn) {
    var by = null;
    function tap() { if (!hubPaused()) fn(); }
    button.addEventListener('pointerdown', function (e) {
      by = e.pointerId;
      try { button.setPointerCapture(by); } catch (err) { /* 이미 뗀 손가락 */ }
    });
    button.addEventListener('pointerup', function (e) {
      if (e.pointerId !== by) return;
      by = null;
      var r = button.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) tap();
    });
    button.addEventListener('pointercancel', function () { by = null; });
    button.addEventListener('click', function (e) { if (e.detail === 0) tap(); });   // 키보드로 누른 것
  }
  cards.forEach(function (card) { onTap(card, function () { start(card.dataset.level); }); });
  onTap($('#again'), function () { if (game) start(game.level); });
  onTap($('#home'), goHome);
  onTap($('#resume'), function () { if (game) S.resume(game); dirty = true; });
  pads.forEach(function (pad) {
    var button = pad.dataset.b;
    function up(e) { if (game) S.release(game, button, e.pointerId); }
    pad.addEventListener('pointerdown', function (e) {
      if (!canPress()) return;
      // 손가락이 버튼 밖으로 미끄러져도 뗄 때까지 이 버튼을 누른 것으로 본다
      try { pad.setPointerCapture(e.pointerId); } catch (err) { /* 이미 뗀 손가락 */ }
      S.press(game, button, e.pointerId);
    });
    pad.addEventListener('pointerup', up);
    pad.addEventListener('lostpointercapture', up);
    pad.addEventListener('pointercancel', letGo);
  });
  addEventListener('keydown', function (e) {
    if (!KEYS[e.key]) return;
    e.preventDefault();
    if (!e.repeat && canPress()) S.press(game, KEYS[e.key], 'key');
  });
  addEventListener('keyup', function (e) { if (game && KEYS[e.key]) S.release(game, KEYS[e.key], 'key'); });
  ['pointerdown', 'pointerup', 'keydown'].forEach(function (n) { document.addEventListener(n, unlockAudio, true); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- 멈춤과 다른 창 ----------
  new MutationObserver(function () { if (hubPaused()) letGo(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-paused'] });
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', function () { if (document.hidden) letGo(); else dirty = true; });
  // 다른 창에서 놀았으면 여기 있던 오래된 판을 버리고 다시 읽는다
  addEventListener('storage', function (e) { if (e.key === S.KEY || e.key === null) { store = load(); goHome(); } });
  addEventListener('resize', fit);

  fit();
  requestAnimationFrame(loop);
})();
