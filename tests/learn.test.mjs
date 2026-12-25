import test from 'node:test';
import assert from 'node:assert/strict';
import { openLearn } from './learn-page.mjs';

let n = 0;
const make = () => ({ key: 'q' + n++, ask: '?', show: '', say: [], picks: [{ t: '맞음', ok: true }, { t: '틀림', ok: false }] });
const quiz = { title: '퀴즈', icon: '🔢', lang: 'ko-KR', modes: [{ id: 'm1', name: '하나', icon: '1', make }] };
const oks = (m) => m.items.map((i) => (i.ok ? 1 : 0)).join('');

test('보기 고르기: 메뉴의 코인 안내', () => {
  assert.match(openLearn(quiz).text(), /5문제 중에 4개를 맞히면 🎟 코인 1개!/);
  assert.match(openLearn(quiz, { full: true }).text(), /오늘 받을 코인은 다 받았어요!/);
  assert.match(openLearn(quiz, { coins: false }).text(), /무엇을 해 볼까요\?/);
});
test('보기 고르기: 5개를 맞히면 코인을 알리고 결과를 보여 준다', () => {
  const p = openLearn(quiz); p.press('하나');
  for (let i = 0; i < 5; i++) { p.answer(true); p.tick(); }
  const m = p.sent.at(-1);
  assert.equal(m.type, 'earn-coin'); assert.equal(m.amount, 1); assert.equal(m.score, 5); assert.equal(m.mode, 'm1'); assert.equal(oks(m), '11111');
  assert.match(p.text(), /⭐⭐⭐⭐⭐참 잘했어요!5문제 중에 5개 맞혔어요\./);
  p.tell({ type: 'round-saved', granted: 1 }); assert.match(p.text(), /🎟 코인 1개를 받았어요!/);
});
test('보기 고르기: 틀린 문제는 한 번 더 풀고, 코인은 없다', () => {
  const p = openLearn(quiz); p.press('하나');
  for (let i = 0; i < 5; i++) { p.answer(i < 3); p.tick(); }
  assert.match(p.text(), /한 번 더!/); assert.equal(p.sent.length, 1);
  for (let i = 0; i < 2; i++) { p.answer(true); p.tick(); }
  const m = p.sent.at(-1);
  assert.equal(m.type, 'round-result'); assert.equal(m.amount, 0); assert.equal(oks(m), '11100');
  assert.match(p.text(), /4개를 맞히면 코인을 받아요\. 다시 해 볼까요\?/);
});

const five = (ok) => Array.from({ length: 5 }, (_, i) => ({ key: 'k' + i, ok: i < ok }));
function runGame(profile) {
  const out = {}, text = { goal: '별 4개를 모으면 🎟 코인 1개!', good: (s) => '별 ' + s + '개를 받았어요.', bad: '별 4개를 모으면 코인을 받아요.' };
  const p = openLearn({ title: '찾기', icon: '🔍', lang: 'ko-KR', text, modes: [{ id: 'pic', name: '그림', icon: '🔍', run: (api) => { out.api = api; out.runs = (out.runs || 0) + 1; api.clear().append('놀이 화면'); } }] }, profile);
  return Object.assign(out, { p });
}
test('run 이 있는 단계는 보기 고르기 대신 run 을 부르고, 결과는 같은 모양으로 알린다', () => {
  const g = runGame(); assert.match(g.p.text(), /별 4개를 모으면 🎟 코인 1개!/);
  g.p.press('그림'); assert.equal(g.p.text(), '놀이 화면');
  g.api.finish(five(4));
  const m = g.p.sent.at(-1); assert.equal(m.type, 'earn-coin'); assert.equal(m.mode, 'pic'); assert.equal(m.score, 4); assert.equal(oks(m), '11110');
  assert.match(g.p.text(), /⭐⭐⭐⭐☆참 잘했어요!별 4개를 받았어요\./);
  g.p.press('한 판 더'); assert.equal(g.runs, 2);
});
test('받을 수 없는 코인은 약속하지 않는다', () => {
  for (const profile of [{ coins: false }, { full: true }]) {
    const g = runGame(profile); assert.doesNotMatch(g.p.text(), /별 4개를 모으면/);
    g.p.press('그림'); g.api.finish(five(3)); assert.doesNotMatch(g.p.text(), /코인을 받아요/);
  }
  const g = runGame(); g.p.press('그림'); g.api.finish(five(3)); assert.match(g.p.text(), /별 4개를 모으면 코인을 받아요\./);
});
test('메뉴로 나간 뒤에는 기다리던 동작과 결과가 화면을 덮거나 코인을 주지 않는다', () => {
  const g = runGame(); g.p.press('그림'); let late = 0;
  g.api.later(1000, () => { late++; }); g.api.menu(); g.p.tick(); g.api.finish(five(5));
  assert.equal(late, 0); assert.equal(g.p.sent.length, 1); assert.match(g.p.text(), /별 4개를 모으면 🎟/);
  g.p.press('그림'); g.api.later(1000, () => { late++; }); g.p.tick(); assert.equal(late, 1);
});
