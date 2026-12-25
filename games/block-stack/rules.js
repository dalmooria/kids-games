// 차곡차곡 블록 규칙. 화면, 소리, 저장소는 모른다 (npm test 로 확인한다).
(function (root) {
  'use strict';
  var W = 10, H = 22;                                   // 위의 두 줄(0, 1)은 화면에 보이지 않는다
  var KINDS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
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
      lines: 0, helps: 0, status: 'playing', effect: null, clock: 0
    };
    g.piece = spawn(draw(g));
    g.next = draw(g);
    return g;
  }

  // ---------- 움직이기 ----------
  function tryMove(g, p) {
    if (!fits(g.board, p)) return false;
    g.piece = p;
    return true;
  }
  function shift(g, dx) { return tryMove(g, moved(g.piece, dx, 0)); }
  function turn(g) {
    if (g.piece.kind === 'O') return false;
    return KICKS.some(function (k) { return tryMove(g, moved(g.piece, k[0], k[1], 1)); });
  }

  root.Stack = {
    KINDS: KINDS, LEVELS: LEVELS,
    spawn: spawn, cells: cells, draw: draw, newGame: newGame, shift: shift, turn: turn
  };
})(self);
