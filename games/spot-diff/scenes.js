// 틀린그림찾기의 장면과 물건 (데이터만)
// 새 장면: SCENES 에 자리 14개와 구역별 물건을 적는다. npm test 가 겹침과 짝을 확인한다.
(function (root) {
  'use strict';
  var COLORS = { red: '#E5484D', blue: '#3B82F6', yellow: '#FACC15', purple: '#8B5CF6', orange: '#F97316' };
  // 색을 구별하기 어려운 아이도 알아볼 수 있는 짝만 쓴다(빨강과 초록, 파랑과 보라는 쓰지 않는다)
  var COLOR_PAIRS = [['red', 'blue'], ['yellow', 'blue'], ['yellow', 'purple'], ['orange', 'blue']];

  // paint: 색을 바꿀 수 있는 물건(game.js 가 그림) / e: 이모지
  // flip: 옆모습이라 뒤집으면 바로 보이는 것 / swap: 서로 바꿀 짝. 둘 다 안드로이드 이모지 모양을 보고 골랐다
  // 이모지는 2018년까지 나온 것만 쓴다. 없는 기기에서는 네모로 보여 찾을 수 없다
  var THINGS = {
    balloon: { paint: true }, flower: { paint: true }, car: { paint: true }, umbrella: { paint: true },
    ball: { paint: true }, flag: { paint: true }, bucket: { paint: true },
    bird: { e: '🐦', flip: true, swap: 'owl' }, owl: { e: '🦉', swap: 'bird' },
    helicopter: { e: '🚁', flip: true }, rainbow: { e: '🌈' }, butterfly: { e: '🦋' },
    cow: { e: '🐄', flip: true, swap: 'horse' }, horse: { e: '🐎', flip: true, swap: 'cow' },
    tractor: { e: '🚜', flip: true }, tree: { e: '🌳' },
    rooster: { e: '🐓', flip: true, swap: 'turtle' }, turtle: { e: '🐢', flip: true, swap: 'rooster' },
    sunflower: { e: '🌻', swap: 'tulip' }, tulip: { e: '🌷', swap: 'sunflower' },
    sailboat: { e: '⛵', swap: 'dolphin' }, dolphin: { e: '🐬', flip: true, swap: 'sailboat' },
    fish: { e: '🐠', flip: true, swap: 'octopus' }, octopus: { e: '🐙', swap: 'fish' },
    crab: { e: '🦀', swap: 'palm' }, palm: { e: '🌴', swap: 'crab' }, shell: { e: '🐚' }, snail: { e: '🐌', flip: true },
    bus: { e: '🚌', swap: 'scooter' }, scooter: { e: '🛵', flip: true, swap: 'bus' }, truck: { e: '🚚', flip: true },
    dog: { e: '🐕', swap: 'rabbit' }, rabbit: { e: '🐇', swap: 'dog' }, cat: { e: '🐈' },
    teddy: { e: '🧸', swap: 'books' }, books: { e: '📚', swap: 'teddy' }, hat: { e: '👒' }, trumpet: { e: '🎺', flip: true }, guitar: { e: '🎸' },
    trex: { e: '🦖', flip: true, swap: 'elephant' }, elephant: { e: '🐘', flip: true, swap: 'trex' }, gift: { e: '🎁' },
    sneaker: { e: '👟', flip: true, swap: 'boot' }, boot: { e: '👢', swap: 'sneaker' },
  };

  // 5개, 5개, 4개씩 세 줄. 줄마다 높이를 조금씩 어긋나게 해 장면마다 다르게 보인다
  function slots(top, mid, low) {
    var x5 = [60, 180, 300, 420, 540], x4 = [90, 230, 370, 510];
    function row(zone, xs, y, dy) { return xs.map(function (x, i) { return { x: x, y: y + dy[i], zone: zone }; }); }
    return row('top', x5, 85, top).concat(row('mid', x5, 270, mid), row('low', x4, 455, low));
  }
  var SCENES = [
    { id: 'farm', name: '농장', slots: slots([5, -15, 10, -10, 15], [0, 12, -8, 10, -5], [-5, 12, 0, 15]), things: {
      top: ['bird', 'owl', 'balloon', 'helicopter', 'butterfly'],
      mid: ['cow', 'horse', 'tractor', 'tree', 'car'],
      low: ['rooster', 'turtle', 'sunflower', 'tulip', 'flower', 'bucket'] } },
    { id: 'beach', name: '바닷가', slots: slots([-10, 12, -5, 15, 0], [10, -10, 8, -5, 12], [10, -8, 15, 0]), things: {
      top: ['balloon', 'flag', 'helicopter', 'rainbow'],
      mid: ['sailboat', 'dolphin', 'fish', 'octopus', 'ball'],
      low: ['crab', 'palm', 'shell', 'snail', 'umbrella', 'bucket', 'ball'] } },
    { id: 'street', name: '가게 거리', slots: slots([12, 0, -12, 8, -8], [-10, 8, 0, 12, -6], [0, 14, -6, 10]), things: {
      top: ['balloon', 'flag', 'bird', 'owl', 'helicopter'],
      mid: ['bus', 'scooter', 'truck', 'car', 'tree'],
      low: ['dog', 'rabbit', 'cat', 'flower', 'umbrella', 'ball'] } },
    { id: 'room', name: '내 방', slots: slots([0, 0, 0, 0, 0], [6, -6, 10, -10, 4], [12, 0, 12, -4]), things: {
      top: ['teddy', 'books', 'hat', 'trumpet', 'guitar'],
      mid: ['trex', 'elephant', 'gift', 'umbrella', 'balloon'],
      low: ['sneaker', 'boot', 'cat', 'ball', 'car', 'bucket'] } },
  ];

  root.SpotScenes = {
    W: 600, H: 540, SLOT: 110, COLORS: COLORS, COLOR_PAIRS: COLOR_PAIRS, THINGS: THINGS, SCENES: SCENES,
    NUMBER_PAIRS: [[6, 9], [2, 5], [3, 8], [1, 7], [12, 21], [13, 31], [14, 41]],
    LETTER_PAIRS: [['가', '거'], ['나', '너'], ['고', '구'], ['도', '두'], ['모', '무'], ['오', '우'], ['사', '자'], ['바', '파']],
    COUNT_ITEMS: ['🍎', '🥕', '🍓', '🍪', '🍌'],
  };
})(typeof self !== 'undefined' ? self : this);
