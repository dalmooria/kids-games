// 게임방 목록 화면: 게임 열기, 🎟 코인 시간 재기, 보호자 설정
(function () {
  'use strict';
  var C = window.Coins, GAMES = window.GAMES || [];
  var SITE = '정인&해인 게임방 ❤️';
  var IDLE_SEC = 120, SLEEP_SEC = 420, LOCK_KEY = 'gameroom_tab';
  var $ = function (id) { return document.getElementById(id); };
  var player = $('player'), bar = $('bar'), meter = $('meter'), banner = $('banner'), screen = $('screen'), panel = $('parent');

  // ?speed=60 으로 열면 시간이 60배 빨리 흐른다(시험용). 느리게는 할 수 없다.
  var speed = Math.min(600, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1));

  // ---------- 저장 ----------
  var S = C.parse(localStorage.getItem(C.KEY));
  var pending = 0;            // 아직 저장하지 않은 흐른 시간(초)
  var storageOk = true;
  function today() { return C.dayOf(new Date()); }
  // 다른 탭이 저장한 값을 덮어쓰지 않도록 항상 새로 읽고 고친 뒤 저장한다
  function change(fn) {
    S = C.parse(localStorage.getItem(C.KEY) || (storageOk ? null : JSON.stringify(S)));
    var r = fn(S);
    try { localStorage.setItem(C.KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; }
    return r;
  }
  var kidId = sessionStorage.getItem('gameroom_kid');
  function kid() {
    if (!S.settings.on) return { id: 'shared', name: '', avatar: '', color: '', start: {} };
    return S.kids.find(function (k) { return k.id === kidId; }) || null;
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  // ---------- 화면 만들기 도우미 ----------
  function el(tag, props) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'style') Object.assign(e.style, props.style);
      else if (k.indexOf('aria') === 0) e.setAttribute('aria-' + k.slice(4).toLowerCase(), props[k]);
      else e[k] = props[k];
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }
  function btn(text, cls, fn) { return el('button', { className: cls, textContent: text, onclick: fn }); }
  function face(k) { return el('i', { textContent: k.avatar, style: { background: k.color } }); }
  function minutes(sec) { return sec >= 60 ? Math.ceil(sec / 60) + '분' : Math.ceil(sec) + '초'; }

  // ---------- 소리 ----------
  var audio = null;
  function unlockAudio() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!audio && A) audio = new A();
    if (audio && audio.state === 'suspended') audio.resume().catch(function () {});
  }
  function tones(list) {
    if (!audio || audio.state !== 'running') return;
    list.forEach(function (f, i) {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.16;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.17);
    });
  }
  document.addEventListener('pointerdown', unlockAudio, true);

  // ---------- 목록 ----------
  GAMES.forEach(function (g) {
    var thumb = el('div', { className: 'thumb', style: { background: g.color || '#E0F2FE' } });
    if (g.image) {
      var img = el('img', { src: g.image, alt: '' });
      img.onerror = function () { img.remove(); thumb.prepend(g.icon || '🎮'); };
      thumb.append(img);
    } else thumb.textContent = g.icon || '🎮';
    thumb.append(el('div', { className: 'play', textContent: '▶' }));
    var card = el('button', { className: 'card', onclick: function () { open(g.id); } }, thumb,
      el('div', { className: 'info' }, el('b', { textContent: g.title }), el('span', { textContent: g.desc || '' })));
    card.dataset.id = g.id;
    $(g.kind === 'earn' ? 'earn' : 'list').append(card);
  });
  function open(id) { location.hash = '#/play/' + id; }
  function goHome() { location.replace(location.pathname + location.search + '#'); }
  $('home').addEventListener('click', goHome);

  function drawHeader() {
    var box = $('who'), k = kid(); box.textContent = '';
    if (S.settings.on && k) {
      var n = C.coins(S, C.wallet(S, k.id, today()));
      box.append(el('button', { className: 'chip', ariaLabel: k.name + ', 코인 ' + n + '개. 누르면 다른 친구로 바꿔요', onclick: function () { kidId = null; sessionStorage.removeItem('gameroom_kid'); route(); } },
        face(k), el('span', { textContent: k.name }), el('em', { textContent: '🎟 ' + n })));
    }
    box.append(el('button', { className: 'lock', textContent: '🔒', ariaLabel: '보호자 설정', onclick: openParent }));
    $('earn-title').querySelector('small').textContent = S.settings.on ? '문제를 풀면 코인을 받아요' : '';
    $('earn-title').firstChild.textContent = S.settings.on ? '🎟 코인 벌기' : '✏️ 공부 놀이';
  }

  // ---------- 화면 꺼짐 방지 ----------
  // 지원하지 않는 브라우저나 절전 모드에서는 조용히 넘어간다.
  var wakeLock = null, wakePending = false, sleepy = false;
  function keepAwake() {
    if (!frame || sleepy || wakeLock || wakePending || document.hidden || !navigator.wakeLock) return;
    wakePending = true;
    navigator.wakeLock.request('screen').then(function (lock) {
      wakePending = false;
      if (!frame || sleepy) { lock.release(); return; }
      wakeLock = lock;
      lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
    }, function () { wakePending = false; });
  }
  function allowSleep() { if (wakeLock) { wakeLock.release(); wakeLock = null; } }

  // ---------- 게임 열고 닫기 ----------
  var frame = null, game = null, paused = null, held = [], lastInput = 0, last = 0, lastSave = 0, warned = false, sid = null;

  function closeGame() {
    if (!frame) return;
    save(); releaseTab();
    frame.remove(); frame = null; game = null; paused = null; held = [];
    sessionStorage.removeItem('gameroom_sid');
    player.classList.remove('on'); showBanner(null); allowSleep();
  }

  function openGame(g) {
    if (frame && game.id === g.id) return;
    closeGame();
    game = g; warned = false; sleepy = false;
    try { sid = JSON.parse(sessionStorage.getItem('gameroom_sid')); } catch (e) { sid = null; }
    if (!sid || sid.game !== g.id || sid.kid !== kid().id) sid = { id: Date.now().toString(36), game: g.id, kid: kid().id, at: Date.now() };
    sessionStorage.setItem('gameroom_sid', JSON.stringify(sid));
    // 매번 새 iframe 을 만들어야 뒤로가기 기록이 꼬이지 않는다
    frame = el('iframe', { title: g.title, allow: 'fullscreen; autoplay; screen-wake-lock' });
    frame.setAttribute('allowfullscreen', '');
    frame.dataset.id = g.id;
    frame.addEventListener('load', hookFrame);
    frame.src = 'games/' + g.id + '/';
    player.prepend(frame); player.classList.add('on');
    bar.style.background = g.color || '';
    touched(); last = performance.now(); lastSave = last;
    keepAwake(); drawMeter(); frame.focus();
  }

  var INPUTS = ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown', 'wheel'];
  function touched() { lastInput = performance.now(); }
  INPUTS.forEach(function (n) { document.addEventListener(n, touched, { capture: true, passive: true }); });

  // 같은 주소의 게임이라 안쪽의 터치를 듣고, 쉬는 동안 그림 그리기를 멈출 수 있다
  function hookFrame() {
    var w, d;
    try { w = frame.contentWindow; d = w.document; } catch (e) { return; }
    INPUTS.forEach(function (n) { d.addEventListener(n, touched, { capture: true, passive: true }); });
    d.addEventListener('pointerdown', unlockAudio, true);
    var raf = w.requestAnimationFrame.bind(w), caf = w.cancelAnimationFrame.bind(w), seq = 0;
    w.requestAnimationFrame = function (cb) {
      if (!paused) return raf(cb);
      held.push({ id: --seq, cb: cb, raf: raf }); return seq;
    };
    w.cancelAnimationFrame = function (id) { if (id < 0) held = held.filter(function (h) { return h.id !== id; }); else caf(id); };
    markPaused();
  }
  function markPaused() {
    try { frame.contentDocument.documentElement.toggleAttribute('data-hub-paused', !!paused); } catch (e) { /* 아직 열리는 중 */ }
  }
  function pause(why) {
    if (paused === why) return;
    paused = why; markPaused();
    if (why) { save(); showBanner(null); showScreen(why); return; }
    hideScreen(); touched(); sleepy = false; keepAwake();
    var h = held; held = []; h.forEach(function (x) { x.raf(x.cb); });
    if (frame) frame.focus();
  }

  // ---------- 탭 하나만 시간을 잰다 ----------
  var TAB = sessionStorage.getItem('gameroom_tabid') || Math.random().toString(36).slice(2);
  sessionStorage.setItem('gameroom_tabid', TAB);
  function tabOwner() { try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch (e) { return null; } }
  function tabIsMine() { var l = tabOwner(); return !l || l.id === TAB || Math.abs(Date.now() - l.t) > 3000; }
  function claimTab() { try { localStorage.setItem(LOCK_KEY, JSON.stringify({ id: TAB, t: Date.now() })); } catch (e) { /* 저장 불가 */ } }
  function releaseTab() { var l = tabOwner(); if (l && l.id === TAB) localStorage.removeItem(LOCK_KEY); }

  // ---------- 시간 재기 ----------
  function left() { // 지금 게임을 더 할 수 있는 시간(초)
    var w = C.wallet(S, kid().id, today());
    var scr = S.settings.maxScreenMin * 60 - w.screen - pending;
    return game.kind === 'earn' ? scr : Math.min(scr, w.sec - pending);
  }
  function save() {
    lastSave = performance.now();
    var sec = pending; pending = 0;
    if (!(sec > 0) || !game || !S.settings.on) return;
    var id = sid.kid, kind = game.kind, gid = game.id;
    change(function (s) { C.spend(s, id, kind, sec, today()); C.session(s, id, sid.id, gid, sec, sid.at); });
  }
  function tick() {
    var now = performance.now(), dt = Math.min(2000, now - last) / 1000; last = now;
    if (!frame || document.hidden || !S.settings.on) return;
    if (!tabIsMine()) { pause('tab'); return; }
    if (paused === 'tab') pause(null);
    if (now - lastSave > 1000 || !tabOwner()) claimTab();
    var idle = (now - lastInput) / 1000 * speed;
    if (idle >= SLEEP_SEC && !sleepy) { sleepy = true; allowSleep(); }
    if (idle >= IDLE_SEC) pause('idle');
    if (paused) { lastSave = now - 1001 + 250; return; }
    pending += dt * speed;
    var t = left();
    if (t <= 0) { save(); tones([660, 520, 390]); route(); return; }
    if (now - lastSave > 1000) save();
    if (t > 60) { warned = false; showBanner(null); }
    else if (t <= 10) showBanner(String(Math.ceil(t)), true);
    else {
      if (!warned) { warned = true; tones([880, 880]); }
      showBanner('⏰ 곧 끝나요! ' + Math.ceil(t) + '초 남았어요');
    }
    drawMeter();
  }
  setInterval(tick, 250);

  function drawMeter() {
    if (!frame || !S.settings.on) { meter.textContent = ''; return; }
    var w = C.wallet(S, kid().id, today()), t = left();
    var n = C.coins(S, { sec: w.sec - (game.kind === 'earn' ? 0 : pending) });
    var text = game.kind === 'earn' ? '' : minutes(t);
    if (meter.dataset.v === n + text && meter.firstChild) return;
    meter.dataset.v = n + text; meter.textContent = '';
    meter.append(el('b', { textContent: '🎟 ' + n }));
    if (text) meter.append(el('span', { textContent: text }));
    meter.setAttribute('aria-label', '코인 ' + n + '개' + (text ? ', ' + text + ' 남음' : ''));
    meter.classList.toggle('low', t <= 60);
  }
  function showBanner(text, count) {
    banner.classList.toggle('on', !!text); banner.classList.toggle('count', !!count);
    if (banner.textContent !== (text || '')) banner.textContent = text || '';
  }

  // ---------- 안내 화면 ----------
  function hideScreen() { screen.classList.remove('on'); screen.textContent = ''; screen.dataset.why = ''; }
  function showScreen(why) {
    var box = el('div'), k = kid(), btns = el('div', { className: 'btns' });
    function say(pic, title, text) { box.append(el('div', { className: 'pic', textContent: pic }), el('h3', { textContent: title }), el('p', { textContent: text })); }
    if (why === 'pick') {
      say('👋', '누가 놀까요?', '내 그림을 눌러요');
      S.kids.forEach(function (x) {
        btns.append(el('button', { className: 'big kid', onclick: function () { kidId = x.id; sessionStorage.setItem('gameroom_kid', x.id); route(); } },
          face(x), el('span', { textContent: x.name })));
      });
      box.append(btns, el('div', { className: 'btns' }, btn('🔒 보호자 설정', 'sm', openParent)));
    } else if (why === 'empty') {
      var w = C.wallet(S, k.id, today());
      if (w.earned < S.settings.earnCap) {
        say('🎟', '코인이 다 떨어졌어요', '공부하고 코인을 받아서 또 놀아요!');
        GAMES.filter(function (g) { return g.kind === 'earn'; }).forEach(function (g) { btns.append(btn(g.icon + ' ' + g.title, 'big go', function () { open(g.id); })); });
      } else say('🌙', '오늘 코인을 다 썼어요', '정말 열심히 했어요! 내일 또 만나요.');
      btns.append(btn('🏠 목록으로', 'big', goHome)); box.append(btns);
    } else if (why === 'max') {
      say('🌙', '오늘은 여기까지!', '눈도 쉬어야 해요. 내일 또 만나요.');
      btns.append(btn('🏠 목록으로', 'big', goHome)); box.append(btns);
    } else if (why === 'idle') {
      say('🐢', '아직 놀고 있나요?', '코인 시간은 멈춰 있어요. 누르면 이어서 해요.');
      btns.append(btn('▶ 이어서 하기', 'big go', function () { pause(null); }), btn('🏠 목록으로', 'big', goHome)); box.append(btns);
    } else if (why === 'tab') {
      say('🪟', '다른 창에서 놀고 있어요', '한 번에 한 곳에서만 놀 수 있어요.');
      btns.append(btn('여기서 놀기', 'big go', function () { claimTab(); pause(null); }), btn('🏠 목록으로', 'big', goHome)); box.append(btns);
    }
    screen.textContent = ''; screen.append(box); screen.dataset.why = why; screen.classList.add('on');
  }

  // ---------- 주소에 맞는 화면 (코인 검사는 여기서 한다) ----------
  function route() {
    var m = location.hash.match(/^#\/play\/([\w-]+)/);
    var g = m && GAMES.find(function (x) { return x.id === m[1]; });
    save();
    S = C.parse(localStorage.getItem(C.KEY) || (storageOk ? null : JSON.stringify(S)));
    var k = kid(), why = !k ? 'pick' : g ? C.gate(S, k.id, g.kind, today()) : 'ok';
    if (why !== 'ok' || !g) closeGame();
    if (why !== 'ok') showScreen(why);
    else { if (!paused || !g) hideScreen(); if (g) openGame(g); }
    document.title = (g && why === 'ok' ? g.title + ' · ' : '') + SITE;
    drawHeader();
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function () { save(); releaseTab(); });
  window.addEventListener('storage', function (e) {
    if (e.key !== C.KEY) return;
    S = C.parse(e.newValue); if (!frame) drawHeader();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { save(); return; }
    last = performance.now(); touched();
    // 다른 앱에 다녀오면 브라우저가 잠금을 풀기 때문에 다시 요청한다
    keepAwake();
    if (!frame && !panel.classList.contains('on')) route();
  });

  // ---------- 학습 놀이터와 주고받기 ----------
  function learnProfile() {
    var k = kid(), w = S.settings.on ? C.wallet(S, k.id, today()) : null;
    return { type: 'learn-profile', start: (k.start || {})[game.id] || 2, progress: (S.learn[k.id] || {})[game.id] || {},
      coins: !!w, full: !!w && w.earned >= S.settings.earnCap };
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow || !game || game.kind !== 'earn') return;
    var d = e.data || {}, id = game.id;
    if (d.type === 'learn-hello') frame.contentWindow.postMessage(learnProfile(), location.origin);
    if (d.type !== 'earn-coin' && d.type !== 'round-result') return;
    save();
    var r = change(function (s) { return C.round(s, kid().id, { game: id, mode: d.mode, items: d.items }, today()); });
    var msg = learnProfile(); msg.type = 'round-saved'; msg.granted = r.granted; msg.capped = r.capped;
    frame.contentWindow.postMessage(msg, location.origin);
    drawMeter();
    if (r.granted) {
      var p = $('party'); p.firstElementChild.textContent = '🎟 +1 코인!'; p.classList.add('on');
      tones([523, 659, 784, 1047]); setTimeout(function () { p.classList.remove('on'); }, 1800);
    }
  });

  // ---------- 보호자 설정 ----------
  function closeParent() { panel.classList.remove('on', 'pin'); panel.textContent = ''; route(); }
  function openParent() { if (S.pin) askPin('보호자 비밀번호', function (pin) {
      var r = change(function (s) { return C.checkPin(s, pin, Date.now()); });
      if (r === 'ok') drawParent(); else return r === 'wait' ? '여러 번 틀렸어요. 1분 뒤에 다시 해 주세요.' : '비밀번호가 달라요.';
    }); else newPin(drawParent); }
  function newPin(done) {
    askPin('새 비밀번호 4자리', function (a) {
      askPin('한 번 더 눌러 주세요', function (b) {
        if (a !== b) { newPin(done); panel.querySelector('p').textContent = '두 번호가 달라요. 처음부터 다시 해 주세요.'; return; }
        change(function (s) { C.setPin(s, a); }); done();
      });
    }, '보호자만 아는 번호로 정해 주세요.');
  }
  function askPin(title, done, hint) {
    var v = '', dots = el('div', { className: 'dots', textContent: '○○○○' }), note = el('p', { textContent: hint || '' });
    function press(n) {
      if (n === '←') v = v.slice(0, -1); else if (v.length < 4) v += n;
      dots.textContent = '●●●●'.slice(0, v.length) + '○○○○'.slice(v.length);
      if (v.length === 4) { var err = done(v); if (typeof err === 'string') { note.textContent = err; v = ''; dots.textContent = '○○○○'; } }
    }
    var pad = el('div', { className: 'pad' });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '닫기', '0', '←'].forEach(function (n) {
      pad.append(el('button', { className: 'big', textContent: n, ariaLabel: n === '←' ? '지우기' : n, onclick: function () { if (n === '닫기') closeParent(); else press(n); } }));
    });
    panel.textContent = ''; panel.append(el('div', {}, el('h3', { textContent: '🔒 ' + title }), note, dots, pad));
    panel.classList.add('on', 'pin');
  }

  function drawParent() {
    var top = panel.scrollTop, box = el('div');
    var set = function (fn) { change(fn); drawParent(); };
    function line(label, control) { return el('label', { className: 'line' }, el('span', { textContent: label }), control); }
    function num(key, label, unit) {
      return line(label + ' (' + unit + ')', el('input', { type: 'number', inputMode: 'numeric', value: S.settings[key],
        onchange: function () { var v = this.value; set(function (s) { s.settings[key] = C.limit(key, v); }); } }));
    }
    box.append(el('div', { className: 'line' }, el('h3', { textContent: '🔒 보호자 설정' }), btn('닫기 ✕', 'sm', closeParent)));
    if (!storageOk) box.append(el('p', { textContent: '⚠️ 이 브라우저에 저장할 수 없어요. 사생활 보호 모드인지 확인해 주세요.' }));

    var basic = el('div', { className: 'sec' }, el('h4', { textContent: '🎟 놀이 코인' }),
      line('코인 기능 쓰기', el('input', { type: 'checkbox', checked: S.settings.on, style: { width: '28px', height: '28px' },
        onchange: function () { var v = this.checked; set(function (s) { s.settings.on = v; }); } })));
    if (S.settings.on) basic.append(num('dailyCoins', '하루에 주는 코인', '개'), num('minPerCoin', '코인 1개로 노는 시간', '분'),
      num('earnCap', '공부로 하루에 버는 코인', '최대 개'), num('maxScreenMin', '놀이와 공부를 합친 하루 시간', '최대 분'),
      el('p', { className: 'note', textContent: '하루에 주는 코인은 다음에 새로 받을 때부터 바뀝니다. 남은 코인은 다음 날로 넘어가지 않습니다.' }));
    box.append(basic);

    S.kids.forEach(function (k, i) {
      var day = today(), w = C.wallet(S, k.id, day), n = C.coins(S, w);
      var put = function (fn) { set(function (s) { fn(s.kids[i]); }); };
      var sec = el('div', { className: 'sec' }, el('h4', { textContent: k.avatar + ' ' + k.name }),
        line('이름', el('input', { type: 'text', maxLength: 8, value: k.name, onchange: function () { var v = this.value.trim(); put(function (x) { if (v) x.name = v; }); } })));
      var pics = el('div', { className: 'btns', style: { margin: '0', justifyContent: 'flex-start', gap: '8px' } });
      C.AVATARS.forEach(function (a) { pics.append(btn(a, 'sm' + (a === k.avatar ? ' sel' : ''), function () { put(function (x) { x.avatar = a; }); })); });
      C.COLORS.forEach(function (c) { var b = btn(' ', 'sm' + (c === k.color ? ' sel' : ''), function () { put(function (x) { x.color = c; }); }); b.style.background = c; b.setAttribute('aria-label', '색 ' + c); pics.append(b); });
      sec.append(el('div', { className: 'line' }, pics));
      if (S.settings.on) sec.append(el('div', { className: 'line' }, el('span', { textContent: '오늘 남은 코인 ' + n + '개 (' + minutes(w.sec) + '), 공부로 ' + w.earned + '개 받음' }),
        el('span', { className: 'btns', style: { margin: '0', gap: '8px' } },
          btn('－1', 'sm', function () { set(function (s) { C.adjust(s, k.id, -1, day); }); }), btn('＋1', 'sm', function () { set(function (s) { C.adjust(s, k.id, 1, day); }); }),
          btn('오늘 처음부터', 'sm', function () { if (confirm(k.name + '의 오늘 코인과 시간을 처음으로 되돌릴까요?')) set(function (s) { C.resetToday(s, k.id, day); }); }))));
      GAMES.filter(function (g) { return g.kind === 'earn' && g.modes; }).forEach(function (g) {
        var sel = el('select', { onchange: function () { var v = Number(this.value); put(function (x) { x.start = Object.assign({}, x.start); x.start[g.id] = v; }); } });
        g.modes.forEach(function (m, j) { sel.append(el('option', { value: j + 1, textContent: (j + 1) + '단계 ' + m + '까지' })); });
        sel.value = (k.start || {})[g.id] || 2;
        sec.append(line(g.title + ': 처음부터 열어 둘 단계', sel));
      });
      sec.append(drawReport(k)); box.append(sec);
    });

    box.append(el('div', { className: 'sec' }, el('h4', { textContent: '🔑 비밀번호' }), btn('비밀번호 바꾸기', 'sm', function () { newPin(drawParent); }),
      el('p', { className: 'note', textContent: '모든 기록은 이 기기의 브라우저에만 저장됩니다. 사이트 데이터를 지우면 코인, 설정, 게임 기록이 함께 사라집니다.' })));
    panel.textContent = ''; panel.append(box); panel.classList.remove('pin'); panel.classList.add('on'); panel.scrollTop = top;
  }

  function drawReport(k) {
    var days = [], d = new Date(); d.setHours(12, 0, 0, 0);
    for (var i = 0; i < 7; i++) { days.push(C.dayOf(d)); d.setDate(d.getDate() - 1); }
    var r = C.report(S, k.id, days), table = el('table'), head = el('tr');
    ['날짜', '놀이', '공부', '공부 판', '정답', '받은 코인'].forEach(function (t) { head.append(el('th', { textContent: t })); });
    table.append(head);
    r.days.forEach(function (x) {
      var tr = el('tr');
      [x.day.slice(5).replace('-', '/'), Math.round(x.play / 60) + '분', Math.round(x.learn / 60) + '분', x.rounds, x.total ? Math.round(x.ok / x.total * 100) + '%' : '-', x.coins]
        .forEach(function (t) { tr.append(el('td', { textContent: t })); });
      table.append(tr);
    });
    var det = el('details', {}, el('summary', { textContent: '최근 7일 기록', style: { cursor: 'pointer', padding: '10px 0' } }), el('div', { className: 'scroll' }, table));
    det.open = !!openReports[k.id]; det.addEventListener('toggle', function () { openReports[k.id] = det.open; });
    det.append(el('p', { textContent: '자주 틀린 문제: ' + (r.missed.map(function (m) { return m.key + ' (' + m.n + '번)'; }).join(', ') || '없음') }));
    var list = (S.sessions[k.id] || []).slice(-10).reverse(), ul = el('ul');
    list.forEach(function (s) {
      var g = GAMES.find(function (x) { return x.id === s.game; });
      ul.append(el('li', { textContent: new Date(s.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' · ' + (g ? g.title : s.game) + ' · ' + minutes(s.sec) }));
    });
    if (list.length) det.append(el('p', { textContent: '최근에 한 게임' }), ul);
    return det;
  }
  var openReports = {};

  route();
  setInterval(function () { if (!frame && !document.hidden && !panel.classList.contains('on') && !screen.classList.contains('on')) drawHeader(); }, 30000);
})();
