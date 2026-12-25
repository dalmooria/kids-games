// 틀린그림찾기 그리기: 장면과 물건을 SVG 글자로 만든다 (화면을 모른다)
// 같은 물건은 늘 같은 글자가 나온다. 그래서 두 그림이 정말 5곳만 다른지 테스트할 수 있다.
// 물건은 자리 가운데를 (0, 0)으로 보고 가로세로 ±55 안에 그린다.
(function (root) {
  'use strict';
  var D = root.SpotScenes, INK = '#33261A', WOOD = '#7C4A21', CREAM = '#FFF7E0';

  function text(s, size, y, color) {
    return '<text y="' + (y || 0) + '" font-size="' + size + '" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="' + (color || INK) + '">' + s + '</text>';
  }

  // ---------- 색을 바꿀 수 있는 물건 ----------
  var PAINT = {
    balloon: function (c) { return '<path d="M0 26 Q10 40 0 54" stroke="#6B7280" stroke-width="3" fill="none"/><ellipse cy="-12" rx="33" ry="39" fill="' + c + '"/><ellipse cx="-11" cy="-26" rx="7" ry="11" fill="#fff" opacity=".6"/>'; },
    flower: function (c) {
      var leaf = '<rect x="-3" y="4" width="6" height="48" fill="#3F8F46"/><ellipse cx="14" cy="34" rx="13" ry="6" fill="#3F8F46"/>';
      return leaf + [[20, 0], [6, 19], [-16, 12], [-16, -12], [6, -19]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + (p[1] - 16) + '" r="15" fill="' + c + '"/>'; }).join('') + '<circle cy="-16" r="11" fill="#fff"/>';
    },
    car: function (c) {
      return '<path d="M-50 22 v-16 q0-8 10-9 l12-2 12-20 q3-5 10-5 h18 q6 0 10 5 l12 19 h6 q10 1 10 12 v16z" fill="' + c + '"/><path d="M-20 -6 l9 -15 h9 v15z M4 -21 h9 l9 15 h-18z" fill="#fff" opacity=".85"/>' +
        [-26, 26].map(function (x) { return '<circle cx="' + x + '" cy="24" r="12" fill="' + INK + '"/><circle cx="' + x + '" cy="24" r="5" fill="#fff"/>'; }).join('');
    },
    umbrella: function (c) { return '<path d="M0 -8 V36 q0 12 -11 12 q-10 0 -10 -10" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-49 0 A49 46 0 0 1 49 0 Q36 -11 24 0 Q12 -11 0 0 Q-12 -11 -24 0 Q-36 -11 -49 0Z" fill="' + c + '"/>'; },
    ball: function (c) { return '<circle r="37" fill="' + c + '"/><path d="M-35 -10 Q0 12 35 -10 M-31 19 Q0 38 31 19" stroke="#fff" stroke-width="7" fill="none"/>'; },
    flag: function (c) { return '<rect x="-32" y="-50" width="7" height="102" rx="3" fill="' + WOOD + '"/><path d="M-25 -47 L46 -23 L-25 1Z" fill="' + c + '"/>'; },
    bucket: function (c) { return '<path d="M-34 -16 A34 34 0 0 1 34 -16" stroke="#6B7280" stroke-width="4" fill="none"/><path d="M-38 -16 L38 -16 L27 44 L-27 44Z" fill="' + c + '"/><ellipse cy="-16" rx="38" ry="9" fill="#fff" opacity=".75"/>'; },
  };

  // ---------- 배움 물건 ----------
  function hand(h) { // 정각의 짧은바늘 끝
    var a = (h * 30 - 90) * Math.PI / 180;
    return 'x2="' + (23 * Math.cos(a)).toFixed(1) + '" y2="' + (23 * Math.sin(a)).toFixed(1) + '"';
  }
  var LEARN = {
    count: function (o) { // 한 줄에 4개씩
      var s = '<rect x="-54" y="-34" width="108" height="68" rx="16" fill="#fff" stroke="#B8733A" stroke-width="5"/>';
      for (var i = 0; i < o.v; i++) s += '<text x="' + (-39 + i % 4 * 26) + '" y="' + (i < 4 ? -15 : 15) + '" font-size="23" text-anchor="middle" dominant-baseline="central">' + o.item + '</text>';
      return s;
    },
    clock: function (o) {
      var s = '<circle r="48" fill="#fff" stroke="' + WOOD + '" stroke-width="7"/>';
      [[12, 0, -35], [3, 35, 0], [6, 0, 35], [9, -35, 0]].forEach(function (n) { s += '<g transform="translate(' + n[1] + ' ' + n[2] + ')">' + text(n[0], 15) + '</g>'; });
      return s + '<line x2="0" y2="-27" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><line ' + hand(o.v) + ' stroke="' + D.COLORS.red + '" stroke-width="7" stroke-linecap="round"/>';
    },
    number: function (o) { return '<rect x="-42" y="-12" width="84" height="64" fill="' + CREAM + '"/><path d="M-54 -10 L0 -54 L54 -10Z" fill="' + D.COLORS[o.color] + '"/><rect x="-27" y="1" width="54" height="37" rx="6" fill="' + INK + '"/>' + text(o.v, 30, 20, '#fff'); },
    letter: function (o) { return '<rect x="-5" y="20" width="10" height="34" fill="' + WOOD + '"/><rect x="-46" y="-47" width="92" height="72" rx="12" fill="' + CREAM + '" stroke="' + WOOD + '" stroke-width="6"/>' + text(o.v, 52, -11); },
  };

  function thing(o) {
    if (!o) return '';
    var body = LEARN[o.id] ? LEARN[o.id](o) : PAINT[o.id] ? PAINT[o.id](D.COLORS[o.color]) : text(D.THINGS[o.id].e, 78), k = o.scale || 1;
    return k === 1 && !o.flip ? body : '<g transform="scale(' + (o.flip ? -k : k) + ' ' + k + ')">' + body + '</g>';
  }

  // ---------- 배경 ----------
  var SKY = '<rect width="600" height="540" fill="#BDE8FF"/><circle cx="560" cy="20" r="60" fill="#FFE27A"/>';
  var BACK = {
    farm: SKY + '<path d="M0 190 Q150 120 320 185 T600 165 V540 H0Z" fill="#A6DD7F"/><path d="M0 370 Q200 320 380 372 T600 350 V540 H0Z" fill="#7CC45C"/>',
    beach: SKY + '<rect y="170" width="600" height="370" fill="#6CCBF0"/><path d="M0 200 q25 -14 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/><path d="M0 375 Q160 340 320 372 T600 355 V540 H0Z" fill="#F6DFA4"/>',
    street: SKY + '<path d="M0 215 V150 H90 V120 H200 V160 H310 V128 H430 V155 H520 V135 H600 V215Z" fill="#F3D9C4"/><rect y="205" width="600" height="155" fill="#AEB6C2"/><path d="M10 345 H600" stroke="#fff" stroke-width="6" stroke-dasharray="44 30"/><rect y="360" width="600" height="180" fill="#EFE2C8"/>',
    room: '<rect width="600" height="540" fill="#FDE9D6"/><rect y="142" width="600" height="13" fill="#C58B5A"/><rect y="330" width="600" height="13" fill="#C58B5A"/><rect y="400" width="600" height="140" fill="#E3BC93"/><ellipse cx="300" cy="475" rx="270" ry="55" fill="#F7D6D0"/>',
  };
  function sceneOf(id) { return D.SCENES.filter(function (s) { return s.id === id; })[0]; }

  function svg(sceneId, objs) {
    return '<svg class="pic" viewBox="0 0 ' + D.W + ' ' + D.H + '" role="img" aria-label="' + sceneOf(sceneId).name + ' 그림">' + BACK[sceneId] +
      sceneOf(sceneId).slots.map(function (s, i) { return '<g data-slot="' + i + '" transform="translate(' + s.x + ' ' + s.y + ')"><g class="thing">' + thing(objs[i]) + '</g></g>'; }).join('') + '<g class="rings"></g></svg>';
  }
  // kind: 'found' 찾음 / 'hint' 힌트(점선)
  function ring(sceneId, slot, kind) {
    var s = sceneOf(sceneId).slots[slot], at = '<circle cx="' + s.x + '" cy="' + s.y + '" r="57" fill="none" ';
    return '<g class="ring ' + kind + '" data-ring="' + slot + '">' + at + 'stroke="#fff" stroke-width="13"/>' + at + 'stroke="' + (kind === 'hint' ? '#7C3AED" stroke-dasharray="20 14' : '#F97316') + '" stroke-width="7"/></g>';
  }

  root.SpotDraw = { thing: thing, svg: svg, ring: ring };
})(typeof self !== 'undefined' ? self : this);
