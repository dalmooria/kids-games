import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { self: {} };
const load = (f) => vm.runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
['shared/coins.js', 'games/spot-diff/scenes.js', 'games/spot-diff/rules.js', 'games/spot-diff/draw.js'].forEach(load);
const D = ctx.self.SpotScenes, R = ctx.self.SpotRules, C = ctx.self.Coins, G = ctx.self.SpotDraw;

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

// ---------- 누르기, 힌트, 별 ----------
const all = [...Array(14).keys()];
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 부를 때마다 새 지갑을 쓴다. 함께 쓰면 하루 상한에 걸려 무엇이든 0이 된다
const coin = (list) => C.round(C.defaults(), 'k1', { game: 'spot-diff', mode: 'pic', items: list }, '2026-12-25').granted;
const start = (seed = 1) => { const r = R.makeRound('pic', rng(seed)), hit = r.diffs.map((d) => d.slot); return { p: R.newPlay(r), hit: [...hit], miss: all.filter((i) => !hit.includes(i)) }; };

test('누른 좌표를 자리로 바꾼다', () => {
  D.SCENES.forEach((s) => s.slots.forEach((q, i) => { assert.equal(R.slotAt(s.id, q.x, q.y), i); assert.equal(R.slotAt(s.id, q.x + 54, q.y - 54), i); }));
  assert.equal(R.slotAt(D.SCENES[0].id, -5, -5), -1);
});
test('같은 자리를 여러 번 눌러도 한 번으로 센다', () => {
  const { p, hit, miss } = start();
  assert.equal(R.tap(p, hit[0]), 'found'); assert.equal(R.tap(p, hit[0]), 'none');
  assert.equal(R.tap(p, miss[0]), 'wrong'); assert.equal(R.tap(p, miss[0]), 'none'); assert.equal(R.tap(p, -1), 'none');
  assert.equal(p.found.length, 1); assert.equal(p.wrong.length, 1); assert.equal(R.isDone(p), false);
});
test('힌트는 찾을 때까지 하나만 나오고, 다른 것을 먼저 찾아도 남는다', () => {
  const { p, hit } = start(), h = R.useHint(p, rng(3));
  assert.ok(hit.includes(h)); assert.equal(R.useHint(p, rng(4)), h); assert.equal(p.hinted.length, 1);
  const other = hit.find((s) => s !== h); assert.equal(R.tap(p, other), 'found'); assert.equal(p.hint, h);
  assert.equal(R.tap(p, h), 'found'); assert.equal(p.hint, -1);
  const next = R.useHint(p, rng(5)); assert.ok(hit.includes(next) && next !== h && next !== other);
  hit.forEach((s) => R.tap(p, s)); assert.equal(R.isDone(p), true); assert.equal(R.useHint(p, rng(6)), -1);
});
test('별: 힌트와 잘못 누른 물건의 모든 조합에서 별과 코인이 맞는다', () => {
  for (let h = 0; h <= 5; h++) for (let w = 0; w <= 9; w++) {
    const { p, hit, miss } = start(h * 10 + w + 1);
    miss.slice(0, w).forEach((s) => R.tap(p, s));
    for (let i = 0; i < h; i++) R.tap(p, R.useHint(p, rng(i))); hit.forEach((s) => R.tap(p, s));
    const list = R.items(p), stars = Math.max(0, 5 - h - Math.floor(w / 2)), lost = Math.min(5 - h, Math.floor(w / 2));
    assert.equal(list.length, 5); assert.equal(list.filter((i) => i.ok).length, stars, h + '/' + w);
    assert.equal(list.filter((i) => i.key === '짐작으로 누름').length, lost);
    assert.equal(coin(list), stars >= 4 ? 1 : 0);
  }
});
test('잘못 눌러 줄어든 별은 나중에 찾은 것부터 뺀다', () => {
  const { p, hit, miss } = start(); hit.forEach((s) => R.tap(p, s)); miss.slice(0, 2).forEach((s) => R.tap(p, s));
  assert.equal(J(R.items(p).map((i) => i.ok)), '[true,true,true,true,false]'); assert.equal(R.items(p)[0].key, p.round.diffs[0].key);
});
test('보지 않고 모두 누르면 코인을 거의 받지 못한다', () => {
  const rnd = rng(11), N = 20000, base = R.makeRound('pic', rnd); let got = 0;
  for (let t = 0; t < N; t++) { const p = R.newPlay(base); for (const s of shuffle([...all], rnd)) { R.tap(p, s); if (R.isDone(p)) break; } got += coin(R.items(p)); }
  assert.ok(got / N > 0.005 && got / N < 0.05, String(got / N)); // 0 이면 테스트가 잘못된 것이다
});

