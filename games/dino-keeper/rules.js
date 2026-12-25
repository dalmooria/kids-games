// 공룡 키우기 규칙: 돌보기, 자라기, 알, 태어나는 순서, 저장값 검사
// 화면을 모른다. 흐른 시간(ms), 남은 놀이 시간(초), 오늘 날짜, 난수는 모두 밖에서 받는다.
(function (root) {
  'use strict';
  var D = root.DinoData, T = D.TUNE, KEY = 'dino_keeper_v1';
  var DAY = /^\d{4}-\d\d-\d\d$/;

  function kindOf(id) { return D.DINOS.filter(function (d) { return d.id === id; })[0]; }
  function pick(list, random) { return list[Math.floor(random() * list.length)]; }
  function whole(n, min, max) { return typeof n === 'number' && Math.floor(n) === n && n >= min && n <= max; }

  // ---------- 저장하는 값 ----------
  // dinos 의 parent 는 부모의 번호(처음 고른 공룡은 0), laid 는 알을 낳은 적이 있는지
  function emptyStore() { return { v: 1, dinos: [], home: 0, want: null, bag: [], last: '', egg: null }; }
  function find(s, id) { return s.dinos.filter(function (d) { return d.id === id; })[0] || null; }
  function home(s) { return find(s, s.home); }
  function newest(s) { return s.dinos.reduce(function (a, b) { return !a || b.id > a.id ? b : a; }, null); }
  function unnamed(s) { return s.dinos.filter(function (d) { return !d.name; })[0] || null; }
  function startFirst(s, kind, name, today) {
    s.dinos = [{ id: 1, kind: kind, color: 0, name: name, born: today, parent: 0, hearts: 0, grown: true, laid: false }];
    s.home = 1;
  }
  function layGoal(s) { return s.dinos.length === 1 ? T.firstEggHearts : T.eggHearts; }

  // ---------- 바라는 것 ----------
  function fillBag(s, random) {
    for (var n = 0; n < 200; n++) {
      var b = T.bag.slice();
      for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
      if (b[0] !== s.last && b.every(function (x, k) { return !k || x !== b[k - 1]; })) { s.bag = b; return; }
    }
    s.bag = s.last === 'feed' ? ['play', 'feed', 'clean', 'play', 'feed', 'sick'] : ['feed', 'play', 'clean', 'feed', 'play', 'sick'];
  }
  function nextWant(s, random) {
    if (s.egg && s.egg.warm < T.warmTimes && s.last !== 'warm') { s.last = 'warm'; return { type: 'warm' }; }
    if (!s.bag.length || s.bag[0] === s.last) fillBag(s, random);
    var type = s.bag.shift();
    s.last = type;
    if (type === 'feed') return { type: type, item: pick(D.FOODS[kindOf(home(s).kind).diet], random) };
    if (type === 'play') return { type: type, item: pick(D.PLAYS, random) };
    return { type: type };
  }

  // ---------- 알 ----------
  // 못 만난 종류 → 못 만난 색 → 아무 공룡
  function pickEgg(s, random) {
    var has = {}, all = [];
    s.dinos.forEach(function (d) { has[d.kind] = has[d.kind + d.color] = true; });
    var kinds = D.DINOS.filter(function (k) { return !has[k.id]; });
    if (kinds.length) return { kind: pick(kinds, random).id, color: 0 };
    D.DINOS.forEach(function (k) { for (var c = 0; c <= k.colors; c++) all.push({ kind: k.id, color: c }); });
    var fresh = all.filter(function (x) { return !has[x.kind + x.color]; });
    return pick(fresh.length ? fresh : all, random);
  }
  function eggReady(egg, today) { return !!egg && egg.warm >= T.warmTimes && (egg.first || today > egg.laidDay); }
  // 태어난 새끼를 바로 돌보기 시작한다. 이름은 나중에 고른다
  function bear(s, today) {
    var e = s.egg;
    var d = { id: newest(s).id + 1, kind: e.kind, color: e.color, name: '', born: today, parent: e.parent, hearts: e.hearts, grown: false, laid: false };
    s.dinos.push(d);
    s.home = d.id; s.egg = null; s.want = null;
    return d;
  }

  // ---------- 진행 ----------
  // 게임방은 알리지 않고 화면을 닫는다. 그래서 언제 열어도 자는 모습에서 시작한다
  function newGame(store) { return { store: store, rest: T.wakeRestMs, asleep: true, dusk: false, glow: false, glowFrom: T.glowSec, busy: false }; }

  function tick(g, ms, left, today, random) {
    var s = g.store, ev = [], d = home(s);
    ms = Math.min(ms, T.maxFrameMs);
    if (g.busy || !d) return ev;
    // 기기 날짜가 과거로 바뀌면 알이 그날까지 멈추므로 오늘 낳은 것으로 고친다
    if (s.egg && s.egg.laidDay > today) { s.egg.laidDay = today; ev.push('save'); }
    if (left <= T.duskSec && !g.dusk) { g.dusk = true; g.glow = false; ev.push('dusk'); }
    if (left > T.duskSec && g.dusk) { g.dusk = false; ev.push('dawn'); }
    if (g.asleep || g.dusk) return ev;
    if (d.grown && !d.laid && !s.egg && d.hearts >= layGoal(s)) {
      var p = pickEgg(s, random);
      s.egg = { kind: p.kind, color: p.color, laidDay: today, parent: d.id, first: s.dinos.length === 1, warm: 0, hearts: 0 };
      d.laid = true; d.hearts = 0;
      ev.push('egg');
    }
    var glow = eggReady(s.egg, today) && left > (g.glow ? T.startSec : g.glowFrom);
    if (glow !== g.glow) ev.push(glow ? 'glow' : 'dim');
    if (glow) s.want = null;                      // 어제 바라던 것이 남아 있어도 알이 먼저다
    g.glow = glow;
    if (glow || s.want) return ev;
    g.rest -= ms;
    if (g.rest <= 0) { s.want = nextWant(s, random); ev.push('want'); }
    return ev;
  }
  function wake(g, left) { if (left <= T.duskSec) return false; g.asleep = false; return true; }
  function tuck(g) { if (!g.dusk || g.asleep) return false; g.asleep = true; return true; }

  // 바라던 것을 들어주었다. 하트는 새끼 자신 → 알을 낳기 전 어른 → 둥지의 알 순서로 간다
  function satisfy(g) {
    var s = g.store, d = home(s), e = s.egg, ev = [];
    if (!s.want || g.asleep) return ev;
    if (s.want.type === 'warm' && e) e.warm++;
    s.want = null; g.rest = T.restMs;
    if (!d.grown) {
      d.hearts++; ev.push('heart');
      if (d.hearts >= T.growHearts) { d.grown = true; d.hearts = 0; ev.push('grown'); }
      else if (d.hearts % T.stepHearts === 0) ev.push('step');
    } else if (!d.laid && d.hearts < layGoal(s)) {
      d.hearts++; ev.push('heart');
    } else if (e && e.hearts < T.storeHearts) {
      e.hearts++; ev.push('heart');
      if (e.hearts === T.storeHearts) ev.push('full');
    } else ev.push('happy');
    return ev;
  }
  // 하트 자리에 보여 줄 것
  function meter(s) {
    var d = home(s);
    if (!d.grown) return { mode: 'grow', have: d.hearts % T.stepHearts, goal: T.stepHearts };
    if (!d.laid && (d.hearts < layGoal(s) || !s.egg)) return { mode: 'lay', have: d.hearts, goal: layGoal(s) };
    if (s.egg) return { mode: 'egg', have: s.egg.hearts, goal: T.storeHearts };
    return { mode: 'done', have: 0, goal: 0 };
  }
  function step(d) { return d.grown ? 3 : Math.floor(d.hearts / T.stepHearts); }

  // ---------- 공룡 동산 ----------
  function bring(s, id) {
    if (!find(s, id) || s.home === id) return false;
    s.home = id; s.want = null;
    return true;
  }
  function park(s) {
    return D.DINOS.map(function (k) { return { kind: k.id, dinos: s.dinos.filter(function (d) { return d.kind === k.id; }) }; });
  }
  function offerNames(s, random, shown) {
    var used = s.dinos.map(function (d) { return d.name; }).concat(shown || []), out = [];
    var free = D.NAMES.filter(function (n) { return used.indexOf(n) < 0; });
    if (free.length < 6) free = D.NAMES.slice();
    while (out.length < 6) out.push(free.splice(Math.floor(random() * free.length), 1)[0]);
    return out;
  }

  // ---------- 태어나는 장면 ----------
  function canStart(g, left) { return g.glow && left > T.startSec; }
  function newHatch() { return { phase: 'tap', taps: 0, t: 0 }; }
  function tapHatch(h) {
    if (h.phase !== 'tap') return [];
    h.taps++;
    if (h.taps >= T.hatchTaps) { h.phase = 'open'; h.t = 0; return ['open']; }
    return h.taps % 2 === 0 ? ['crack'] : ['tap'];
  }
  // 놀이 시간이 끝나 가면 남은 금은 저절로 간다. 게임방이 장면을 끊기 전에 새끼를 만나게 하려는 것이다
  function tickHatch(h, ms, left) {
    ms = Math.min(ms, T.maxFrameMs);
    if (h.phase === 'tap') {
      if (left > T.autoSec) return [];
      h.t += ms;
      if (h.t < T.autoTapMs) return [];
      h.t -= T.autoTapMs;
      return tapHatch(h);
    }
    if (h.phase !== 'open') return [];
    h.t += ms;
    if (h.t < T.openMs) return [];
    h.phase = 'born';
    return ['born'];
  }

  // ---------- 남은 놀이 시간 ----------
  // 게임방(hub.js)의 left() 와 같은 계산. text 는 게임방의 저장값, day 는 진짜 오늘
  function timeLeft(C, text, day) {
    try {
      var s = C.parse(text);
      if (!s.settings.on) return Infinity;
      var w = C.wallet(s, s.kids[0].id, day), n = Math.min(w.sec, s.settings.maxScreenMin * 60 - w.screen);
      return n === n ? Math.max(0, n) : Infinity;
    } catch (e) { return Infinity; }
  }

  // 알이 빛나기 시작하려면 남아 있어야 하는 시간(초). 하루 놀이 시간을 짧게 정한 집에서도 알이 깨어나도록 하루치의 절반까지 낮춘다
  function glowFrom(C, text) {
    try {
      var o = C.parse(text).settings;
      return o.on ? Math.max(T.startSec, Math.min(T.glowSec, o.dailyCoins * o.minPerCoin * 30)) : T.glowSec;
    } catch (e) { return T.glowSec; }
  }

  // ---------- 저장값 검사: 깨진 항목만 바꾸고 모은 공룡은 되도록 남긴다 ----------
  function goodKind(x) { var k = x && kindOf(x.kind); return !!k && whole(x.color, 0, k.colors); }
  function readStore(text, today) {
    var out = emptyStore(), raw = null;
    try { raw = JSON.parse(text); } catch (e) { /* 깨진 값 */ }
    if (!raw || raw.v !== 1) return out;
    (Array.isArray(raw.dinos) ? raw.dinos : []).forEach(function (d) {
      if (!goodKind(d) || !whole(d.id, 1, 1e9) || find(out, d.id)) return;
      var grown = d.grown === true;
      out.dinos.push({
        id: d.id, kind: d.kind, color: d.color,
        name: typeof d.name === 'string' && d.name.length <= 8 ? d.name : '',
        born: DAY.test(d.born) ? d.born : today,
        parent: whole(d.parent, 0, 1e9) ? d.parent : 0,
        hearts: whole(d.hearts, 0, grown ? T.eggHearts : T.growHearts - 1) ? d.hearts : 0,
        grown: grown, laid: d.laid === true
      });
    });
    if (!out.dinos.length) return out;
    out.home = find(out, raw.home) ? raw.home : newest(out).id;

    var e = raw.egg;
    if (goodKind(e)) {
      out.egg = {
        kind: e.kind, color: e.color, laidDay: DAY.test(e.laidDay) ? e.laidDay : today,
        parent: whole(e.parent, 0, 1e9) ? e.parent : 0, first: e.first === true,
        warm: whole(e.warm, 0, T.warmTimes) ? e.warm : 0, hearts: whole(e.hearts, 0, T.storeHearts) ? e.hearts : 0
      };
    }
    // 알도 없고 낳을 공룡도 없으면 새끼를 더 만날 수 없다
    if (!out.egg && out.dinos.every(function (d) { return d.laid; })) newest(out).laid = false;

    var w = raw.want || {}, foods = D.FOODS[kindOf(home(out).kind).diet];
    if (w.type === 'feed' && foods.indexOf(w.item) >= 0 || w.type === 'play' && D.PLAYS.indexOf(w.item) >= 0) out.want = { type: w.type, item: w.item };
    else if (w.type === 'clean' || w.type === 'sick' || w.type === 'warm' && out.egg && out.egg.warm < T.warmTimes) out.want = { type: w.type };
    var bag = Array.isArray(raw.bag) ? raw.bag : [];
    if (bag.length <= T.bag.length && bag.every(function (x, i) { return T.bag.indexOf(x) >= 0 && x !== bag[i - 1]; })) out.bag = bag.slice();
    if (T.bag.indexOf(raw.last) >= 0 || raw.last === 'warm') out.last = raw.last;
    return out;
  }

  root.Keeper = {
    KEY: KEY, emptyStore: emptyStore, readStore: readStore, startFirst: startFirst, find: find, home: home, unnamed: unnamed,
    newGame: newGame, tick: tick, wake: wake, tuck: tuck, satisfy: satisfy, meter: meter, step: step,
    pickEgg: pickEgg, eggReady: eggReady, bear: bear, bring: bring, park: park, offerNames: offerNames,
    canStart: canStart, newHatch: newHatch, tapHatch: tapHatch, tickHatch: tickHatch, timeLeft: timeLeft, glowFrom: glowFrom
  };
})(self);
