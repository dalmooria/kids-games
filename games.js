// 🎮 게임 목록
// 새 게임 추가: games/<폴더이름>/ 에 게임을 넣고 아래 배열에 한 줄 추가하면 끝.
//   id     : games/ 아래 폴더 이름 (주소에도 쓰임)
//   title  : 카드에 보일 이름
//   desc   : 한 줄 소개
//   icon   : 이모지, 또는 image 로 그림 경로 지정
//   color  : 카드 배경색
window.GAMES = [
  {
    id: 'bunny-vroom',
    title: '붕붕! 토끼와 친구들',
    desc: '귀여운 친구들과 자동차 모험을 떠나요',
    image: 'games/bunny-vroom/assets/characters/mochi_front.png',
    icon: '🐰',
    color: '#7DD3FC',
  },
  {
    id: 'dino-cook',
    title: '공룡 요리사',
    desc: '공룡을 잡아 맛있게 요리해요',
    icon: '🦖',
    color: '#FDBA74',
  },
];
