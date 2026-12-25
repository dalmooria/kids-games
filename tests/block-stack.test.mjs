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
