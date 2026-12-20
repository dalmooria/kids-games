import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { self: {}, Math, JSON, Object, Number, String, Array, isFinite };
vm.runInNewContext(readFileSync(new URL('../shared/coins.js', import.meta.url), 'utf8'), ctx);
const C = ctx.self.Coins, D = '2026-12-20', N = '2026-12-21';
const items = (ok) => Array.from({ length: 5 }, (_, i) => ({ key: 'q' + i, ok: i < ok }));
const R = (ok) => ({ game: 'learn-math', mode: 'count', items: items(ok) });
const now = (s, k = 'k1', d = D) => C.coins(s, C.wallet(s, k, d));

test('하루 10코인, 쓴 만큼만 초 단위로 줄어든다', () => {
  const s = C.defaults(); assert.equal(now(s), 10);
  C.spend(s, 'k1', 'play', 10, D);
  assert.equal(s.wallets.k1.sec, 1790); assert.equal(now(s), 10);
  C.spend(s, 'k1', 'play', 170, D); assert.equal(now(s), 9);
});
test('아이별 지갑은 서로 독립', () => {
  const s = C.defaults(); C.spend(s, 'k1', 'play', 1800, D);
  assert.equal(C.gate(s, 'k1', 'play', D), 'empty'); assert.equal(C.gate(s, 'k1', 'earn', D), 'ok');
  assert.equal(C.gate(s, 'k2', 'play', D), 'ok'); assert.equal(now(s, 'k2'), 10);
});
test('날이 바뀌면 10개로(이월 없음), 날짜를 되돌리면 다시 주지 않음', () => {
  const s = C.defaults(); C.spend(s, 'k1', 'play', 600, D); assert.equal(now(s, 'k1', N), 10);
  C.spend(s, 'k1', 'play', 1800, N); assert.equal(now(s, 'k1', D), 0); assert.equal(now(s, 'k1', N), 0);
});
test('4개 이상 맞히면 1코인, 3개는 0, 하루 10개까지', () => {
  const s = C.defaults();
  assert.equal(C.round(s, 'k1', R(3), D).granted, 0); assert.equal(now(s), 10);
  for (let i = 0; i < 10; i++) assert.equal(C.round(s, 'k1', R(4), D).granted, 1);
  const r = C.round(s, 'k1', R(5), D); assert.equal(r.granted, 0); assert.equal(r.capped, true); assert.equal(now(s), 20);
  assert.equal(C.round(s, 'k1', { game: 'x', mode: 'y', items: items(5).slice(0, 4) }, D).granted, 0);
});
test('하루 화면 시간은 놀이와 공부를 합쳐 90분', () => {
  const s = C.defaults(); C.adjust(s, 'k1', 50, D);
  C.spend(s, 'k1', 'play', 4000, D); C.spend(s, 'k1', 'earn', 1400, D);
  assert.equal(C.gate(s, 'k1', 'play', D), 'max'); assert.equal(C.gate(s, 'k1', 'earn', D), 'max');
});
test('직접 주기, 빼기, 보고서', () => {
  const s = C.defaults(); C.adjust(s, 'k1', 2, D); assert.equal(now(s), 12); C.adjust(s, 'k1', -99, D); assert.equal(now(s), 0);
  C.round(s, 'k1', R(4), D); const r = C.report(s, 'k1', [D, N]);
  assert.equal(r.days[0].ok, 4); assert.equal(r.missed[0].key, 'q4'); assert.equal(r.days[1].rounds, 0);
});
test('깨진 저장값, 범위를 벗어난 설정', () => {
  assert.equal(C.parse('{bad').settings.dailyCoins, 10); assert.equal(C.parse('null').kids.length, 1);
  assert.equal(C.parse('{"v":1,"settings":{"minPerCoin":0}}').settings.minPerCoin, 1);
});
test('PIN', () => {
  const s = C.defaults(); C.setPin(s, '4821'); assert.equal(C.checkPin(s, '4821', 0), 'ok');
  for (let i = 0; i < 4; i++) assert.equal(C.checkPin(s, '0000', 1), 'no');
  assert.equal(C.checkPin(s, '0000', 1), 'wait'); assert.equal(C.checkPin(s, '4821', 2), 'wait'); assert.equal(C.checkPin(s, '4821', 61002), 'ok');
});
test('두 아이로 저장된 기기는 더 많이 논 아이의 기록을 이어 쓴다', () => {
  const kids = [{ id: 'k1', name: '첫째' }, { id: 'k2', name: '나나', start: { 'learn-math': 3 } }];
  const s = C.parse(JSON.stringify({ v: 1, kids, wallets: { k2: { day: D, sec: 300, earned: 2, screen: 5 } }, sessions: { k2: [{ sid: 'a', sec: 90 }] } }));
  assert.equal(s.kids.length, 1); assert.equal(s.kids[0].name, '나나'); assert.equal(now(s, s.kids[0].id), 2);
  assert.equal(C.parse(JSON.stringify({ v: 1, kids })).kids[0].name, '');
  assert.equal(C.parse(JSON.stringify({ v: 1, wallets: { k2: {} }, sessions: { k2: [{ sec: 9 }] } })).kids[0].id, 'k2');
});
