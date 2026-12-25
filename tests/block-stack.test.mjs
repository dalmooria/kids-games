import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { self: {} };
vm.runInNewContext(readFileSync(new URL('../games/block-stack/rules.js', import.meta.url), 'utf8'), ctx);
const S = ctx.self.Stack;
const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m); // vm 배열은 deepEqual 이 실패한다
const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const game = (level = 'slow', kind = 'T') => { const g = S.newGame(level, S.LEVELS[level].fall, rng(7)); g.piece = S.spawn(kind); return g; };
const run = (g, ms, step = 10) => { const ev = []; for (let t = 0; t < ms; t += step) ev.push(...S.frame(g, step)); return ev; };
const floor = (g) => { const y = Math.max(...S.cells(g.piece).map((c) => c[1])); g.piece.y += 21 - y; };
const fill = (g, y, gap = []) => { g.board[y] = Array.from({ length: 10 }, (_, x) => (gap.includes(x) ? '' : 'O')); };

test('블록이 나오는 칸', () => {
  const want = { I: [[3, 2], [4, 2], [5, 2], [6, 2]], O: [[4, 2], [5, 2], [4, 3], [5, 3]], T: [[4, 2], [3, 3], [4, 3], [5, 3]], S: [[4, 2], [5, 2], [3, 3], [4, 3]],
    Z: [[3, 2], [4, 2], [4, 3], [5, 3]], J: [[3, 2], [3, 3], [4, 3], [5, 3]], L: [[5, 2], [3, 3], [4, 3], [5, 3]] };
  for (const k of S.KINDS) same(S.cells(S.spawn(k)), want[k], k);
});
test('7종이 한 묶음에 한 번씩 나온다', () => {
  const g = S.newGame('slow', 1000, rng(3)), first = [g.piece.kind, g.next, ...g.bag]; g.bag = [];
  const second = Array.from({ length: 7 }, () => S.draw(g));
  for (const bag of [first, second]) same([...bag].sort(), [...S.KINDS].sort());
});
test('네모를 뺀 모든 블록은 바닥과 양쪽 벽에서 네 방향으로 돈다', () => {
  for (const k of S.KINDS) for (let r = 0; r < 4; r++) for (let x = -2; x < 10; x++) {
    const g = game('slow', k); g.piece = { kind: k, r, x, y: 5 };
    if (S.cells(g.piece).some(([cx]) => cx < 0 || cx > 9)) continue;
    floor(g); assert.equal(S.turn(g), k !== 'O', `${k} r${r} x${x}`);
  }
});
test('나온 자리 바로 아래가 막힌 막대는 22줄 위로 나가면서 돌지 않는다', () => {
  const g = game('slow', 'I'); fill(g, 3, [9]); assert.equal(S.turn(g), false); same(g.piece, S.spawn('I'));
});
test('무엇을 눌러도 벽, 블록, 22줄 위로 나가지 않는다', () => {
  const rand = rng(11);
  for (let n = 0; n < 300; n++) {
    const g = game('slow', S.KINDS[n % 7]); for (let y = 4; y < 22; y++) fill(g, y, [Math.floor(rand() * 10), Math.floor(rand() * 10)]);
    for (let i = 0; i < 30; i++) {
      [() => S.turn(g), () => S.shift(g, -1), () => S.shift(g, 1)][Math.floor(rand() * 3)]();
      for (const [x, y] of S.cells(g.piece)) assert.ok(x >= 0 && x < 10 && y >= 0 && y < 22 && !g.board[y][x]);
    }
  }
});
test('천천히는 1초에 한 칸, 닿고 0.7초 뒤에 놓인다', () => {
  const g = game(); run(g, 990); assert.equal(g.piece.y, 2); run(g, 10); assert.equal(g.piece.y, 3);
  assert.ok(!run(g, 17690).includes('lock')); assert.ok(run(g, 10).includes('lock'));
});
test('내리기: 누르면 바로 한 칸, 0.15초 뒤부터 0.08초에 한 칸, 떼면 원래 속도', () => {
  const g = game(); S.press(g, 'down', 'a'); assert.equal(g.piece.y, 3);
  run(g, 140); assert.equal(g.piece.y, 3); run(g, 260); assert.equal(g.piece.y, 7);
  S.release(g, 'down', 'a'); run(g, 990); assert.equal(g.piece.y, 7); run(g, 10); assert.equal(g.piece.y, 8);
});
test('내리기를 누른 채 놓이면 다음 블록은 보통 속도, 새로 누르면 빨라진다', () => {
  const g = game(); S.press(g, 'down', 'a'); assert.ok(run(g, 2200).includes('lock'));
  g.piece = S.spawn('T'); const y = g.piece.y; run(g, 500); assert.equal(g.piece.y, y);
  S.release(g, 'down', 'a'); S.press(g, 'down', 'a'); assert.equal(g.piece.y, y + 1);
});
test('옆으로: 바로 한 칸, 0.25초 뒤부터 0.08초마다. 함께 누르면 나중 쪽', () => {
  const g = game(); S.press(g, 'right', 'a'); assert.equal(g.piece.x, 4);
  run(g, 240); assert.equal(g.piece.x, 4); run(g, 10); assert.equal(g.piece.x, 5); run(g, 80); assert.equal(g.piece.x, 6);
  S.press(g, 'left', 'b'); assert.equal(g.piece.x, 5); S.release(g, 'left', 'b'); run(g, 240); assert.equal(g.piece.x, 5); run(g, 10); assert.equal(g.piece.x, 6);
});
test('옆으로 누른 채 다음 블록이 나오면 0.25초를 다시 기다린다', () => {
  const g = game('slow', 'O'); floor(g); S.press(g, 'left', 'a'); while (!S.frame(g, 10).includes('lock'));
  const x = g.piece.x; run(g, 240); assert.equal(g.piece.x, x); run(g, 10); assert.equal(g.piece.x, x - 1);
});
test('손가락 두 개는 둘 다 떼어야 뗀 것이고, 두 번째는 움직이지 않는다', () => {
  const g = game(); S.press(g, 'right', 1); S.press(g, 'right', 2); assert.equal(g.piece.x, 4);
  S.release(g, 'right', 1); run(g, 250); assert.equal(g.piece.x, 5); S.release(g, 'right', 2); run(g, 500); assert.equal(g.piece.x, 5);
});
test('막힌 이동과 네모 돌리기는 0.7초를 다시 세지 않는다', () => {
  const g = game('slow', 'O'); g.piece.x = 0; floor(g); run(g, 600);
  S.press(g, 'left', 'a'); S.press(g, 'rotate', 'b'); assert.ok(run(g, 100).includes('lock'));
});
test('성공한 이동은 15번까지만 다시 센다', () => {
  const g = game('slow', 'O'); floor(g); let t = 0;
  for (let i = 0; ; i++) { const ev = run(g, 600); t += 600; if (ev.includes('lock')) break; S.press(g, i % 2 ? 'left' : 'right', 'a'); S.release(g, i % 2 ? 'left' : 'right', 'a'); }
  assert.equal(t, 600 * 17);
});
test('돌리기를 계속 눌러도 닿은 뒤 10초 안에 놓인다', () => {
  for (const k of S.KINDS) for (const every of [100, 200, 300, 500]) {
    const g = game('slow', k); floor(g); let t = 0, done = false;
    for (; !done && t < 20000; t += 10) { if (t % every === 0) { S.press(g, 'rotate', 'a'); S.release(g, 'rotate', 'a'); } done = S.frame(g, 10).includes('lock'); }
    assert.ok(t <= 10000, `${k} ${every}ms: ${t}ms`);
  }
});
test('60Hz와 90Hz로 나눠 흘려도 같고, 오래 멈췄다 돌아오면 움직이지 않는다', () => {
  const play = (hz) => { const g = game('normal'); let at = 0; for (let i = 0; i < hz * 16; i++) if (S.frame(g, 1000 / hz).includes('lock')) at = g.clock; return [at, g.clock]; };
  const a = play(60), b = play(90); assert.ok(a[0] > 0); assert.ok(Math.abs(a[0] - b[0]) <= 10); assert.ok(Math.abs(a[1] - b[1]) <= 10);
  const g = game(); S.press(g, 'right', 'a'); const p = { ...g.piece }; S.frame(g, 251); same(g.piece, p); run(g, 500); assert.equal(g.piece.x, p.x);
  const h = game(); S.frame(h, 200); assert.equal(h.clock, 50); for (const ms of [0, -5, NaN]) S.frame(h, ms); assert.equal(h.clock, 50);
});
test('효과 중: 움직이지 않고, 뗀 버튼은 남지 않고, 누르고 있던 것은 끝난 뒤 다시 센다', () => {
  const clearing = () => { const g = game('slow', 'I'); fill(g, 21, [3, 4, 5, 6]); floor(g); return g; };
  let g = clearing(); S.press(g, 'down', 'a'); S.press(g, 'left', 'b'); S.release(g, 'left', 'b'); g.piece.x = 3; run(g, 700); assert.equal(g.effect.type, 'clear'); assert.equal(g.effect.left, 350);
  S.release(g, 'down', 'a'); const at = { ...g.piece };
  S.press(g, 'rotate', 'c'); S.release(g, 'rotate', 'c'); S.press(g, 'left', 'd'); S.release(g, 'left', 'd'); S.press(g, 'down', 'e');
  run(g, 350); assert.equal(g.effect, null); same(g.piece, at); run(g, 990); assert.equal(g.piece.y, at.y); // 효과 중에 누른 내리기는 빨라지지 않는다
  g = clearing(); run(g, 700); S.press(g, 'right', 'a'); run(g, 350); const x = g.piece.x; run(g, 240); assert.equal(g.piece.x, x); run(g, 10); assert.equal(g.piece.x, x + 1);
});
test('1줄과 4줄을 지우면 위의 줄이 내려오고, 보이지 않는 줄도 같다', () => {
  let g = game('normal', 'I'); fill(g, 21, [3, 4, 5, 6]); g.board[20][0] = 'Z'; floor(g); run(g, 700);
  assert.equal(g.lines, 1); assert.equal(g.board[21][0], 'Z'); assert.equal(g.board[20][0], ''); same(g.effect.rows, [21]);
  g = game('normal', 'I'); for (let y = 18; y < 22; y++) fill(g, y, [0]); g.board[17][5] = 'Z'; g.piece = { kind: 'I', r: 1, x: -2, y: 18 }; run(g, 700);
  assert.equal(g.lines, 4); assert.equal(g.board[21][5], 'Z'); assert.equal(g.board.flat().filter(Boolean).length, 1);
  g = game('normal', 'I'); fill(g, 1, [0]); fill(g, 2, [0]); g.board[5][0] = 'Z'; g.piece = { kind: 'I', r: 1, x: -2, y: 1 }; run(g, 700); assert.equal(g.lines, 2);
});
test('목표를 넘겨도 끝나고, 이긴 순간에는 나올 칸이 막혀 있어도 도와주지 않는다', () => {
  let g = game('slow', 'I'); g.lines = 2; for (let y = 18; y < 22; y++) fill(g, y, [0]);
  g.piece = { kind: 'I', r: 1, x: -2, y: 18 }; run(g, 700); assert.equal(g.status, 'done'); assert.equal(g.lines, 6); assert.equal(g.piece, null);
  g = game('slow', 'I'); g.lines = 2; for (let y = 1; y < 21; y++) fill(g, y, [0, 9]); fill(g, 21, [0]);
  g.piece = { kind: 'I', r: 1, x: -2, y: 18 }; same(run(g, 700), ['lock', 'clear', 'done']); assert.equal(g.lines, 3); assert.equal(g.helps, 0);
});
test('나올 칸이 막히면 아래 4줄을 치우고 모은 줄이 1 늘어난다', () => {
  const g = game('slow', 'O'); for (let y = 4; y < 22; y++) fill(g, y, [9]); g.board[17][0] = 'Z'; g.next = 'T'; const ev = run(g, 700);
  same(ev, ['lock', 'help']); assert.equal(g.lines, 1); assert.equal(g.helps, 1); assert.equal(g.effect.type, 'help'); assert.equal(g.effect.left, 500);
  assert.equal(g.board[21][0], 'Z'); assert.equal(g.piece.kind, 'T'); assert.equal(g.status, 'playing');
  const h = game('slow', 'O'); for (let y = 4; y < 22; y++) fill(h, y, [9]); h.lines = 2; same(run(h, 700), ['lock', 'help', 'done']);
});
test('아무렇게나 놓아도 한 판은 블록 85개, 105개 안에 끝난다', () => {
  for (const [level, max] of [['slow', 85], ['normal', 105]]) for (let n = 1; n <= 40; n++) {
    const g = S.newGame(level, S.LEVELS[level].fall, rng(n)), rand = rng(n + 99); let blocks = 0;
    while (g.status !== 'done') {
      const b = ['left', 'right', 'rotate'][Math.floor(rand() * 3)]; for (let i = Math.floor(rand() * 6); i > 0; i--) { S.press(g, b, 'a'); S.release(g, b, 'a'); }
      S.press(g, 'down', 'a'); let ev = []; while (!ev.includes('lock')) ev = S.frame(g, 10); S.release(g, 'down', 'a'); blocks++; assert.ok(blocks <= max);
    }
  }
});
test('입력 없이 블록 두 개가 놓이면 멈추고, 계속하기 뒤에는 0부터 센다', () => {
  const g = game(), lockOne = () => { floor(g); return run(g, 700); };
  assert.ok(!lockOne().includes('idle')); S.press(g, 'left', 'a'); S.release(g, 'left', 'a'); assert.ok(!lockOne().includes('idle'));
  assert.ok(!lockOne().includes('idle')); assert.ok(lockOne().includes('idle')); assert.equal(g.status, 'idle');
  const p = { ...g.piece }; S.press(g, 'left', 'a'); run(g, 5000); same(g.piece, p);
  S.resume(g); assert.ok(!lockOne().includes('idle')); assert.ok(lockOne().includes('idle'));
});
test('누르고만 있는 것은 입력으로 치지 않는다', () => {
  const g = game('slow', 'O'); S.press(g, 'left', 'a'); floor(g); while (!S.frame(g, 10).includes('lock')); 
  floor(g); while (!S.frame(g, 10).includes('lock')); assert.equal(g.status, 'playing'); floor(g); while (!S.frame(g, 10).includes('lock')); assert.equal(g.status, 'idle');
});
test('판이 끝난 뒤에 누르거나 시간이 흘러도 아무 일이 없다', () => {
  const g = game('slow', 'I'); fill(g, 21, [3, 4, 5, 6]); g.lines = 2; floor(g); run(g, 700); assert.equal(g.status, 'done');
  for (const b of ['left', 'right', 'down', 'rotate']) { S.press(g, b, 'a'); S.release(g, b, 'a'); }
  same(run(g, 1000), []); assert.equal(g.effect, null); S.resume(g); assert.equal(g.status, 'done'); assert.equal(g.lines, 3);
});
test('별과 다음 판 속도', () => {
  same([0, 1, 2, 5].map(S.stars), [3, 2, 1, 1]);
  same([[800, 3], [800, 2], [800, 1], [400, 3], [1000, 1]].map(([f, s]) => S.nextFall(f, s)), [700, 800, 900, 400, 1000]);
});
const reload = (st) => S.readStore(JSON.stringify(st));
test('놓기, 줄 지우기, 도와주기 직후에 저장한 판을 그대로 이어 한다', () => {
  const lock = game(); floor(lock); const clear = game('slow', 'I'); fill(clear, 21, [3, 4, 5, 6]); floor(clear);
  const help = game('slow', 'O'); for (let y = 4; y < 22; y++) fill(help, y, [9]);
  for (const g of [lock, clear, help]) {
    run(g, 700); const b = S.startGame(reload(S.record(S.emptyStore(), g)), 'slow', rng(1));
    for (const f of ['board', 'next', 'bag', 'lines', 'helps', 'fall', 'goal']) same(b[f], g[f], f);
    same(b.piece, S.spawn(g.piece.kind)); assert.equal(b.effect, null); assert.equal(b.status, 'playing');
  }
});
test('판이 끝나면 별, 속도, 하던 판 지우기를 한 번에 기록하고 다른 난이도는 그대로 둔다', () => {
  const slow = game(); floor(slow); run(slow, 700); let st = S.record(S.emptyStore(), slow);
  const g = game('normal', 'I'); fill(g, 21, [3, 4, 5, 6]); g.lines = 4; floor(g); run(g, 700); assert.equal(g.status, 'done');
  st = reload(S.record(st, g)); assert.equal(st.stars.normal, 3); assert.equal(st.fall, 700); assert.equal(st.games.normal, null); assert.ok(st.games.slow); assert.equal(st.stars.slow, 0);
  assert.equal(S.startGame(st, 'normal', rng(1)).fall, 700); assert.equal(S.startGame(st, 'slow', rng(1)).fall, 1000);
  const end = game('slow', 'I'); fill(end, 21, [3, 4, 5, 6]); end.lines = 2; floor(end); run(end, 700); st = S.record(st, end);
  assert.equal(st.stars.slow, 3); assert.equal(st.games.slow, null); assert.equal(st.fall, 700); // 천천히는 보통의 속도를 바꾸지 않는다
});
test('깨진 항목만 버린다', () => {
  const mk = () => { let st = S.emptyStore(); for (const l of ['slow', 'normal']) { const g = game(l); floor(g); run(g, 700); st = S.record(st, g); } st.stars = { slow: 4, normal: 9 }; st.fall = 600; return JSON.parse(JSON.stringify(st)); };
  for (const t of ['', 'null', '{', '[]', '{"v":2}', null]) same(S.readStore(t), S.emptyStore(), String(t));
  for (const v of [0, 300, 1100, null, 'x', 450.5]) { const s = mk(); s.fall = v; const r = reload(s); assert.equal(r.fall, 800); assert.equal(r.stars.normal, 9); assert.ok(r.games.slow); }
  for (const v of [-1, 1.5, null, '3']) { const s = mk(); s.stars.slow = v; const r = reload(s); assert.equal(r.stars.slow, 0); assert.equal(r.stars.normal, 9); }
  const bad = [(g) => g.board.pop(), (g) => { g.board[3] = '...'; }, (g) => { g.board[21] = 'OOOOOOOOOO'; }, (g) => { g.board[5] = 'X.........'; }, (g) => { g.board[3] = '...TTTT...'; g.board[2] = '...TTTT...'; },
    (g) => { g.lines = 3; }, (g) => { g.helps = g.lines + 1; }, (g) => { g.piece = 'Q'; }, (g) => { g.next = ''; }, (g) => { g.bag = 'TT'; }, (g) => { delete g.board; }];
  bad.forEach((f, i) => { const s = mk(); f(s.games.slow); const r = reload(s); assert.equal(r.games.slow, null, 'bad ' + i); assert.ok(r.games.normal); assert.equal(r.stars.slow, 4); });
});
test('화면 크기 계산', () => {
  same([[1216, 800], [1216, 740], [1216, 640]].map(([w, h]) => { const l = S.layout(w, h); return [l.cell, l.button, l.portrait]; }), [[37, 148, false], [34, 137, false], [29, 118, false]]);
  assert.equal(S.layout(800, 1216).portrait, true);
});
test('멈출 자리는 한쪽이 먼저 걸리는 곳이고, 지금 블록은 그대로 있다', () => {
  const g = game('slow', 'O'); g.board[20][4] = 'Z';
  same(S.landing(g), { kind: 'O', r: 0, x: 4, y: 18 }); same(g.piece, S.spawn('O'));
});
