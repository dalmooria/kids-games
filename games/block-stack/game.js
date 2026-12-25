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
  var KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down' };
  var EFFECT_MS = { clear: 350, help: 500 };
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
    (effect ? effect.before : game.board).forEach(function (row, y) {
      if (y < TOP) return;
      var going = effect && effect.rows.indexOf(y) >= 0;
      row.forEach(function (kind, x) {
        box(ctx, x * 40 + 1.5, (y - TOP) * 40 + 1.5, 37, 37, 8, 'rgba(255,255,255,.06)');
        if (!kind || (going && calm)) return;
        ctx.globalAlpha = going ? effect.left / EFFECT_MS[effect.type] : 1;
        drawBlock(ctx, x, y - TOP, kind);
        ctx.globalAlpha = 1;
      });
    });
    if (effect || !game.piece) return;
    var cells = S.cells(game.piece);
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
    $('#start').hidden = !!game;
    $('#play').hidden = !game;
    if (!game) return drawCards();
    drawBoard();
    drawBars();
    $('#msg').hidden = !(game.effect && game.effect.type === 'help');
    var over = game.status === 'done' && !game.effect, got = S.stars(game.helps);
    $('#result').hidden = !over;
    $('#result .stars').textContent = '⭐'.repeat(got);
    $('#result .stars').setAttribute('aria-label', '별 ' + got + '개');
  }
  function fit() {
    size = S.layout(innerWidth, innerHeight);
    var css = document.documentElement.style;
    css.setProperty('--cell', size.cell + 'px');
    css.setProperty('--button', size.button + 'px');
    css.setProperty('--u', size.button / 148 + 'px');
    dirty = true;
  }

  // ---------- 진행 ----------
  function start(level) { game = S.startGame(store, level, Math.random); dirty = true; }
  function goHome() { game = null; dirty = true; }
  function look() {                                     // 이 값이 바뀌면 다시 그린다
    var p = game && game.piece, e = game && game.effect;
    return (p ? [p.kind, p.r, p.x, p.y].join() : '') + '/' + (e ? e.left : '');
  }
  function loop(now) {
    requestAnimationFrame(loop);
    var ms = now - last, events = [];
    last = now;
    if (game) events = S.frame(game, ms);
    if (events.indexOf('lock') >= 0) { store = S.record(store, game); save(); }
    if (dirty || events.length || look() !== seen) { dirty = false; seen = look(); draw(); }
  }

  // ---------- 입력 ----------
  cards.forEach(function (card) { card.addEventListener('click', function () { start(card.dataset.level); }); });
  $('#again').addEventListener('click', function () { start(game.level); });
  $('#home').addEventListener('click', goHome);
  pads.forEach(function (pad) {
    pad.addEventListener('pointerdown', function (e) { if (game) S.press(game, pad.dataset.b, e.pointerId); });
    pad.addEventListener('pointerup', function (e) { if (game) S.release(game, pad.dataset.b, e.pointerId); });
  });
  addEventListener('keydown', function (e) { if (game && KEYS[e.key]) S.press(game, KEYS[e.key], 'key'); });
  addEventListener('keyup', function (e) { if (game && KEYS[e.key]) S.release(game, KEYS[e.key], 'key'); });
  addEventListener('resize', fit);

  fit();
  requestAnimationFrame(loop);
})();
