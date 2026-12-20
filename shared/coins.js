// 🎟 놀이 코인 규칙 (화면과 분리된 계산 부분)
// 모든 값은 이 기기의 localStorage 에만 저장한다. 남은 놀이 시간은 초 단위로 센다.
(function (root) {
  'use strict';
  var KEY = 'gameroom_v1';
  var LIMITS = { // 설정값의 최소, 최대
    dailyCoins: [0, 60], minPerCoin: [1, 30], earnCap: [0, 60], maxScreenMin: [10, 600],
  };
  var AVATARS = ['🐰', '🦖', '🐱', '🐶', '🦊', '🐼', '🦄', '🐯'];
  var COLORS = ['#FCA5A5', '#7DD3FC', '#86EFAC', '#FDE047', '#C4B5FD', '#FDBA74'];
  var KEEP_DAYS = 30, KEEP_SESSIONS = 60;

  function defaults() {
    return {
      v: 1,
      settings: { on: true, dailyCoins: 10, minPerCoin: 3, earnCap: 10, maxScreenMin: 90 },
      pin: null, pinFail: { n: 0, until: 0 },
      kids: [{ id: 'k1', name: '', avatar: '🐰', color: '#FCA5A5', start: {} }], // 기기마다 아이 한 명
      wallets: {}, learn: {}, log: {}, sessions: {},
    };
  }

  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }

  function parse(raw) {
    var d = defaults(), s;
    try { s = obj(JSON.parse(raw)); } catch (e) { return d; }
    if (s.v !== 1) return d;
    var out = Object.assign(d, s);
    out.settings = Object.assign(defaults().settings, obj(s.settings));
    Object.keys(LIMITS).forEach(function (k) { out.settings[k] = limit(k, out.settings[k]); });
    out.kids = [oneKid(s)];
    out.pinFail = Object.assign({ n: 0, until: 0 }, obj(s.pinFail));
    ['wallets', 'learn', 'log', 'sessions'].forEach(function (k) { out[k] = obj(out[k]); });
    return out;
  }

  // 예전에는 한 기기에 두 아이를 두었다. 그때 저장한 기기에서는 더 많이 논 아이의 기록을 이어 쓴다.
  function oneKid(s) {
    var kids = Array.isArray(s.kids) && s.kids.length ? s.kids : defaults().kids;
    if (!s.kids && obj(s.wallets).k2) kids = kids.concat({ id: 'k2', name: '', avatar: '🦖', color: '#7DD3FC', start: {} });
    var used = function (k) { return (obj(s.sessions)[k.id] || []).reduce(function (a, x) { return a + x.sec; }, 0); };
    var k = kids.reduce(function (a, b) { return used(b) > used(a) ? b : a; });
    if (k.name === '첫째' || k.name === '둘째') k.name = '';
    return k;
  }

  function limit(key, v) {
    var r = LIMITS[key]; v = Math.round(Number(v));
    if (!isFinite(v)) v = defaults().settings[key];
    return Math.min(r[1], Math.max(r[0], v));
  }

  // 기기의 현지 날짜. 글자 순서가 날짜 순서와 같다.
  function dayOf(date) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
  }

  function coinSec(s) { return s.settings.minPerCoin * 60; }

  function freshWallet(s, day) {
    return { day: day, sec: s.settings.dailyCoins * coinSec(s), earned: 0, screen: 0 };
  }

  // 날짜가 앞으로 바뀌었을 때만 새로 준다. 기기 날짜를 과거로 돌려도 다시 주지 않는다.
  function wallet(s, kid, day) {
    var w = s.wallets[kid];
    if (!w || day > w.day) w = s.wallets[kid] = freshWallet(s, day);
    return w;
  }

  function coins(s, w) { return Math.max(0, Math.ceil(w.sec / coinSec(s) - 1e-9)) + 0; }

  function dayLog(s, kid, day) {
    var all = s.log[kid] || (s.log[kid] = {});
    if (!all[day]) {
      all[day] = { play: 0, learn: 0, rounds: 0, coins: 0, ok: 0, total: 0, missed: {} };
      Object.keys(all).sort().slice(0, -KEEP_DAYS).forEach(function (d) { delete all[d]; });
    }
    return all[day];
  }

  // 'ok' | 'empty'(코인 없음) | 'max'(하루 화면 시간 끝)
  function gate(s, kid, kind, day) {
    if (!s.settings.on) return 'ok';
    var w = wallet(s, kid, day);
    if (w.screen >= s.settings.maxScreenMin * 60) return 'max';
    if (kind !== 'earn' && w.sec <= 0) return 'empty';
    return 'ok';
  }

  // 게임 화면이 보이는 동안 흐른 시간(초)을 뺀다
  function spend(s, kid, kind, sec, day) {
    if (!s.settings.on || !(sec > 0)) return;
    var w = wallet(s, kid, day), l = dayLog(s, kid, day);
    w.screen += sec;
    if (kind === 'earn') { l.learn += sec; return; }
    w.sec = Math.max(0, w.sec - sec);
    l.play += sec;
  }

  // 누가 언제 무엇을 얼마나 했는지. 같은 sid 는 한 줄로 이어서 적는다(새로고침 포함).
  function session(s, kid, sid, game, sec, at) {
    var list = s.sessions[kid] || (s.sessions[kid] = []);
    var last = list[list.length - 1];
    if (!last || last.sid !== sid) { last = { sid: sid, game: game, at: at, sec: 0 }; list.push(last); }
    last.sec += sec;
    if (list.length > KEEP_SESSIONS) list.splice(0, list.length - KEEP_SESSIONS);
  }

  // 학습 한 판(5문제)의 결과. 4개 이상 맞히면 1코인, 하루 상한까지만.
  function round(s, kid, r, day) {
    var items = Array.isArray(r.items) ? r.items.slice(0, 5) : [];
    var score = items.filter(function (i) { return i && i.ok; }).length;
    var res = { score: score, granted: 0, capped: false };
    if (items.length !== 5 || typeof r.game !== 'string' || typeof r.mode !== 'string') return res;
    var g = s.learn[kid] || (s.learn[kid] = {}); g = g[r.game] || (g[r.game] = {});
    var m = g[r.mode] || (g[r.mode] = { rounds: 0, good: 0, ok: 0, total: 0 });
    var l = dayLog(s, kid, day);
    m.rounds++; m.ok += score; m.total += 5; if (score >= 4) m.good++;
    l.rounds++; l.ok += score; l.total += 5;
    items.forEach(function (i) {
      if (i.ok) return;
      var k = String(i.key).slice(0, 40);
      l.missed[k] = (l.missed[k] || 0) + 1;
    });
    if (score >= 4 && s.settings.on) {
      var w = wallet(s, kid, day);
      if (w.earned < s.settings.earnCap) { w.earned++; w.sec += coinSec(s); l.coins++; res.granted = 1; }
      else res.capped = true;
    }
    return res;
  }

  // 보호자가 직접 주거나 뺀다
  function adjust(s, kid, n, day) {
    var w = wallet(s, kid, day);
    w.sec = Math.max(0, w.sec + n * coinSec(s));
  }

  function resetToday(s, kid, day) { s.wallets[kid] = freshWallet(s, day); }

  function report(s, kid, days) {
    var out = { days: [], missed: [] }, miss = {};
    days.forEach(function (d) {
      var l = (s.log[kid] || {})[d];
      out.days.push({ day: d, play: l ? l.play : 0, learn: l ? l.learn : 0, rounds: l ? l.rounds : 0,
        coins: l ? l.coins : 0, ok: l ? l.ok : 0, total: l ? l.total : 0 });
      if (l) Object.keys(l.missed).forEach(function (k) { miss[k] = (miss[k] || 0) + l.missed[k]; });
    });
    out.missed = Object.keys(miss).map(function (k) { return { key: k, n: miss[k] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    return out;
  }

  // 아이가 화면에서 PIN 을 바로 읽지 못하게 하는 정도의 보호. 보안용 암호가 아니다.
  function hash(salt, pin) {
    var h = 2166136261, t = salt + ':' + pin;
    for (var r = 0; r < 500; r++) for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function setPin(s, pin) {
    var salt = Math.random().toString(36).slice(2, 10);
    s.pin = { salt: salt, hash: hash(salt, pin) }; s.pinFail = { n: 0, until: 0 };
  }
  // 5번 틀리면 1분 쉰다
  function checkPin(s, pin, now) {
    if (!s.pin) return 'none';
    if (s.pinFail.until > now && s.pinFail.until - now <= 60000) return 'wait';
    if (hash(s.pin.salt, pin) === s.pin.hash) { s.pinFail = { n: 0, until: 0 }; return 'ok'; }
    s.pinFail.n++;
    if (s.pinFail.n >= 5) { s.pinFail = { n: 0, until: now + 60000 }; return 'wait'; }
    return 'no';
  }

  var api = { KEY: KEY, AVATARS: AVATARS, COLORS: COLORS, defaults: defaults, parse: parse, limit: limit, dayOf: dayOf,
    wallet: wallet, coins: coins, coinSec: coinSec, gate: gate, spend: spend, session: session, round: round,
    adjust: adjust, resetToday: resetToday, report: report, setPin: setPin, checkPin: checkPin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Coins = api;
})(typeof self !== 'undefined' ? self : this);
