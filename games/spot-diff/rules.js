// 틀린그림찾기 규칙: 문제 만들기, 누르기, 힌트, 별, 기억 단계 (화면을 모른다)
// 난수 rnd 는 0 이상 1 미만을 돌려주는 함수로, 밖에서 넣는다.
//
// 물건: { id, color, scale, flip } 또는 배움 물건 { id: 'count'|'clock'|'number'|'letter', v, item, color }. 빈자리는 null
(function (root) {
  'use strict';
  var D = root.SpotScenes, SMALL = 0.65, TRIES = 200;
  var PIC = ['color', 'size', 'flip', 'swap', 'only'], LEARN = ['count', 'clock', 'number', 'letter'];
  var PIC_KEY = { color: '색', size: '크기', flip: '방향', swap: '다른 물건', only: '한쪽에만' };
  var PIC_SAY = { color: '색이 달라요!', size: '크기가 달라요!', flip: '보는 방향이 달라요!', swap: '서로 다른 그림이에요!', only: '한쪽에만 있어요!' };
  var LEARN_NAME = { count: '개수', clock: '시계', number: '숫자', letter: '글자' }, UNIT = { count: '개', clock: '시', number: '', letter: '' };

  function pick(a, rnd) { return a[Math.floor(rnd() * a.length)]; }
  function shuffle(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function flat(a) { return a.reduce(function (x, y) { return x.concat(y); }, []); }
  function copy(o, k, v) { var c = Object.assign({}, o); c[k] = v; return c; }
  function pickScene(rnd, last) { return pick(D.SCENES.filter(function (s) { return s.id !== last; }), rnd); }

  // 보호자 기록에 남는 이름과 찾았을 때 읽어 주는 말. 두 값은 작은 것부터 적는다
  function label(type, x, y) {
    if (PIC_KEY[type]) return { key: '그림: ' + PIC_KEY[type], say: PIC_SAY[type] };
    var v = x.v < y.v ? [x.v, y.v] : [y.v, x.v], u = UNIT[type], shown = type === 'clock' ? u : '';
    return { key: LEARN_NAME[type] + ' ' + v[0] + shown + '/' + v[1] + shown, say: '하나는 ' + v[0] + u + ', 하나는 ' + v[1] + u + '!' };
  }

  // ---------- 물건 만들기 ----------
  function thing(id, rnd) { return D.THINGS[id].paint ? { id: id, color: pick(flat(D.COLOR_PAIRS), rnd) } : { id: id }; }
  function learnThing(id, rnd) {
    if (id === 'count') return { id: id, v: 3 + Math.floor(rnd() * 6), item: pick(D.COUNT_ITEMS, rnd) };
    if (id === 'clock') return { id: id, v: 1 + Math.floor(rnd() * 12) };
    if (id === 'number') return { id: id, v: pick(flat(D.NUMBER_PAIRS), rnd), color: pick(['red', 'blue', 'orange', 'purple'], rnd) };
    return { id: id, v: pick(flat(D.LETTER_PAIRS), rnd) };
  }
  // 물건 하나를 type 만큼만 다르게 바꾼 짝을 만든다
  function changed(type, x, rnd) {
    function other(pairs, v) { var p = pick(pairs.filter(function (p) { return p.indexOf(v) >= 0; }), rnd); return p[0] === v ? p[1] : p[0]; }
    if (type === 'color') return copy(x, 'color', other(D.COLOR_PAIRS, x.color));
    if (type === 'size') return copy(x, 'scale', SMALL);
    if (type === 'flip') return copy(x, 'flip', true);
    if (type === 'swap') return copy(x, 'id', D.THINGS[x.id].swap);
    if (type === 'only') return null;
    if (type === 'count') return copy(x, 'v', x.v === 3 ? 4 : x.v === 8 ? 7 : x.v + (rnd() < 0.5 ? 1 : -1));
    if (type === 'clock') return copy(x, 'v', (x.v - 1 + (rnd() < 0.5 ? 2 : 8) + Math.floor(rnd() * 3)) % 12 + 1);
    return copy(x, 'v', other(type === 'number' ? D.NUMBER_PAIRS : D.LETTER_PAIRS, x.v));
  }
  function fits(type, id) {
    var t = D.THINGS[id];
    return type === 'color' ? !!t.paint : type === 'flip' ? !!t.flip : type === 'swap' ? !!t.swap : true;
  }

  // ---------- 1, 2단계 ----------
  function tryRound(stage, scene, rnd) {
    var a = [], b = [], diffs = [], free = shuffle(scene.slots.map(function (s, i) { return i; }), rnd), used = [{}, {}];
    function takeSlot(ok) { for (var i = 0; i < free.length; i++) if (ok(scene.slots[free[i]].zone)) return free.splice(i, 1)[0]; return -1; }
    function room(n, id) { return (used[n][id] || 0) < 2; }
    function place(slot, x, y, type) {
      if (type && rnd() < 0.5) { var t = x; x = y; y = t; }
      a[slot] = x; b[slot] = y;
      [x, y].forEach(function (o, n) { if (o) used[n][o.id] = (used[n][o.id] || 0) + 1; });
      if (type) { var l = label(type, x, y); diffs.push({ slot: slot, type: type, key: l.key, say: l.say }); }
    }
    var types;
    if (stage === 'learn') {
      var asked = shuffle(LEARN, rnd).slice(0, 3), kinds = ['count', 'count', 'clock', 'number', 'number', 'letter', 'letter'];
      types = shuffle(PIC, rnd).slice(0, 2);
      for (var i = 0; i < kinds.length; i++) {
        var id = kinds[i], at = asked.indexOf(id), slot = takeSlot(function (z) { return id === 'count' ? z !== 'top' : z !== 'low'; });
        if (slot < 0) return null;
        var x = learnThing(id, rnd);
        if (at >= 0) { asked.splice(at, 1); place(slot, x, changed(id, x, rnd), id); } else place(slot, x, x);
      }
    } else types = shuffle(PIC.concat(PIC), rnd).slice(0, 5);

    for (var k = 0; k < types.length; k++) {
      var type = types[k], choice = null;
      var where = takeSlot(function (z) {
        var ids = scene.things[z].filter(function (id) {
          var w = type === 'swap' ? D.THINGS[id].swap : id;
          return fits(type, id) && room(0, id) && room(1, id) && room(0, w) && room(1, w);
        });
        if (!ids.length) return false;
        choice = pick(ids, rnd); return true;
      });
      if (where < 0) return null;
      var one = thing(choice, rnd); place(where, one, changed(type, one, rnd), type);
    }
    while (free.length) {
      var s = free.pop(), left = scene.things[scene.slots[s].zone].filter(function (id) { return room(0, id) && room(1, id); });
      if (!left.length) return null;
      var same = thing(pick(left, rnd), rnd); place(s, same, same);
    }
    return { stage: stage, scene: scene.id, a: a, b: b, diffs: shuffle(diffs, rnd) };
  }
  function makeRound(stage, rnd, last) {
    for (var i = 0; i < TRIES; i++) { var r = tryRound(stage, pickScene(rnd, last), rnd); if (r) return r; }
    throw new Error('문제를 만들 수 없음: ' + stage);
  }

  // ---------- 누르기, 힌트, 별 ----------
  function slotAt(sceneId, x, y) {
    var s = D.SCENES.filter(function (s) { return s.id === sceneId; })[0].slots, half = D.SLOT / 2;
    for (var i = 0; i < s.length; i++) if (Math.abs(x - s[i].x) <= half && Math.abs(y - s[i].y) <= half) return i;
    return -1;
  }
  // 손가락마다 따로 보되, 손 전체로 짚은 것과 얹어 둔 손은 누른 것으로 세지 않는다.
  // 세면 다 맞힌 아이도 잘못 누른 물건이 늘어 별을 잃는다. 혼자 닿은 손가락은 오래 눌러도 된다. 시간은 밀리초.
  var TOGETHER = 100, REST = 700;
  function newTouches() { return {}; }
  function touchDown(touches, id, slot, now) {
    var me = { slot: slot, at: now, shared: false, together: false };
    Object.keys(touches).forEach(function (k) {
      var o = touches[k]; me.shared = o.shared = true;
      if (now - o.at <= TOGETHER) me.together = o.together = true;
    });
    touches[id] = me;
  }
  // 누른 자리를 돌려준다. 누른 것으로 보지 않으면 -1
  function touchUp(touches, id, now) {
    var me = touches[id]; delete touches[id];
    return !me || me.together || (me.shared && now - me.at > REST) ? -1 : me.slot;
  }
  function newPlay(round) { return { round: round, found: [], hinted: [], wrong: [], hint: -1 }; }
  function diffAt(p, slot) { return p.round.diffs.filter(function (d) { return d.slot === slot; })[0]; }
  function isDone(p) { return p.found.length === p.round.diffs.length; }
  function tap(p, slot) {
    if (slot < 0 || p.found.indexOf(slot) >= 0 || p.wrong.indexOf(slot) >= 0) return 'none';
    if (!diffAt(p, slot)) { p.wrong.push(slot); return 'wrong'; }
    p.found.push(slot); if (p.hint === slot) p.hint = -1;
    return 'found';
  }
  function useHint(p, rnd) {
    if (p.hint >= 0) return p.hint;
    var left = p.round.diffs.filter(function (d) { return p.found.indexOf(d.slot) < 0; });
    if (!left.length) return -1;
    p.hint = pick(left, rnd).slot; p.hinted.push(p.hint);
    return p.hint;
  }
  // 게임방에 알릴 결과. 힌트로 찾은 것은 별이 없고, 잘못 누른 물건 2개마다 나중에 찾은 것부터 별을 하나 뺀다.
  // 벌점이 없으면 보지 않고 다 눌러도 코인을 받는다.
  function items(p) {
    var list = p.found.map(function (slot) { return { key: diffAt(p, slot).key, ok: p.hinted.indexOf(slot) < 0 }; });
    var lose = Math.floor(p.wrong.length / 2);
    for (var i = list.length - 1; i >= 0 && lose > 0; i--) if (list[i].ok) { list[i] = { key: '짐작으로 누름', ok: false }; lose--; }
    return list;
  }

  // ---------- 3단계 기억해서 찾기 ----------
  // 그림 하나를 보고 가린 뒤, 바뀐 물건 하나를 찾는다. 사라진 물건은 누를 곳이 없어 내지 않는다.
  var MEM_KEY = { color: '기억: 색', swap: '기억: 다른 물건', 'new': '기억: 새로 생긴 물건' }, MEM_COUNT = [4, 4, 5, 5, 6];

  function tryQuestion(type, count, scene, rnd) {
    var before = scene.slots.map(function () { return null; }), after = before.slice(), used = {}, target = -1;
    var order = shuffle(scene.slots.map(function (s, i) { return i; }), rnd), kind = type === 'new' ? 'only' : type;
    for (var i = 0; i < order.length && count > 0; i++) {
      var ids = scene.things[scene.slots[order[i]].zone].filter(function (id) {
        return !used[id] && (target >= 0 || (fits(kind, id) && !(kind === 'swap' && used[D.THINGS[id].swap])));
      });
      if (!ids.length) continue;
      var x = thing(pick(ids, rnd), rnd), y = x;
      if (target < 0) {
        target = order[i];
        if (type === 'new') x = null; else y = changed(type, x, rnd);
      }
      [x, y].forEach(function (o) { if (o) used[o.id] = 1; });
      before[order[i]] = x; after[order[i]] = y; count--;
    }
    return target < 0 || count > 0 ? null : { scene: scene.id, before: before, after: after, slot: target, type: type, key: MEM_KEY[type] };
  }
  function makeMemory(rnd) {
    var all = Object.keys(MEM_KEY), types = shuffle(all.concat(pick(all, rnd), pick(all, rnd)), rnd), last;
    return types.map(function (type, n) {
      for (var i = 0; i < TRIES; i++) { var q = tryQuestion(type, MEM_COUNT[n], pickScene(rnd, last), rnd); if (q) { last = q.scene; return q; } }
      throw new Error('기억 문제를 만들 수 없음: ' + type);
    });
  }

  // lost: 틀렸거나 다시 보아서 이 문제의 별이 없음
  function newMemory(questions) { return { qs: questions, at: 0, tries: 0, lost: false, items: [] }; }
  function memPeek(m) { m.lost = true; }
  function memTap(m, slot) {
    var q = m.qs[m.at];
    if (!q || slot < 0 || !q.after[slot]) return 'none';
    var hit = slot === q.slot;
    if (!hit) { m.lost = true; if (++m.tries < 2) return 'again'; }
    m.items.push({ key: q.key, ok: !m.lost }); m.at++; m.tries = 0; m.lost = false;
    return hit ? 'right' : 'reveal';
  }

  root.SpotRules = {
    label: label, makeRound: makeRound, slotAt: slotAt, newPlay: newPlay, tap: tap, useHint: useHint, isDone: isDone, items: items,
    newTouches: newTouches, touchDown: touchDown, touchUp: touchUp,
    makeMemory: makeMemory, newMemory: newMemory, memTap: memTap, memPeek: memPeek,
  };
})(typeof self !== 'undefined' ? self : this);
