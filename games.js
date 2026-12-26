// 🎮 게임 목록
// 새 게임 추가: games/<폴더이름>/ 에 게임을 넣고 아래 배열에 한 줄 추가하면 끝.
//   id     : games/ 아래 폴더 이름 (주소에도 쓰임)
//   kind   : 'play' 는 코인을 쓰는 놀이, 'earn' 은 코인을 얻는 공부 놀이
//   title  : 카드에 보일 이름
//   desc   : 한 줄 소개
//   icon   : 이모지, 또는 image 로 그림 경로 지정
//   color  : 카드 배경색
//   modes  : (earn 만) 쉬운 단계부터 적은 이름. 보호자 설정에 쓰이며 게임 안의 순서와 같아야 함
window.GAMES = [
  {
    id: 'bunny-vroom',
    kind: 'play',
    title: '붕붕! 토끼와 친구들',
    desc: '귀여운 친구들과 자동차 모험을 떠나요',
    image: 'games/bunny-vroom/assets/characters/mochi_front.png',
    icon: '🐰',
    color: '#7DD3FC',
  },
  {
    id: 'dino-cook',
    kind: 'play',
    title: '공룡 요리사',
    desc: '공룡을 잡아 맛있게 요리해요',
    icon: '🦖',
    color: '#FDBA74',
  },
  {
    id: 'block-stack',
    kind: 'play',
    title: '차곡차곡 블록',
    desc: '블록을 쌓아 줄을 채워요',
    icon: '🧱',
    color: '#F9A8D4',
  },
  {
    id: 'dino-keeper',
    kind: 'play',
    title: '공룡 키우기',
    desc: '공룡을 돌보고 알을 깨워요',
    image: 'games/dino-keeper/art/trex-0/hatch.webp',
    icon: '🦕',
    color: '#5EEAD4',
  },
  {
    id: 'blocky-fishing',
    kind: 'play',
    title: '네모네모 낚시',
    desc: '물고기를 낚고 도감을 채워요',
    icon: '🎣',
    color: '#93C5FD',
  },
  {
    id: 'learn-math',
    kind: 'earn',
    title: '수학 놀이터',
    desc: '세고, 더하고, 규칙을 찾아요',
    icon: '🔢',
    color: '#86EFAC',
    modes: ['수 세기', '더하기 빼기', '크기 비교', '10 모으기', '규칙 찾기'],
  },
  {
    id: 'learn-english',
    kind: 'earn',
    title: '영어 놀이터',
    desc: '듣고, 고르고, 글자를 맞혀요',
    icon: '🔤',
    color: '#C4B5FD',
    modes: ['듣고 고르기', '첫소리 찾기', '대문자 소문자', '빈칸 철자'],
  },
  {
    id: 'spot-diff',
    kind: 'earn',
    title: '틀린그림찾기',
    desc: '두 그림에서 다른 곳을 찾아요',
    icon: '🔍',
    color: '#FCD34D',
    modes: ['그림 찾기', '숫자와 글자', '기억해서 찾기'],
  },
];
