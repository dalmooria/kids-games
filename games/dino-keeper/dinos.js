// 공룡 키우기 데이터: 조절할 숫자, 먹이, 이름, 공룡 목록 (화면을 모른다)
// 공룡 추가: art/<id>-0/ 에 POSES 의 그림 9장을 넣고 DINOS 에 한 줄을 더한다. 그림이 없는 공룡을 넣으면 npm test 가 실패한다.
(function (root) {
  'use strict';
  var TUNE = {
    maxFrameMs: 100,          // 한 프레임에 흐르는 최대 시간. 오래 멈췄다 돌아와도 한꺼번에 흐르지 않는다
    restMs: 10000,            // 들어준 뒤 다음 것을 바라기까지
    wakeRestMs: 2000,         // 깨어난 뒤 처음 바라기까지
    bag: ['feed', 'feed', 'play', 'play', 'clean', 'sick'],   // 이 묶음을 섞어 차례로 바란다
    firstEggHearts: 8,        // 처음 고른 공룡이 첫 알을 낳기까지
    growHearts: 36,           // 새끼가 어른이 되기까지
    stepHearts: 12,           // 새끼가 한 번 커지기까지
    eggHearts: 12,            // 어른이 알을 낳기까지
    storeHearts: 12,          // 알에 모이는 하트의 최대
    warmTimes: 3,             // 알을 품는 횟수
    hatchTaps: 6, autoTapMs: 300, openMs: 5000,               // 태어나는 장면
    duskSec: 60, glowSec: 270, startSec: 120, autoSec: 30,    // 남은 놀이 시간(초). 빛난 뒤 손을 놓고 있으면 2분 뒤 쉬는 화면이 뜬다
    calmMs: 800, twiceMs: 400, slowMs: 3000, artMs: 10000,    // 두드리던 손이 멈춘 것으로 볼 시간, 두 번 누른 것으로 볼 시간, 그림이 늦으면 이모지로 바꿀 시간, 새끼 그림이 없으면 알을 못 깨우는 시간
    bites: 3, shotMs: 1000, spots: 4, warmMs: 2000            // 돌보기 하나에 드는 손길
  };

  var FOODS = { meat: ['meat', 'fish'], plant: ['leaf', 'berry'] };
  var PLAYS = ['ball', 'pet', 'song'];
  var POSES = ['hatch', 'baby-happy', 'baby-sad', 'baby-sick', 'baby-sleep', 'adult-happy', 'adult-sad', 'adult-sick', 'adult-sleep'];

  var NAMES = ['콩이', '두리', '초코', '뭉치', '별이', '보리', '까미', '토리', '하루', '구름', '단추', '호두', '감자', '몽이', '쿠키', '바다',
    '솔이', '도토리', '방울', '라떼', '망고', '번개', '새싹', '우주', '딸기', '만두', '찐빵', '복숭아', '탱이', '쿵쿵이', '뿔뿔이', '초롱이',
    '반짝이', '달콩', '알콩', '로키', '루루', '모모', '티티', '코코', '젤리', '푸딩', '포포', '한입이', '통통이', '씩씩이', '용용이', '무지개'];

  // colors: 기본 색 말고 그림이 준비된 색의 수
  var DINOS = [
    { id: 'trex', name: '티라노사우루스', diet: 'meat', starter: true, colors: 2, fact: '팔은 짧지만 무는 힘이 아주 세요.' },
    { id: 'trike', name: '트리케라톱스', diet: 'plant', starter: true, colors: 2, fact: '얼굴에 뿔이 세 개 있어요.' },
    { id: 'brachio', name: '브라키오사우루스', diet: 'plant', starter: true, colors: 2, fact: '목이 길어서 높은 나뭇잎도 먹어요.' },
    { id: 'stego', name: '스테고사우루스', diet: 'plant', starter: false, colors: 2, fact: '등에 커다란 판이 줄지어 있어요.' },
    { id: 'ankylo', name: '안킬로사우루스', diet: 'plant', starter: false, colors: 2, fact: '꼬리 끝에 단단한 방망이가 있어요.' },
    { id: 'para', name: '파라사우롤로푸스', diet: 'plant', starter: false, colors: 2, fact: '머리 위 긴 볏으로 뿌우 소리를 냈대요.' },
    { id: 'raptor', name: '벨로키랍토르', diet: 'meat', starter: false, colors: 2, fact: '깃털이 있고 발톱이 갈고리처럼 휘었어요.' },
    { id: 'spino', name: '스피노사우루스', diet: 'meat', starter: false, colors: 2, fact: '등에 커다란 돛이 있고 물고기를 잘 먹어요.' },
    { id: 'pachy', name: '파키케팔로사우루스', diet: 'plant', starter: false, colors: 2, fact: '머리뼈가 아주 두껍고 단단해요.' },
    { id: 'dilo', name: '딜로포사우루스', diet: 'meat', starter: false, colors: 2, fact: '머리 위에 볏이 두 개 있어요.' }
  ];

  function art(kind, color, pose) { return 'art/' + kind + '-' + color + '/' + pose + '.webp'; }

  root.DinoData = { TUNE: TUNE, FOODS: FOODS, PLAYS: PLAYS, POSES: POSES, NAMES: NAMES, DINOS: DINOS, art: art };
})(self);
