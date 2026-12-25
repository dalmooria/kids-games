// 틀린그림찾기 화면: 그림 보여 주기, 누르기, 읽어 주기. 규칙은 rules.js, 그림은 draw.js 에 있다.
// 단계를 바꾸면 games.js 의 modes 이름도 함께 바꾼다.
(function () {
  'use strict';
  var L = window.Learn, R = window.SpotRules, G = window.SpotDraw, el = L.el, N = 5, lastScene;

  function button(label, name, fn) { var b = el('button', '', label); if (name) b.setAttribute('aria-label', name); b.onclick = fn; return b; }

  // 위(⬅, 안내, 🔊), 가운데(그림), 아래(읽어 준 말, 찾은 개수, 버튼) 틀을 만든다
  function layout(api, side) {
    var top = el('div', 'top'), ask = el('div', 'ask'), pics = el('div', 'pics'), foot = el('div', 'foot'), told = el('div', 'told'), dots = el('div', 'dots'), spoken = '';
    for (var i = 0; i < N; i++) dots.append(el('i'));
    told.setAttribute('aria-live', 'polite');
    top.append(button('⬅', '단계 고르기', api.menu), ask, button('🔊', '다시 듣기', function () { api.speak([[spoken, 'ko-KR']]); }));
    foot.append(told, dots, side); api.clear().append(top, pics, foot);
    return {
      pics: pics,
      ask: function (text, say) { ask.textContent = text; spoken = say || text; api.speak([[spoken, 'ko-KR']]); },
      say: function (text) { told.textContent = text; if (text) api.speak([[text, 'ko-KR']]); },
      dot: function (i, ok) { var d = dots.children[i]; d.className = ok ? 'ok' : 'no'; d.textContent = ok ? '✓' : ''; },
    };
  }
  function picture(sceneId, objs) { var d = el('div'); d.innerHTML = G.svg(sceneId, objs); return d.firstChild; }

  // 손을 뗄 때, 처음 누른 자리로 알린다. touches 는 함께 보이는 그림끼리 같이 쓴다
  function onTap(svg, sceneId, touches, fn) {
    svg.addEventListener('pointerdown', function (e) {
      var at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      R.touchDown(touches, e.pointerId, R.slotAt(sceneId, at.x, at.y), e.timeStamp);
      try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 이미 뗀 손가락 */ }
    });
    svg.addEventListener('pointerup', function (e) { var s = R.touchUp(touches, e.pointerId, e.timeStamp); if (s >= 0) fn(s); });
    svg.addEventListener('pointercancel', function (e) { R.touchUp(touches, e.pointerId, e.timeStamp); });
    svg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function ring(svg, sceneId, slot, kind) {
    var box = svg.querySelector('.rings'), old = box.querySelector('[data-ring="' + slot + '"]');
    if (old) old.remove();
    box.insertAdjacentHTML('beforeend', G.ring(sceneId, slot, kind));
  }
  function shake(svg, slot) { svg.querySelector('[data-slot="' + slot + '"] .thing').classList.add('no'); }

  // ---------- 1, 2단계: 두 그림에서 5곳 찾기 ----------
  function find(stage) {
    return function (api) {
      var round = R.makeRound(stage, Math.random, lastScene), play = R.newPlay(round), id = round.scene; lastScene = id;
      var hint = button('💡 힌트', '', function () { var s = R.useHint(play, Math.random); if (s < 0) return; hint.disabled = true; both(s, 'hint'); });
      var touches = R.newTouches(), ui = layout(api, hint), svgs = [picture(id, round.a), picture(id, round.b)];
      function both(slot, kind) { svgs.forEach(function (s) { ring(s, id, slot, kind); }); }
      svgs.forEach(function (svg) {
        ui.pics.append(svg);
        onTap(svg, id, touches, function (slot) {
          if (R.isDone(play)) return;
          var r = R.tap(play, slot);
          if (r === 'wrong') { shake(svg, slot); api.beep([260]); }
          if (r !== 'found') return;
          both(slot, 'found'); api.beep([660, 880]); ui.dot(play.found.length - 1, true); hint.disabled = play.hint >= 0 || R.isDone(play);
          ui.say(round.diffs.filter(function (d) { return d.slot === slot; })[0].say);
          if (R.isDone(play)) api.later(2500, function () { api.finish(R.items(play)); });
        });
      });
      ui.ask('다른 곳 5군데를 찾아요', '다른 곳 다섯 군데를 찾아요');
    };
  }

  // ---------- 3단계: 그림을 외웠다가 바뀐 것 하나 찾기 ----------
  function memory(api) {
    var mem = R.newMemory(R.makeMemory(Math.random)), svg, act;
    var side = button('', '', function () { if (act) act(); }), ui = layout(api, side), frame = el('div', 'frame');
    ui.pics.classList.add('one'); ui.pics.append(frame);

    function show(q, objs) { if (svg) svg.remove(); svg = picture(q.scene, objs); frame.prepend(svg); }
    function rest() { act = null; side.disabled = true; }
    // 두 버튼이 같은 자리에 있어 1초 뒤에 켠다. 바로 켜면 한 번 더 누른 손에 다음 버튼까지 눌린다
    function ready(label, fn) { rest(); side.textContent = label; act = fn; api.later(1000, function () { if (act === fn) side.disabled = false; }); }
    // 가린 채로 그림을 바꾼다. 바로 바꾸면 바뀐 곳이 번쩍여 기억하지 않아도 보인다
    function cover(then) {
      var curtain = el('div', 'curtain', '🙈'); rest(); frame.append(curtain);
      api.later(1000, function () { then(); curtain.classList.add('open'); api.later(250, function () { curtain.remove(); }); });
    }
    function look() {
      var q = mem.qs[mem.at];
      show(q, q.before); ui.ask('잘 보고 기억해요'); ready('다 봤어요', function () { cover(choose); });
    }
    function choose() {
      var q = mem.qs[mem.at], n = mem.at, done = false;
      show(q, q.after); ui.say(''); ui.ask('무엇이 바뀌었을까요?');
      ready('👀 다시 보기', function () { done = true; R.memPeek(mem); cover(look); });
      onTap(svg, q.scene, R.newTouches(), function (slot) {
        var r = done ? 'none' : R.memTap(mem, slot);
        if (r === 'none') return;
        done = true; rest();
        if (r === 'right') api.beep([660, 880]); else { shake(svg, slot); api.beep([260]); }
        if (r === 'again') { ui.say('처음 그림을 다시 볼까요?'); api.later(900, function () { cover(look); }); return; }
        ring(svg, q.scene, q.slot, 'found'); ui.dot(n, mem.items[n].ok); ui.say(r === 'right' ? '맞아요!' : '여기가 바뀌었어요');
        api.later(r === 'right' ? 1200 : 2000, function () { if (mem.at === N) api.finish(mem.items); else { ui.say(''); look(); } });
      });
    }
    look();
  }

  L.start({
    title: '틀린그림찾기', icon: '🔍', lang: 'ko-KR',
    text: {
      goal: '별 4개를 모으면 🎟 코인 1개!',
      good: function (n) { return '별 ' + n + '개를 받았어요.'; },
      bad: '별 4개를 모으면 코인을 받아요. 천천히 보고 다시 해 볼까요?',
    },
    modes: [
      { id: 'pic', name: '그림 찾기', icon: '🎈🐄', run: find('pic') },
      { id: 'learn', name: '숫자와 글자', icon: '3 가', run: find('learn') },
      { id: 'memory', name: '기억해서 찾기', icon: '🙈', run: memory },
    ],
  });
})();
