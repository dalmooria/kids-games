// 수학 놀이터 문제. 단계를 바꾸면 games.js 의 modes 이름도 함께 바꾼다.
(function () {
  'use strict';
  var L = window.Learn, rnd = L.rnd, el = L.el, KO = 'ko-KR';
  var THINGS = ['🍎', '🍓', '⭐', '🐥', '🐟', '🌸', '🚗', '🍪'];

  // 숫자를 읽었을 때 받침이 있으면 '은', 없으면 '는' (영일이삼사오육칠팔구십)
  function eun(n) { return n + ([0, 1, 3, 6, 7, 8, 10].indexOf(n) >= 0 ? '은' : '는'); }

  function group(icon, n, gone) {
    var g = el('div', 'group');
    for (var i = 0; i < n; i++) g.append(el('span', i >= n - (gone || 0) ? 'gone' : '', icon));
    return g;
  }
  function things() { var d = el('div', 'things'); for (var i = 0; i < arguments.length; i++) d.append(arguments[i]); return d; }
  function withSum(box, text) { var d = el('div'); d.append(box, el('div', 'sum', text)); return d; }

  function count() {
    var n = rnd(1, 20), icon = L.pick(THINGS), a = n > 10 ? [group(icon, 10), group(icon, n - 10)] : [group(icon, n)];
    return { key: n + '개 세기', ask: '모두 몇 개일까요?', show: things.apply(null, a), picks: L.nums(n, 1, 20, 3),
      say: [['모두 몇 개일까요?', KO]], after: [[n + '개', KO]] };
  }
  function addsub() {
    var icon = L.pick(THINGS), plus = Math.random() < 0.5, a, b, r;
    if (plus) { a = rnd(1, 9); b = rnd(1, 10 - a); r = a + b; } else { a = rnd(2, 10); b = rnd(1, a); r = a - b; }
    var text = a + (plus ? ' + ' : ' − ') + b, read = a + (plus ? ' 더하기 ' : ' 빼기 ') + eun(b);
    return { key: text, ask: text + ' = ?', picks: L.nums(r, 0, 10, 3),
      show: withSum(plus ? things(group(icon, a), '+', group(icon, b)) : things(group(icon, a, b)), text + ' = ?'),
      say: [[read + ' 얼마일까요?', KO]], after: [[read + ' ' + r, KO]] };
  }
  function compare() {
    var max = Math.random() < 0.5, s = [];
    while (s.length < 3) { var n = rnd(1, 20); if (s.indexOf(n) < 0) s.push(n); }
    var ans = Math[max ? 'max' : 'min'].apply(null, s), ask = max ? '가장 큰 수를 골라요' : '가장 작은 수를 골라요';
    return { key: s.slice().sort(function (a, b) { return a - b; }).join(', ') + ' 중 가장 ' + (max ? '큰 수' : '작은 수'), ask: ask, show: max ? '🐘' : '🐜',
      picks: s.map(function (n) { return { t: String(n), ok: n === ans }; }), say: [[ask, KO]], after: [[ans, KO]] };
  }
  function ten() {
    var a = rnd(1, 9), t = el('div', 'ten');
    for (var i = 0; i < 10; i++) t.append(el('span', '', i < a ? '🔵' : ''));
    return { key: a + ' + ? = 10', ask: '10을 만들려면 몇 개가 더 필요할까요?', show: withSum(t, a + ' + ? = 10'), picks: L.nums(10 - a, 1, 9, 3),
      say: [[a + '에 몇을 더하면 10이 될까요?', KO]], after: [[a + ' 더하기 ' + eun(10 - a) + ' 10', KO]] };
  }
  function pattern() {
    var set = L.shuffle(L.pick([['🔴', '🔵', '🟡', '🟢'], ['🍎', '🍌', '🍇', '🍓'], ['🐶', '🐱', '🐰', '🐻']]));
    var unit = L.pick([[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]]), len = unit.length === 2 ? rnd(4, 5) : rnd(5, 7), seq = '';
    for (var i = 0; i < len; i++) seq += set[unit[i % unit.length]];
    var ans = set[unit[len % unit.length]];
    return { key: seq + '?', ask: '다음에 올 그림은 무엇일까요?', show: el('div', 'sum', seq + '❓'),
      picks: L.shuffle(set.slice(0, 3)).map(function (p) { return { t: p, ok: p === ans }; }),
      say: [['다음에 올 그림은 무엇일까요?', KO]], after: [['규칙을 찾아보아요', KO]] };
  }

  L.start({ title: '수학 놀이터', icon: '🔢', lang: KO, modes: [
    { id: 'count', name: '수 세기', icon: '🍎🍎', make: count },
    { id: 'addsub', name: '더하기 빼기', icon: '➕➖', make: addsub },
    { id: 'compare', name: '크기 비교', icon: '🐘🐜', make: compare },
    { id: 'ten', name: '10 모으기', icon: '🔟', make: ten },
    { id: 'pattern', name: '규칙 찾기', icon: '🔴🔵', make: pattern },
  ] });
})();
