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
