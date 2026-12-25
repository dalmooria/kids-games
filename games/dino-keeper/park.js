// 공룡 키우기 화면: 만난 공룡을 모아 보는 공룡 동산
(function (root) {
  'use strict';
  var K = root.Keeper, T = root.DinoData.TUNE, app = root.DinoApp, el = app.el;
  var $ = function (q) { return document.querySelector(q); };

  function bornText(d) {
    if (!d.parent) return '처음 만난 친구예요';
    var day = d.born.split('-');
    return Number(day[1]) + '월 ' + Number(day[2]) + '일에 태어났어요';
  }
  function look(d) { return d.grown ? 'adult-happy' : 'baby-happy'; }
  function button(cls, text, tap) { return app.press(el('button', cls, text), { tap: tap }); }

  // 한 종류의 공룡들. 줄에서 고르면 위의 소개가 바뀐다
  function openCard(kind, id) {
    var s = app.game.store, k = app.kind(kind), list = s.dinos.filter(function (d) { return d.kind === kind; });
    var d = list.filter(function (x) { return x.id === id; })[0] || list[0];
    closeCard();
    var card = el('div'), box = el('div'), text = el('div', 'text'), act = el('div', 'do');
    card.id = 'card';
    text.append(el('b', '', d.name || '이름 없음'), k.name, el('br'), bornText(d), el('p', '', k.fact), act);
    if (s.home === d.id) act.append(el('span', '', '💚 지금 돌보고 있어요'));
    else act.append(button('pill', '🏡 데려와서 돌보기', function () {
      K.bring(s, d.id); app.save(); app.sound('heart');
      app.show('nest', { say: app.josa(d.name, '이', '가') + ' 왔어요!' });
    }));
    if (d.parent) act.append(button('pill', '🥚 태어나던 날', function () {
      app.show('hatch', { kind: d.kind, color: d.color, parent: K.find(s, d.parent), replay: true, id: d.id });
    }));
    box.append(app.dino(el('div', 'pic big'), d, look(d)), text, button('close pill', '✕', closeCard));
    if (list.length > 1) {
      var row = el('div', 'row');
      list.forEach(function (x) {
        var b = button(x.id === d.id ? 'on' : '', '', function () { app.sound('tap'); openCard(kind, x.id); });
        b.setAttribute('aria-label', x.name);
        b.append(app.dino(el('span', 'pic'), x, look(x)));
        row.append(b);
      });
      box.append(row);
    }
    card.append(box);
    $('#park').append(card);
    card.classList.add('hold');                   // 공룡을 두 번 누른 손이 막 열린 카드의 버튼을 누르지 않게 한다
    app.calm(T.twiceMs, function () { card.classList.remove('hold'); });
    var on = $('#card .row .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function closeCard() { var c = $('#card'); if (c) c.remove(); }

  app.screens.park = {
    enter: function (props) {
      var s = app.game.store, all = K.park(s), box = $('#park'), head = el('header'), cells = el('div');
      box.textContent = ''; cells.id = 'cells';
      head.append(button('pill', '🏡 보금자리', function () { app.sound('tap'); app.show('nest'); }), el('h1', '', '공룡 동산'),
        el('em', 'pill', all.filter(function (c) { return c.dinos.length; }).length + ' / ' + all.length));
      all.forEach(function (c) {
        var d = c.dinos.filter(function (x) { return x.id === s.home; })[0] || c.dinos[c.dinos.length - 1];
        var cell = button(d ? '' : 'shadow', '', function () {
          if (d) { app.sound('tap'); openCard(c.kind, d.id); }
          else { app.sound('no'); app.say('아직 못 만났어요. 알에서 만날 수 있어요!'); }
        });
        cell.append(app.dino(el('span', 'pic'), d || { kind: c.kind, color: 0 }, d ? look(d) : 'adult-happy'));
        if (d) cell.append(el('b', '', d.name), app.kind(c.kind).name); else cell.append(el('b', '', '?'));
        if (c.dinos.some(function (x) { return !x.laid; })) cell.append(el('i', 'badge', '🥚'));
        if (c.dinos.length > 1) cell.append(el('i', 'count', c.dinos.length + '마리'));
        cells.append(cell);
      });
      box.append(head, cells);
      var one = props.id && K.find(s, props.id);
      if (one) openCard(one.kind, one.id);
    },
    frame: function (ms, ev) { if (ev.indexOf('dusk') >= 0) app.show('nest', { say: app.game.asleep ? '' : '해가 졌어요. 이불을 덮어 주세요' }); }
  };
})(self);
