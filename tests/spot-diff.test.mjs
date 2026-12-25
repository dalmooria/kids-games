import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { self: {} };
const load = (f) => vm.runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
['shared/coins.js', 'games/spot-diff/scenes.js', 'games/spot-diff/rules.js'].forEach(load);
const D = ctx.self.SpotScenes, R = ctx.self.SpotRules, C = ctx.self.Coins;

// 다른 환경(vm)에서 만든 배열은 deepEqual 이 실패하므로 글자로 바꿔 비교한다
const J = JSON.stringify, ZONES = ['top', 'mid', 'low'], LEARN = ['count', 'clock', 'number', 'letter'];
const tally = (list) => list.reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {});
function rng(seed) { // 씨앗이 같으면 늘 같은 난수
  let a = seed * 7919;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// 두 물건이 한 가지만 다를 때 그 종류. 두 가지 이상 다르면 실패한다
function change(x, y) {
  if (!x || !y) return 'only';
  if (x.id !== y.id) { assert.equal(J({ ...x, id: 0 }), J({ ...y, id: 0 })); return 'swap'; }
  const keys = ['color', 'scale', 'flip', 'v', 'item'].filter((k) => x[k] !== y[k]);
  assert.equal(keys.length, 1, J([x, y]));
  return { color: 'color', scale: 'size', flip: 'flip', v: x.id }[keys[0]];
}

// ---------- 장면 데이터 ----------
test('장면 4개, 자리 14개가 겹치지 않고 그림 안에 있다', () => {
  assert.equal(D.SCENES.length, 4);
  D.SCENES.forEach((s) => {
    assert.equal(s.slots.length, 14, s.id);
    s.slots.forEach((p, i) => {
      assert.ok(p.x >= 55 && p.x <= 545 && p.y >= 55 && p.y <= 485, s.id + i);
      s.slots.slice(i + 1).forEach((q) => assert.ok(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= 118, s.id + i));
    });
  });
});
test('색 짝은 정한 네 가지뿐이다', () => {
  assert.equal(J(D.COLOR_PAIRS), J([['red', 'blue'], ['yellow', 'blue'], ['yellow', 'purple'], ['orange', 'blue']]));
});
test('이모지는 오래된 기기에도 있는 글자 하나이고, 바꿀 짝은 같은 구역에서 서로를 가리킨다', () => {
  const emoji = Object.values(D.THINGS).filter((t) => t.e).map((t) => t.e).concat(Array.from(D.COUNT_ITEMS));
  emoji.forEach((e) => { assert.match(e, /^\p{Emoji_Presentation}$/u); assert.ok(e.codePointAt(0) < 0x1fa00, e); });
  D.SCENES.forEach((s) => ZONES.forEach((z) => {
    assert.ok(s.things[z].length >= 4, s.id + z);
    s.things[z].forEach((id) => { const w = D.THINGS[id].swap; if (w) { assert.equal(D.THINGS[w].swap, id); assert.ok(s.things[z].includes(w), id); } });
  }));
});

// ---------- 1, 2단계 문제 만들기 ----------
function checkRound(r, stage) {
  const s = D.SCENES.find((x) => x.id === r.scene), differ = r.a.map((x, i) => (J(x) === J(r.b[i]) ? -1 : i)).filter((i) => i >= 0);
  assert.equal(r.a.length, 14); assert.equal(r.b.length, 14);
  assert.equal(J(differ), J(r.diffs.map((d) => d.slot).sort((x, y) => x - y))); assert.equal(differ.length, 5);
  r.diffs.forEach((d) => {
    const x = r.a[d.slot], y = r.b[d.slot];
    assert.equal(change(x, y), d.type); assert.equal(J(R.label(d.type, x, y)), J({ key: d.key, say: d.say }));
    if (d.type === 'color') assert.ok(D.COLOR_PAIRS.some((p) => p.includes(x.color) && p.includes(y.color)));
    if (d.type === 'size') assert.equal(J([x.scale || 1, y.scale || 1].sort()), '[0.65,1]');
    if (d.type === 'flip') assert.ok(D.THINGS[x.id].flip);
    if (d.type === 'swap') assert.equal(D.THINGS[x.id].swap, y.id);
    if (d.type === 'count') { assert.equal(Math.abs(x.v - y.v), 1); assert.ok(Math.min(x.v, y.v) >= 3 && Math.max(x.v, y.v) <= 8); }
    if (d.type === 'clock') { const h = Math.abs(x.v - y.v), gap = Math.min(h, 12 - h); assert.ok(gap >= 2 && gap <= 4); }
    if (d.type === 'number') assert.ok(D.NUMBER_PAIRS.some((p) => p.includes(x.v) && p.includes(y.v)));
    if (d.type === 'letter') assert.ok(D.LETTER_PAIRS.some((p) => p.includes(x.v) && p.includes(y.v)));
  });
  const types = tally(r.diffs.map((d) => d.type)), learned = r.diffs.filter((d) => LEARN.includes(d.type)).length;
  if (stage === 'pic') { assert.equal(learned, 0); assert.ok(Math.max(...Object.values(types)) <= 2); }
  else { assert.equal(learned, 3); assert.equal(Object.keys(types).length, 5); }
  [r.a, r.b].forEach((pic) => {
    const ids = tally(pic.filter(Boolean).map((o) => o.id));
    if (stage === 'learn') assert.equal(J(LEARN.map((id) => ids[id])), '[2,1,2,2]'); // 접시, 시계, 문패, 간판
    pic.forEach((o, i) => { if (o && !LEARN.includes(o.id)) { assert.ok(ids[o.id] <= 2, o.id); assert.ok(s.things[s.slots[i].zone].includes(o.id), o.id); } });
  });
}
for (const stage of ['pic', 'learn']) test(stage + ' 단계를 1,000판 만들어도 규칙을 지키고 같은 장면이 연달아 나오지 않는다', () => {
  const rnd = rng(7), seen = {}; let last;
  for (let i = 0; i < 1000; i++) {
    const r = R.makeRound(stage, rnd, last); assert.notEqual(r.scene, last); checkRound(r, stage);
    last = r.scene; r.diffs.forEach((d) => { seen[d.type] = 1; });
  }
  assert.equal(Object.keys(seen).length, stage === 'pic' ? 5 : 9);
});
test('부모 기록과 읽어 주는 말은 작은 값부터 적는다', () => {
  const L = (t, x, y) => J(R.label(t, { v: x }, { v: y })), W = (key, say) => J({ key, say });
  assert.equal(L('count', 6, 5), W('개수 5/6', '하나는 5개, 하나는 6개!'));
  assert.equal(L('clock', 5, 3), W('시계 3시/5시', '하나는 3시, 하나는 5시!'));
  assert.equal(L('number', 12, 21), W('숫자 12/21', '하나는 12, 하나는 21!'));
  assert.equal(L('letter', '거', '가'), W('글자 가/거', '하나는 가, 하나는 거!'));
  assert.equal(J(['color', 'size', 'flip', 'swap', 'only'].map((t) => R.label(t, {}, {}))), J([
    { key: '그림: 색', say: '색이 달라요!' }, { key: '그림: 크기', say: '크기가 달라요!' }, { key: '그림: 방향', say: '보는 방향이 달라요!' },
    { key: '그림: 다른 물건', say: '서로 다른 그림이에요!' }, { key: '그림: 한쪽에만', say: '한쪽에만 있어요!' }]));
});
