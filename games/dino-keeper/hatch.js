// 공룡 키우기 화면: 알에서 새끼가 태어나는 장면, 이름 고르기
(function (root) {
  'use strict';
  var K = root.Keeper, D = root.DinoData, T = D.TUNE, app = root.DinoApp, el = app.el;
  var $ = function (q) { return document.querySelector(q); };
  var STAGES = [1, 3, 7];                         // 금이 갈 때마다 보이는 선의 수
  var COLORS = ['#F2566B', '#F5A524', '#FFE36E', '#5EEAD4', '#7DB8F5', '#C79BF2'];

  // ---------- 태어나는 장면 ----------
  // props: { kind, color, parent: 부모 공룡이나 null, replay: 다시 보기면 true, id: 다시 보는 공룡 }
  var p, h, wait, since, cracks;

  function crack(n) {
    document.querySelectorAll('#cracks path').forEach(function (line, i) { if (i < STAGES[n]) line.classList.add('on'); });
  }
  function tap() {
    // 새끼 그림이 아직이면 마지막 한 번을 잠깐 미룬다. 더 늦으면 이모지로 간다
    if (h.phase === 'tap' && h.taps === T.hatchTaps - 1 && wait.left > 0 && since < T.slowMs) { app.replay($('#shell'), 'hit'); return; }
    react(K.tapHatch(h));
  }
  function react(ev) {
    ev.forEach(function (e) {
      if (e === 'tap' || e === 'crack') {
        $('#shell').classList.remove('idle'); app.replay($('#shell'), 'hit');
        app.sound('knock');
        if (e === 'crack') { crack(cracks++); app.sound('crack'); app.later(350, function () { app.sound('peep'); }); }
      }
      if (e === 'open') open();
      if (e === 'born') born();
    });
  }
  function open() {
    crack(2); $('#hint').remove();
    app.sound('crack'); app.sound('open');
    $('#flash').classList.add('on'); $('#hatch').classList.add('open');
    app.later(300, function () { $('#shell').hidden = true; $('#upper').hidden = $('#lower').hidden = false; });
    app.later(1500, function () {
      $('#upper').hidden = $('#lower').hidden = true;
      $('#baby').hidden = false; $('#baby').className = 'rock'; app.sound('peep');
    });
    app.later(3000, function () { app.sound('peep'); });
  }
  function born() {
    var box = $('#hatch'), d = null;
    if (!p.replay) { d = K.bear(app.game.store, app.today()); app.game.glow = false; app.save(); }
    box.append(el('div', '', app.josa(app.kind(p.kind).name, '이에요!', '예요!')));
    box.lastChild.id = 'title';
    for (var i = 0; i < 36; i++) {
      var b = el('i', 'bit');
      b.style.left = Math.random() * 100 + '%'; b.style.background = COLORS[i % COLORS.length];
      b.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; b.style.animationDelay = Math.random() * .7 + 's';
      box.append(b);
    }
    var parent = $('#hatch .parent'); if (parent) parent.classList.add('joy');
    app.sound('born');
    app.later(2600, function () {
      if (p.replay) app.show('park', { id: p.id });
      else app.show('name', { id: d.id, parent: p.parent });
    });
  }

  app.screens.hatch = {
    enter: function (props) {
      var box = $('#hatch'), hatched = D.art(props.kind, props.color, 'hatch');
      p = props; h = K.newHatch(); since = 0; cracks = 0;
      wait = app.preload([hatched, D.art(p.kind, p.color, 'baby-happy')]);
      box.textContent = ''; box.classList.remove('open');
      box.append($('#egg-stage').content.cloneNode(true));
      app.prop($('#shell .pic'), 'egg');
      ['#upper', '#lower', '#baby'].forEach(function (q) { app.dino($(q + ' .pic'), p, 'hatch'); });
      if (p.parent) { var pic = el('div', 'pic parent'); box.insertBefore(app.dino(pic, p.parent, 'adult-happy'), $('#stage')); }
      app.knock($('#stage'), tap);
      app.sound('egg');
    },
    frame: function (ms) {
      since += ms;
      react(K.tickHatch(h, ms, p.replay ? Infinity : app.left()));
    }
  };

  // ---------- 이름 고르기 ----------
  // props: { kind } 처음 고른 공룡, 또는 { id, parent } 막 태어난 새끼
  app.screens.name = {
    enter: function (props) {
      var s = app.game.store, box = $('#name'), baby = props.id ? K.find(s, props.id) : null, shown = [];
      var who = el('div', 'pic who'), picks = el('div', 'picks'), again = el('button', 'again pill', '🎲 다른 이름');
      box.textContent = '';
      app.dino(who, baby || { kind: props.kind, color: 0 }, baby ? 'baby-happy' : 'adult-happy');
      box.append(el('h1', '', baby ? '새 친구의 이름을 지어 주세요' : '이름을 지어 주세요'), who, picks, again);
      if (props.parent) box.append(app.dino(el('div', 'pic parent'), props.parent, 'adult-happy'));
      function offer() {
        var names = K.offerNames(s, app.random, shown);
        shown = names; picks.textContent = '';
        names.forEach(function (n) {
          picks.append(app.press(el('button', 'pill', n), { tap: function () { choose(n); } }));
        });
      }
      function choose(n) {
        if (baby) baby.name = n; else K.startFirst(s, props.kind, n, app.today());
        app.save(); app.sound('heart');
        app.show('nest', { say: props.parent ? app.josa(props.parent.name, '은', '는') + ' 공룡 동산으로 갔어요' : app.josa(n, '이', '가') + (app.game.asleep ? ' 자고 있어요. 톡 눌러 깨워요' : ' 보금자리에 왔어요!') });
      }
      app.press(again, { tap: function () { app.sound('tap'); offer(); } });
      offer();
      // 알을 두드리던 손이 이름까지 골라 버리지 않게, 손이 멈춘 뒤에 이름을 보여 준다
      box.classList.add('hold');
      app.calm(T.calmMs, function () { app.hush(); box.classList.remove('hold'); });
      app.later(3000, function () { if (box.classList.contains('hold')) app.say('손을 잠깐 멈추면 이름이 나와요'); });
    }
  };
})(self);
