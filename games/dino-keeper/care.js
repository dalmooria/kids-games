// 공룡 키우기 화면: 처음 고르기, 보금자리와 돌보기, 재우기
(function (root) {
  'use strict';
  var K = root.Keeper, D = root.DinoData, T = D.TUNE, app = root.DinoApp, el = app.el;
  var $ = function (q) { return document.querySelector(q); };

  // ---------- 처음 고르기 ----------
  app.screens.first = {
    enter: function () {
      var box = $('#first'), cards = el('div', 'cards');
      box.textContent = '';
      box.append(el('h1', '', '어떤 공룡을 돌볼까요?'), cards);
      D.DINOS.forEach(function (k) {
        if (!k.starter) return;
        var card = el('button', 'card'), pic = el('div', 'pic');
        app.dino(pic, { kind: k.id, color: 0 }, 'adult-happy');
        card.append(pic, k.name, el('small', '', k.fact));
        app.press(card, { tap: function () { app.sound('heart'); app.show('name', { kind: k.id }); } });
        cards.append(card);
      });
    }
  };

  // ---------- 보금자리 ----------
  var TOOLS = [['feed', 'meat', '먹이'], ['sick', 'syringe', '주사'], ['clean', 'sponge', '청소'], ['play', 'ball', '놀기']];
  var EMOJI = { pet: '🤚', song: '🎵' };
  var NOTES = [['note1', '#F2566B'], ['note2', '#F5A524'], ['note3', '#3FA7D6']];
  var SPOTS = [[520, 66], [1010, 130], [1090, 36], [700, -8]];      // 배경 그림(1344x756)에서 왼쪽, 바닥에서 높이
  var ready = false, body, eggPic, mode, acting, spots, sponge, rubbed, counts, warmSay, turn = 0, pics = [], waited = 0;

  function world() { return $('#world'); }
  function game() { return app.game; }
  function me() { return K.home(game().store); }
  function want() { return game().store.want; }
  function wants(type) { return !!want() && want().type === type; }
  function move(cls) { app.replay(body, cls); app.later(950, function () { body.classList.remove(cls); }); }
  // 하던 것을 접으면 사라지는 예약. 공을 던지고 다른 놀이로 바꾸면 앞의 공은 없던 일이 된다
  function soon(ms, fn) { var n = turn; app.later(ms, function () { if (n === turn) fn(); }); }
  function clear(q) { document.querySelectorAll(q).forEach(function (e) { e.remove(); }); }

  // 공룡 둘레에 하트나 반짝이를 띄운다
  function sparkle(text, n, near) {
    var w = world().getBoundingClientRect(), r = (near || body).getBoundingClientRect();
    for (var i = 0; i < n; i++) {
      var f = el('i', 'fx', text);
      f.style.left = r.left - w.left + r.width * (.2 + .6 * Math.random()) - 23 + 'px';
      f.style.top = r.top - w.top + r.height * (.1 + .4 * Math.random()) + 'px';
      f.style.animationDelay = i * .12 + 's';
      world().append(f);
      app.later(1500 + i * 120, f.remove.bind(f));
    }
  }

  function build() {
    if (ready) return;
    ready = true;
    body = $('#body'); eggPic = $('#egg .pic');
    TOOLS.forEach(function (t) {
      var b = el('button', 'tool'), pic = el('span', 'pic');
      b.dataset.tool = t[0];
      b.append(app.prop(pic, t[1]), t[2]);
      app.press(b, { tap: function () { useTool(t[0]); } });
      $('#tools').append(b);
    });
    for (var i = 0; i < 14; i++) {
      var s = el('i', '', i % 3 ? '✦' : '★');
      s.style.left = (i * 37 + 9) % 97 + '%'; s.style.top = 40 + (i * 23) % 55 + '%'; s.style.animationDelay = -i * .4 + 's';
      $('#stars').append(s);
    }
    app.prop($('#blanket .pic'), 'blanket');
    app.prop(eggPic, 'egg');
    app.press($('#goPark'), { tap: function () { app.sound('tap'); app.show('park'); } });
    app.press($('#dino'), { tap: tapDino });
    app.press($('#blanket'), { tap: tuck });
    app.press($('#eggtap'), {
      tap: tapEgg,
      hold: { ms: T.warmMs, on: function () { return wants('warm') && !game().asleep && !acting; }, move: function (v) { ring('#eggring', v); }, done: warmed }
    });
    app.rub(world(), rub, function () { clear('#sponge'); sponge = null; });
  }
  function ring(q, v) {
    var box = $(q), r = box && box.querySelector('.ring');
    if (!box) return;
    if (!v) { if (r) r.remove(); return; }
    if (!r) { r = el('i', 'ring'); box.append(r); }
    r.style.setProperty('--v', v);
  }

  function face() {
    var d = me(), s = game();
    var pose = s.asleep ? 'sleep' : acting || !want() ? 'happy' : wants('sick') ? 'sick' : 'sad';
    return (d.grown ? 'adult-' : 'baby-') + pose;
  }
  function draw() {
    var g = game(), s = g.store, d = me(), w = want(), data = document.body.dataset, m = K.meter(s);
    data.want = w ? w.type + (w.item ? ':' + w.item : '') : '';
    data.mode = mode || '';
    ['asleep', 'dusk', 'glow'].forEach(function (k) { if (g[k]) data[k] = '1'; else delete data[k]; });

    app.dino(body, d, face());
    $('#dino').style.setProperty('--grow', [.55, .65, .75, 1][K.step(d)]);
    $('#info b').textContent = d.name;
    drawHearts(m);

    // 알
    $('#egg').hidden = $('#eggtap').hidden = !s.egg;
    $('#egg').classList.toggle('glow', g.glow);
    $('#egg').classList.toggle('cold', !g.asleep && wants('warm'));

    // 말풍선
    var bubble = $('#bubble'), key = g.asleep || acting ? '' : data.want;
    bubble.hidden = !key;
    if (bubble.dataset.key !== key) {
      bubble.dataset.key = key; bubble.textContent = '';
      if (key) {
        var name = w.item || { clean: 'sponge', sick: 'syringe', warm: 'egg' }[w.type];
        if (EMOJI[name]) bubble.textContent = EMOJI[name];
        else { var pic = el('div', 'pic'); bubble.append(app.prop(pic, name)); if (name === 'egg') pic.style.transform = 'scale(1.5)'; }
      }
    }
    document.querySelectorAll('.tool').forEach(function (b) {
      b.classList.toggle('want', !g.asleep && !acting && !mode && wants(b.dataset.tool));
      b.classList.toggle('open', mode === b.dataset.tool);
    });

    // 얼룩: 더러울 때 늘 네 개
    if (wants('clean') && !spots) {
      spots = SPOTS.map(function (p) {
        var e = el('div', 'spot pic');
        e.style.left = 'min(calc(var(--p)*' + p[0] + '),calc(100vw - var(--p)*200))'; e.style.bottom = 'calc(var(--p)*' + p[1] + ')';
        world().insertBefore(app.prop(e, 'spot'), $('#night'));
        return { el: e, dirt: 1 };
      });
    }
    if (!wants('clean') && spots) { clear('.spot'); spots = null; }

    // 잠
    $('#zzz').hidden = !g.asleep;
    $('#wake').hidden = !g.asleep || g.dusk;
    $('#blanket').hidden = !g.dusk || g.asleep;
    $('#cover').hidden = !(g.asleep && g.dusk);
  }
  function drawHearts(m) {
    var box = $('#hearts'), key = [m.mode, m.have, m.goal].join();
    if (box.dataset.key === key) return;
    var grew = box.dataset.mode === m.mode && m.have === +box.dataset.have + 1;
    box.dataset.key = key; box.dataset.mode = m.mode; box.dataset.have = m.have; box.textContent = '';
    if (m.mode === 'done') { box.textContent = '다 컸어요. 같이 놀아요!'; return; }
    if (m.mode === 'egg') box.append(el('span', '', '🥚'));
    for (var i = 0; i < m.goal; i++) box.append(el('i', i < m.have ? grew && i === m.have - 1 ? 'on new' : 'on' : ''));
  }

  // ---------- 돌보기 ----------
  function tray(list, make) {
    var box = $('#tray');
    box.textContent = ''; box.hidden = !list;
    document.body.classList.toggle('tray', !!list);
    (list || []).forEach(function (x) { box.append(make(x)); });
  }
  function stop() {                               // 하던 것을 접는다
    turn++; mode = null; rubbed = 0; tray(null);
    clear('#target,#ball,#hand,#sponge'); sponge = null;
    ring('#eggring', 0);
  }
  function shake(text) { app.sound('no'); move('tilt'); app.say(text); }
  function useTool(name) {
    if (acting) return;
    if (game().asleep) { app.sound('tap'); app.say(game().dusk ? '쉿, 푹 자고 있어요' : '쿨쿨 자고 있어요. 공룡을 톡 눌러 깨워요'); return; }
    var again = mode === name;
    stop(); app.sound('tap');
    if (again) { draw(); return; }
    if (name === 'sick') {
      if (!wants('sick')) app.say('지금은 아프지 않아요');
      else { mode = 'sick'; aim(); }
    } else if (name === 'clean') {
      if (!wants('clean')) app.say('보금자리가 깨끗해요');
      else { mode = 'clean'; app.say('얼룩을 쓱쓱 문질러요'); }
    } else {
      mode = name;
      tray(name === 'feed' ? D.FOODS.meat.concat(D.FOODS.plant) : D.PLAYS, function (x) {
        var b = el('button', 'pick');
        b.dataset.item = x;
        if (EMOJI[x]) b.textContent = EMOJI[x]; else b.append(app.prop(el('span', 'pic'), x));
        return app.press(b, { tap: function () { (name === 'feed' ? feed : play)(x); } });
      });
    }
    draw();
  }

  // 다 했다: 바라던 바로 그것이면 하트를 올리고 저장한다. 혼자 놀던 사이에 다른 것을 바라기 시작했으면 그것은 그대로 남는다
  function finish(text, type, item) {
    var ev = wants(type) && want().item === item ? K.satisfy(game()) : [];
    app.save(); stop(); acting = true;
    move('joy'); app.say(text); app.sound('heart'); sparkle('💗', ev.indexOf('heart') >= 0 ? 3 : 1);
    app.later(1000, function () {
      acting = false;
      if (ev.indexOf('step') >= 0) { app.sound('grow'); app.say('쑥쑥! 키가 자랐어요'); sparkle('✨', 5); }
      if (ev.indexOf('grown') >= 0) { app.sound('born'); app.say('우아, ' + app.josa(me().name, '이', '가') + ' 어른이 되었어요!'); sparkle('🎉', 6); }
      if (ev.indexOf('full') >= 0) { app.sound('egg'); app.say(K.eggReady(game().store.egg, app.today()) ? '알에 하트가 가득 찼어요!' : '알이 푹 자고 있어요. 내일 만나요'); }
      draw();
    });
    draw();
  }

  function feed(x) {
    if (acting) return;
    if (!wants('feed')) { shake(want() ? '지금은 다른 걸 바라고 있어요' : '배가 불러요'); return; }
    if (want().item !== x) { shake('그것 말고 다른 걸 먹고 싶대요'); return; }
    stop(); acting = true; app.hush(); draw();
    var food = app.prop(el('i', 'pic'), x), n = 0;
    food.id = 'food'; $('#dino').append(food);
    (function bite() {
      soon(480, function () {
        n++; app.sound('bite'); move('chomp');
        food.firstChild.style.clipPath = 'circle(' + Math.max(0, 62 - n * 62 / T.bites) + '% at 40% 60%)';
        if (n < T.bites) bite();
        else soon(420, function () { food.remove(); acting = false; finish('냠냠, 맛있어요!', 'feed', x); });
      });
    })();
  }

  function play(x) {
    if (acting) return;
    if (wants('play') && want().item !== x) { shake('다른 놀이를 하고 싶대요'); return; }
    if (want() && !wants('play')) { shake('지금은 다른 걸 바라고 있어요'); return; }
    stop(); mode = x; counts = 0;
    if (x === 'ball') {
      var ball = el('button', 'wait'); ball.id = 'ball'; ball.setAttribute('aria-label', '공');
      ball.append(app.prop(el('span', 'pic'), 'ball'));
      app.press(ball, { tap: function () {
        if (ball.classList.contains('fly')) return;
        ball.className = 'fly'; app.sound('ball');
        if (++counts >= 3) acting = true;
        soon(380, function () { app.sound('ball'); move('chomp'); });
        soon(820, function () { ball.className = 'wait'; if (counts >= 3) finish('공놀이 재미있어요!', 'play', x); });
      } });
      world().append(ball); app.say('공을 톡 눌러요');
    } else if (x === 'pet') {
      var hand = el('i', '', '🤚'); hand.id = 'hand';
      world().append(hand); app.say('살살 쓰다듬어 주세요');
    } else {
      tray(NOTES, function (n) {
        var b = el('button', 'pick note', '♪');
        b.style.background = n[1];
        return app.press(b, { tap: function () {
          if (acting) return;
          app.sound(n[0]); move('sway'); sparkle('🎵', 1);
          if (b.classList.contains('done')) return;
          b.classList.add('done');
          if (++counts >= NOTES.length) { acting = true; soon(600, function () { finish('노래가 정말 좋아요!', 'play', x); }); }
        } });
      });
      app.say('세 가지 소리를 들려주세요');
    }
    draw();
  }

  function aim() {
    var t = el('button'); t.id = 'target'; t.setAttribute('aria-label', '주사 놓을 자리');
    t.append(el('i'), app.prop(el('span', 'pic'), 'syringe'));
    // 공룡 버튼 안에 버튼을 넣을 수 없어 같은 자리에 겹쳐 둔다
    var b = $('#dino').getBoundingClientRect(), w = world().getBoundingClientRect();
    t.style.left = b.left - w.left + b.width * .6 - 65 + 'px'; t.style.top = b.top - w.top + b.height * .7 - 65 + 'px';
    t.style.width = t.style.height = '130px'; t.style.zIndex = 3;
    app.press(t, { hold: { ms: T.shotMs, on: function () { return wants('sick') && !acting; }, move: function (v) { ring('#target', v); }, done: function () {
      var p = el('i'); p.id = 'plaster'; $('#dino').append(p);
      app.later(4000, p.remove.bind(p));
      app.sound('shot'); finish('잘 참았어요!', 'sick');
    } }, tap: function () { app.say('반짝이는 곳을 꾹 누르고 있어요'); } });
    world().append(t); app.say('반짝이는 곳을 꾹 눌러요');
  }

  function rub(d, e) {
    var g = game();
    if (g.asleep || acting) return;
    var x = e.clientX, y = e.clientY;
    if (spots && mode !== 'pet') {
      if (!d) return;                             // 그냥 톡 누른 것
      var w = world().getBoundingClientRect();
      if (!sponge) { sponge = app.prop(el('div', 'pic'), 'sponge'); sponge.id = 'sponge'; world().append(sponge); }
      sponge.style.left = x - w.left + 'px'; sponge.style.top = y - w.top + 'px';
      spots.forEach(function (s) {
        var r = s.el.getBoundingClientRect();
        if (s.dirt <= 0 || x < r.left - 30 || x > r.right + 30 || y < r.top - 40 || y > r.bottom + 40) return;
        var was = Math.ceil(s.dirt * 4);
        s.dirt -= d / 300; s.el.style.opacity = Math.max(0, s.dirt);
        if (Math.ceil(s.dirt * 4) < was) app.sound('rub');
        if (s.dirt <= 0) sparkle('✨', 2, s.el);
      });
      if (spots.every(function (s) { return s.dirt <= 0; })) finish('반짝반짝 깨끗해졌어요!', 'clean');
    } else if (mode === 'pet') {
      var b = body.getBoundingClientRect(), was = Math.floor(rubbed / 180);
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) return;
      rubbed += d || 60;                          // 톡톡 두드려도 된다
      if (Math.floor(rubbed / 180) > was) { app.sound('pet'); sparkle('💛', 1); }
      if (rubbed >= 800) finish('기분이 정말 좋아요!', 'play', 'pet');
    }
  }

  function warmed() {
    ring('#eggring', 0); app.replay(eggPic, 'wiggle'); app.sound('egg');
    finish(game().store.egg.warm + 1 >= T.warmTimes ? '알이 아주 따뜻해졌어요!' : '알이 따뜻해졌어요. 꿈틀!', 'warm');
  }
  function tapEgg() {
    var g = game(), e = g.store.egg;
    if (!e || acting) return;
    app.refresh();                                // 다른 창에서 놀아 시간이 줄었을 수 있다
    if (!g.asleep && K.canStart(g, app.left()) && !app.loaded(pics) && waited < T.artMs) { app.replay(eggPic, 'wiggle'); app.sound('knock'); app.say('알이 곧 깨어나요. 조금만 기다려요'); return; }
    if (!g.asleep && K.canStart(g, app.left())) { app.show('hatch', { kind: e.kind, color: e.color, parent: K.find(g.store, e.parent) }); return; }
    app.replay(eggPic, 'wiggle');
    if (K.eggReady(e, app.today())) { app.sound('yawn'); app.say(g.asleep && !g.dusk ? '공룡을 먼저 깨워 주세요' : '조금 더 자고 싶대요. 다음에 깨워 주세요'); return; }
    app.sound('knock');
    if (!g.asleep && wants('warm')) app.say('알을 꾹 누르고 있어요');
    else if (e.warm >= T.warmTimes) app.say('알이 푹 자고 있어요. 내일 만나요');
    else app.say('알이 꿈틀했어요');
  }

  // ---------- 깨우기와 재우기 ----------
  function tapDino() {
    var g = game();
    if (acting) return;
    if (g.asleep) {
      if (K.wake(g, app.left())) { app.sound('peep'); move('joy'); app.say(app.josa(me().name, '이', '가') + ' 일어났어요!'); }
      else { app.sound('yawn'); app.say('음냐음냐… 쿨쿨'); }
      draw(); return;
    }
    if (mode === 'pet' || spots) return;
    app.sound('pet'); move('joy'); sparkle('💛', 1);
  }
  function tuck() {
    if (acting || !K.tuck(game())) return;
    stop(); app.save(); app.sound('sleep'); app.say('잘 자요, ' + me().name); draw();
  }

  // 태어날 준비가 된 알의 그림을 미리 불러 둔다
  function prepare() {
    var s = game().store, e = s.egg;
    if (!e || e.warm < T.warmTimes) return;
    var p = K.find(s, e.parent), list = [D.art(e.kind, e.color, 'hatch'), D.art(e.kind, e.color, 'baby-happy')];
    if (p) list.push(D.art(p.kind, p.color, 'adult-happy'));
    pics = list; app.preload(list);
  }

  app.screens.nest = {
    enter: function (props) {
      build(); acting = false; warmSay = false; waited = 0;
      clear('.fx,#food,#plaster'); body.classList.remove('joy', 'tilt', 'chomp', 'sway');
      stop(); draw(); prepare();
      var d = me(), poses = (d.grown ? ['adult-happy', 'adult-sad', 'adult-sick', 'adult-sleep'] : ['baby-happy', 'baby-sad', 'baby-sick', 'baby-sleep']);
      app.preload(poses.map(function (p) { return D.art(d.kind, d.color, p); }));
      if (props.say) app.say(props.say);
    },
    frame: function (ms, ev) {
      if (game().glow && !app.loaded(pics)) waited += ms;
      if (!ev.length) return;
      prepare(); draw();
      if (ev.indexOf('egg') >= 0) { app.sound('egg'); app.say('우아, 알을 낳았어요!'); sparkle('✨', 5, $('#eggtap')); }
      if (ev.indexOf('want') >= 0) {
        app.sound(wants('warm') ? 'knock' : 'peep');
        if (wants('warm') && !warmSay) { warmSay = true; app.say('알이 추운가 봐요. 알을 꾹 눌러 품어 주세요'); }
      }
      if (ev.indexOf('glow') >= 0) { app.sound('egg'); app.say('알이 깨어나려고 해요! 알을 눌러 보세요'); }
      if (ev.indexOf('dusk') >= 0) { app.sound('yawn'); if (!game().asleep) app.say('해가 졌어요. 이불을 덮어 주세요'); }
    }
  };
})(self);
