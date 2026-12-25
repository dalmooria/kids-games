// 차곡차곡 블록 규칙. 화면, 소리, 저장소는 모른다 (npm test 로 확인한다).
(function (root) {
  'use strict';
  var W = 10, H = 22;                                   // 위의 두 줄(0, 1)은 화면에 보이지 않는다
  var KINDS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var TICK = 10;                                        // 규칙은 10ms 단위로만 진행한다. 시간은 모두 ms
  var MAX_FRAME = 50, LONG_STOP = 250;
  var SIDE_WAIT = 250, SIDE_REPEAT = 80, DOWN_WAIT = 150, DOWN_REPEAT = 80;
  var LOCK = 700, LOCK_RESETS = 15;
  var EFFECT = { clear: 350, help: 500 };
  var HELP_ROWS = 4, QUIET_MAX = 2;
  var LEVELS = { slow: { goal: 3, fall: 1000 }, normal: { goal: 5, fall: 800 } };

  // 나올 때의 모양: 돌리는 상자의 한 변 n 과 그 안의 칸
  var SHAPES = {
    I: { n: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    O: { n: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    T: { n: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    S: { n: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    Z: { n: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { n: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    L: { n: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };
  // 돌릴 자리가 막혔을 때 옮겨 보는 순서
  var KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, -2]];

  // ---------- 블록 ----------
  function spawn(kind) {
    return { kind: kind, r: 0, x: kind === 'O' ? 4 : 3, y: kind === 'I' ? 1 : 2 };
  }
  function cells(p) {
    var n = SHAPES[p.kind].n;
    return SHAPES[p.kind].cells.map(function (c) {
      var x = c[0], y = c[1], t;
      for (var i = 0; i < p.r; i++) { t = x; x = n - 1 - y; y = t; }
      return [p.x + x, p.y + y];
    });
  }
  function moved(p, dx, dy, dr) {
    return { kind: p.kind, r: (p.r + (dr || 0)) % 4, x: p.x + dx, y: p.y + dy };
  }
  function fits(board, p) {
    return cells(p).every(function (c) {
      return c[0] >= 0 && c[0] < W && c[1] >= 0 && c[1] < H && !board[c[1]][c[0]];
    });
  }

  // ---------- 판 ----------
  function emptyRow() { return new Array(W).fill(''); }
  function emptyRows(n) { return Array.from({ length: n }, emptyRow); }

  // 7종을 섞어 한 번씩 모두 낸 뒤 다시 섞는다
  function draw(g) {
    if (!g.bag.length) {
      g.bag = KINDS.slice();
      for (var i = g.bag.length - 1; i > 0; i--) {
        var j = Math.floor(g.random() * (i + 1)), t = g.bag[i];
        g.bag[i] = g.bag[j]; g.bag[j] = t;
      }
    }
    return g.bag.shift();
  }
  function newGame(level, fall, random) {
    var g = {
      level: level, goal: LEVELS[level].goal, fall: fall, random: random,
      board: emptyRows(H), piece: null, next: '', bag: [],
      lines: 0, helps: 0, status: 'playing', effect: null, clock: 0,
      rest: 0,                                          // 10ms 가 안 되어 다음 프레임으로 넘긴 시간
      held: [], side: null, sideLeft: 0, fast: false, fastLeft: 0,
      quiet: 0                                          // 입력 없이 놓인 블록이 이어진 수
    };
    g.next = draw(g);
    nextPiece(g);
    return g;
  }
  function nextPiece(g) {
    g.piece = spawn(g.next);
    g.next = draw(g);
    g.fallen = 0;                                       // 지난 낙하 시간
    g.landed = 0;                                       // 닿아 있던 시간
    g.touched = false;                                  // 한 번이라도 닿았는지
    g.resets = 0;                                       // 닿은 시간을 다시 센 횟수
    g.used = false;                                     // 이 블록이 나온 뒤 새로 누른 적이 있는지
    g.fast = false;                                     // 새로 눌러야 다시 빨라진다
    g.sideLeft = SIDE_WAIT;                             // 새 블록이 벽까지 밀려가지 않게 다시 기다린다
  }

  // ---------- 움직이기 ----------
  // 아이가 움직인 것. 닿은 뒤에 성공하면 닿은 시간을 다시 센다
  function tryMove(g, p) {
    if (!fits(g.board, p)) return false;
    g.piece = p;
    if (g.touched && g.resets < LOCK_RESETS) { g.resets++; g.landed = 0; }
    return true;
  }
  function shift(g, dx) { return tryMove(g, moved(g.piece, dx, 0)); }
  function turn(g) {
    if (g.piece.kind === 'O') return false;
    return KICKS.some(function (k) { return tryMove(g, moved(g.piece, k[0], k[1], 1)); });
  }
  function drop(g) {
    var p = moved(g.piece, 0, 1);
    if (fits(g.board, p)) g.piece = p;
  }

  // ---------- 버튼 ----------
  // by 는 누른 손가락(또는 'key'). 한 버튼을 두 손가락으로 누르면 둘 다 떼어야 뗀 것이다.
  function isHeld(g, button) { return g.held.some(function (h) { return h.button === button; }); }
  function follow(g, side) { g.side = side; g.sideLeft = SIDE_WAIT; }
  function press(g, button, by) {
    if (g.status !== 'playing') return;
    var already = isHeld(g, button), still = !!g.effect;  // 효과 중에는 누름만 기록한다
    g.held.push({ button: button, by: by });
    g.used = true;
    if (already) return;
    if (button === 'left' || button === 'right') {
      follow(g, button);
      if (!still) shift(g, button === 'left' ? -1 : 1);
    } else if (!still) {
      if (button === 'rotate') turn(g);
      else { drop(g); g.fast = true; g.fastLeft = DOWN_WAIT; }
    }
  }
  function release(g, button, by) {
    g.held = g.held.filter(function (h) { return h.button !== button || h.by !== by; });
    if (isHeld(g, button)) return;
    if (button === 'down') g.fast = false;
    if (button === g.side) {
      var other = button === 'left' ? 'right' : 'left';
      follow(g, isHeld(g, other) ? other : null);
    }
  }
  function releaseAll(g) { g.held = []; g.side = null; g.fast = false; }

  // ---------- 시간 ----------
  function tick(g, events) {
    g.clock += TICK;
    if (g.effect) {
      if ((g.effect.left -= TICK) <= 0) { g.effect = null; g.sideLeft = SIDE_WAIT; }
      return;
    }
    if (g.status !== 'playing') return;
    if (g.side && (g.sideLeft -= TICK) <= 0) {
      g.sideLeft = SIDE_REPEAT;
      shift(g, g.side === 'left' ? -1 : 1);
    }
    if (!fits(g.board, moved(g.piece, 0, 1))) {
      g.fallen = 0;
      g.touched = true;
      if ((g.landed += TICK) >= LOCK) lock(g, events);
    } else if (g.fast) {                                // 빠른 동안 원래 낙하 시간은 멈춰 있다
      if ((g.fastLeft -= TICK) <= 0) { g.fastLeft = DOWN_REPEAT; drop(g); }
    } else if ((g.fallen += TICK) >= g.fall) {
      g.fallen = 0;
      drop(g);
    }
  }
  function without(board, rows) {
    return emptyRows(rows.length).concat(board.filter(function (_, y) { return rows.indexOf(y) < 0; }));
  }
  function startEffect(g, type, before, rows) {
    g.effect = { type: type, left: EFFECT[type], before: before, rows: rows };
  }
  // 놓이는 순간의 일은 한 번에 계산한다. 효과가 나오는 중에 화면이 닫혀도 잃는 것이 없다
  function lock(g, events) {
    cells(g.piece).forEach(function (c) { g.board[c[1]][c[0]] = g.piece.kind; });
    events.push('lock');
    g.quiet = g.used ? 0 : g.quiet + 1;

    var before = g.board, full = [], kept = [];
    before.forEach(function (row, y) { (row.every(Boolean) ? full : kept).push(y); });
    if (full.length) {
      g.board = without(before, full);
      g.lines += full.length;
      startEffect(g, 'clear', before, full);
      events.push('clear');
    }
    if (g.lines >= g.goal) return finish(g, events);     // 이긴 순간에는 도와주지 않는다

    nextPiece(g);
    if (!fits(g.board, g.piece)) {
      var rows = full.concat(kept.slice(-HELP_ROWS)).sort(function (a, b) { return a - b; });
      g.board = without(before, rows);
      g.lines++;
      g.helps++;
      startEffect(g, 'help', before, rows);
      events.push('help');
      if (g.lines >= g.goal) return finish(g, events);
    }
    if (g.quiet >= QUIET_MAX) { g.status = 'idle'; releaseAll(g); events.push('idle'); }
  }
  function finish(g, events) {
    g.status = 'done';
    g.piece = null;
    releaseAll(g);
    events.push('done');
  }
  function resume(g) {
    if (g.status === 'idle') { g.status = 'playing'; g.quiet = 0; }
  }
  // 지난 프레임 뒤로 흐른 시간을 넣으면 그 사이 일어난 일을 순서대로 준다
  function frame(g, ms) {
    var events = [];
    if (!(ms > 0)) return events;
    if (ms > LONG_STOP) { releaseAll(g); return events; }
    g.rest += Math.min(ms, MAX_FRAME);
    while (g.rest >= TICK - 1e-6) { g.rest -= TICK; tick(g, events); }   // 1e-6: 소수 오차
    return events;
  }

  root.Stack = {
    KINDS: KINDS, LEVELS: LEVELS,
    spawn: spawn, cells: cells, draw: draw, newGame: newGame, shift: shift, turn: turn,
    press: press, release: release, releaseAll: releaseAll, frame: frame, resume: resume
  };
})(self);
