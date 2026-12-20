// 영어 놀이터 문제. 단계를 바꾸면 games.js 의 modes 이름도 함께 바꾼다.
(function () {
  'use strict';
  var L = window.Learn, EN = 'en-US';
  // 주제별 낱말. ! 가 붙은 낱말은 첫 글자와 첫소리가 달라서(ship, cherry 등) '첫소리 찾기'에 쓰지 않는다.
  var THEMES = {
    animals: 'cat 🐱,dog 🐶,fish 🐟,bird 🐦,pig 🐷,cow 🐮,duck 🦆,lion 🦁,bear 🐻,rabbit 🐰,monkey 🐵,tiger 🐯,horse 🐴,frog 🐸,elephant 🐘,bee 🐝,mouse 🐭,penguin 🐧,ant 🐜',
    fruit: 'apple 🍎,banana 🍌,grapes 🍇,orange! 🍊,lemon 🍋,strawberry 🍓,peach 🍑,watermelon 🍉,cherry! 🍒,pineapple 🍍,kiwi 🥝',
    vehicles: 'car 🚗,bus 🚌,train 🚆,airplane! ✈️,boat ⛵,truck 🚚,taxi 🚕,bike 🚲,rocket 🚀,helicopter 🚁,tractor 🚜',
    body: 'eye! 👁️,ear! 👂,nose 👃,mouth 👄,hand ✋,foot 🦶,leg 🦵,tooth 🦷,arm! 💪,bone 🦴',
    colours: 'red 🔴,blue 🔵,green 🟢,yellow 🟡,purple 🟣,black ⚫,white ⚪,brown 🟤',
  };
  var WORDS = [];
  Object.keys(THEMES).forEach(function (t) {
    THEMES[t].split(',').forEach(function (x) { var p = x.split(' '), w = p[0].replace('!', ''); WORDS.push({ w: w, e: p[1], theme: t, first: p[0].indexOf('!') < 0 }); });
  });
  var sound = function (w) { return w.w[0] === 'c' ? 'k' : w.w[0]; }; // cat 과 kiwi 는 첫소리가 같다
  var SAME = { foot: 'leg', leg: 'foot', hand: 'arm', arm: 'hand' };

  function others(list, n) { return L.shuffle(list).slice(0, n); }
  function pics(w, rest) { return L.shuffle([w].concat(rest)).map(function (x) { return { t: x.e, ok: x === w }; }); }

  function listen() {
    var w = L.pick(WORDS), rest = others(WORDS.filter(function (x) { return x !== w && x.theme === w.theme && SAME[w.w] !== x.w; }), 2);
    return { key: w.w + ' ' + w.e, ask: '잘 듣고 그림을 골라요', show: w.w, picks: pics(w, rest), grey: true, say: [[w.w, EN]] };
  }
  function first() {
    var ok = WORDS.filter(function (x) { return x.first; }), w = L.pick(ok), c = w.w[0].toUpperCase();
    var rest = others(WORDS.filter(function (x) { return x.first && sound(x) !== sound(w); }), 2);
    return { key: c + ' 첫소리 (' + w.w + ')', ask: '이 글자로 시작하는 그림은?', show: c + c.toLowerCase(), picks: pics(w, rest), grey: true, say: [[c, EN]], after: [[w.w, EN]] };
  }
  var LOOK = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pgd', g: 'qaj', a: 'eod', e: 'aco', n: 'mhu', m: 'nwu', u: 'nvm', h: 'nbk', i: 'jtr', l: 'tkj', j: 'igl', t: 'fil', f: 'tkj', r: 'nvt', y: 'vgj' };
  function letters() {
    var c = String.fromCharCode(97 + L.rnd(0, 25)), rest = LOOK[c] ? L.shuffle(LOOK[c].split('')).slice(0, 2)
      : others('abcdefghijklmnopqrstuvwxyz'.split('').filter(function (x) { return x !== c; }), 2);
    return { key: c.toUpperCase() + ' 와 ' + c + ' 짝', ask: '짝이 되는 작은 글자를 찾아요', show: c.toUpperCase(),
      picks: L.shuffle([c].concat(rest)).map(function (x) { return { t: x, ok: x === c }; }), say: [[c.toUpperCase(), EN]] };
  }
  var SPELL = 'cat 🐱,dog 🐶,pig 🐷,bus 🚌,red 🔴,leg 🦵,hen 🐔,bat 🦇,fox 🦊,bug 🐛,sun ☀️,cup ☕,hat 🎩,bed 🛏️,box 📦,pen 🖊️,nut 🥜,map 🗺️,bag 👜,six 6️⃣,ten 🔟,pan 🍳'.split(',').map(function (x) { return x.split(' '); });
  function spell() {
    var x = L.pick(SPELL), w = x[0], v = w[1], d = L.el('div');
    d.append(L.el('div', '', x[1]), L.el('div', 'word', w[0] + ' _ ' + w[2]));
    return { key: w[0] + '_' + w[2] + ' (' + w + ')', ask: '빈칸에 들어갈 글자는?', show: d,
      picks: L.shuffle([v].concat(others('aeiou'.split('').filter(function (y) { return y !== v; }), 2))).map(function (y) { return { t: y, ok: y === v }; }), say: [[w, EN]] };
  }

  L.start({ title: '영어 놀이터', icon: '🔤', lang: EN, modes: [
    { id: 'listen', name: '듣고 고르기', icon: '👂🐱', make: listen },
    { id: 'first', name: '첫소리 찾기', icon: 'B 🍌', make: first },
    { id: 'case', name: '대문자 소문자', icon: 'A a', make: letters },
    { id: 'spell', name: '빈칸 철자', icon: 'c_t', make: spell },
  ] });
})();