// ---------- 3단계 기억해서 찾기 ----------
test('기억 단계를 1,000판 만들어도 문제마다 한 자리만 바뀐다', () => {
  const rnd = rng(21);
  for (let t = 0; t < 1000; t++) {
    const qs = R.makeMemory(rnd); assert.equal(J(qs.map((q) => q.after.filter(Boolean).length)), '[4,4,5,5,6]');
    assert.equal(new Set(qs.map((q) => q.type)).size, 3);
    qs.forEach((q, i) => {
      if (i) assert.notEqual(q.scene, qs[i - 1].scene);
      const s = D.SCENES.find((x) => x.id === q.scene), shown = q.after.filter(Boolean).map((o) => o.id);
      assert.equal(J(q.after.map((o, k) => (J(o) === J(q.before[k]) ? -1 : k)).filter((k) => k >= 0)), J([q.slot])); assert.ok(q.after[q.slot]);
      if (q.type === 'new') assert.equal(q.before[q.slot], null); else assert.equal(change(q.before[q.slot], q.after[q.slot]), q.type);
      if (q.type === 'color') assert.ok(D.COLOR_PAIRS.some((p) => p.includes(q.before[q.slot].color) && p.includes(q.after[q.slot].color)));
      assert.equal(q.key, { color: '기억: 색', swap: '기억: 다른 물건', new: '기억: 새로 생긴 물건' }[q.type]);
      assert.equal(new Set(shown).size, shown.length);
      q.after.forEach((o, k) => { if (o) assert.ok(s.things[s.slots[k].zone].includes(o.id)); });
    });
  }
});
test('기억 단계: 처음에 맞히면 별, 틀리면 한 번 더, 또 틀리면 정답을 알려 준다', () => {
  const m = R.newMemory(R.makeMemory(rng(2))), q = () => m.qs[m.at], right = () => q().slot;
  const wrong = () => all.find((i) => q().after[i] && i !== right()), empty = () => all.find((i) => !q().after[i]);
  assert.equal(R.memTap(m, empty()), 'none'); assert.equal(R.memTap(m, -1), 'none'); assert.equal(R.memTap(m, right()), 'right');
  assert.equal(R.memTap(m, wrong()), 'again'); assert.equal(R.memTap(m, right()), 'right');
  assert.equal(R.memTap(m, wrong()), 'again'); assert.equal(R.memTap(m, wrong()), 'reveal');
  R.memPeek(m); assert.equal(R.memTap(m, right()), 'right'); assert.equal(R.memTap(m, right()), 'right');
  assert.equal(J(m.items.map((i) => i.ok)), '[true,false,false,false,true]'); assert.equal(m.items[0].key, m.qs[0].key); assert.equal(R.memTap(m, 0), 'none');
});

// ---------- 그리기 ----------
test('모든 물건을 그릴 수 있고, 물건과 색마다 다르게 보인다', () => {
  const ids = Object.keys(D.THINGS), seen = ids.map((id) => G.thing({ id, color: 'red' }));
  assert.equal(new Set(seen).size, ids.length); assert.equal(G.thing(null), '');
  ids.filter((id) => D.THINGS[id].paint).forEach((id) => assert.equal(new Set(Object.keys(D.COLORS).map((color) => G.thing({ id, color }))).size, 5, id));
  for (let v = 3; v <= 8; v++) assert.equal(G.thing({ id: 'count', v, item: '🍎' }).split('🍎').length - 1, v);
});
test('그려진 그림도 다른 점인 자리에서만 다르다', () => {
  const rnd = rng(31), differ = (x, y) => all.filter((i) => G.thing(x[i]) !== G.thing(y[i]));
  for (let t = 0; t < 500; t++) {
    for (const stage of ['pic', 'learn']) {
      const r = R.makeRound(stage, rnd); assert.equal(J(differ(r.a, r.b)), J(r.diffs.map((d) => d.slot).sort((x, y) => x - y)));
      [r.a, r.b].forEach((pic) => { const s = G.svg(r.scene, pic); assert.equal(s.split('data-slot=').length - 1, 14); assert.doesNotMatch(s, /undefined|NaN|null/); });
    }
    R.makeMemory(rnd).forEach((q) => assert.equal(J(differ(q.before, q.after)), J([q.slot])));
  }
});

// ---------- 손가락 ----------
test('손이 한꺼번에 닿거나 얹어 둔 손은 누른 것으로 세지 않는다', () => {
  const run = (...steps) => { const t = R.newTouches(), out = []; steps.forEach(([kind, id, at, slot]) => { if (kind === 'down') R.touchDown(t, id, slot, at); else out.push(R.touchUp(t, id, at)); }); return J(out); };
  assert.equal(run(['down', 1, 0, 3], ['up', 1, 2000]), '[3]'); // 혼자 누른 손가락은 오래 눌러도 된다
  assert.equal(run(['down', 1, 0, 3], ['up', 1, 80], ['down', 2, 90, 4], ['up', 2, 150]), '[3,4]'); // 빠르게 이어 누름
  assert.equal(run(['down', 1, 0, 3], ['down', 2, 150, 4], ['up', 1, 200], ['up', 2, 300]), '[3,4]'); // 두 손으로 번갈아
  assert.equal(run(['down', 1, 0, 3], ['down', 2, 20, 4], ['down', 3, 110, 5], ['up', 1, 150], ['up', 2, 160], ['up', 3, 170]), '[-1,-1,-1]'); // 손 전체
  assert.equal(run(['down', 1, 0, 3], ['down', 2, 900, 4], ['up', 2, 1000], ['down', 3, 1500, 5], ['up', 3, 1600], ['up', 1, 1900]), '[4,5,-1]'); // 손바닥을 얹고 누름
  assert.equal(run(['down', 1, 0, -1], ['down', 2, 20, 4], ['up', 2, 90], ['up', 1, 95], ['up', 9, 99]), '[-1,-1,-1]'); // 자리 밖에 함께 닿음, 모르는 손가락
});
