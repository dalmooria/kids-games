export type TrailType = 'carrot' | 'snow' | 'heart' | 'cloud' | 'star' | 'rainbow';

export interface CharacterStats {
  maxHearts: number;
  jumpMultiplier: number;
  boostDurationBonus: number; // extra seconds
  starExpMultiplier: number;
  startShield: boolean;
  iceGrip: boolean;
  magnetBonus: number; // extra pickup width
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  carName: string;
  unlockLevel: number;
  description: string;
  cheerPhrase: string;
  passiveLabel: string;
  backSprite: string;
  frontSprite: string;
  primaryColor: string;
  secondaryColor: string;
  cardBg: string;
  trailType: TrailType;
  hornNotes: number[];
  stats: CharacterStats;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'mochi',
    name: '모찌',
    title: '꼬마 흰토끼',
    carName: '당근 미니 오픈카',
    unlockLevel: 1,
    description: '귀가 쫑긋! 당근을 좋아하는 씩씩한 꼬마 토끼예요.',
    cheerPhrase: '깡총깡총! 같이 신나게 달리자!',
    passiveLabel: '당근 자석 살짝 넓어짐',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/mochi_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/mochi_front.png`,
    primaryColor: '#FF8C42',
    secondaryColor: '#FFF3E6',
    cardBg: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)',
    trailType: 'carrot',
    hornNotes: [523.25, 659.25],
    stats: {
      maxHearts: 3,
      jumpMultiplier: 1.0,
      boostDurationBonus: 0,
      starExpMultiplier: 1.0,
      startShield: false,
      iceGrip: false,
      magnetBonus: 0.12,
    },
  },
  {
    id: 'pingu',
    name: '핑구',
    title: '아기 펭귄',
    carName: '반짝 얼음 썰매카',
    unlockLevel: 2,
    description: '남극에서 놀러 온 동글동글 귀여운 아기 펭귄이에요!',
    cheerPhrase: '뒤뚱뒤뚱~ 얼음길도 문제없어!',
    passiveLabel: '얼음길 미끄럼 방지 ❄️',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/pingu_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/pingu_front.png`,
    primaryColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
    cardBg: 'linear-gradient(135deg, #F0F9FF 0%, #BAE6FD 100%)',
    trailType: 'snow',
    hornNotes: [587.33, 783.99],
    stats: {
      maxHearts: 3,
      jumpMultiplier: 1.04,
      boostDurationBonus: 0.4,
      starExpMultiplier: 1.0,
      startShield: false,
      iceGrip: true,
      magnetBonus: 0.12,
    },
  },
  {
    id: 'berry',
    name: '베리',
    title: '딸기 크림 토끼',
    carName: '딸기 케이크카',
    unlockLevel: 3,
    description: '달콤한 딸기 리본을 단 사랑스러운 분홍 토끼예요!',
    cheerPhrase: '퐁실퐁실! 높이 점프해 볼까?',
    passiveLabel: '점프 높이 UP! 💗',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/berry_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/berry_front.png`,
    primaryColor: '#FB7185',
    secondaryColor: '#FFE4E6',
    cardBg: 'linear-gradient(135deg, #FFF1F2 0%, #FECDD3 100%)',
    trailType: 'heart',
    hornNotes: [659.25, 783.99, 1046.5],
    stats: {
      maxHearts: 3,
      jumpMultiplier: 1.15,
      boostDurationBonus: 0.5,
      starExpMultiplier: 1.05,
      startShield: false,
      iceGrip: false,
      magnetBonus: 0.16,
    },
  },
  {
    id: 'somi',
    name: '솜이',
    title: '구름 아기 고양이',
    carName: '솜사탕 구름카',
    unlockLevel: 4,
    description: '구름처럼 폭신하고 포근한 아기 고양이예요!',
    cheerPhrase: '야옹~ 무지개 부스터로 슝 날아가자!',
    passiveLabel: '무지개 부스터 더 길게! ☁️',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/somi_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/somi_front.png`,
    primaryColor: '#60A5FA',
    secondaryColor: '#EFF6FF',
    cardBg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
    trailType: 'cloud',
    hornNotes: [698.46, 880.0],
    stats: {
      maxHearts: 4,
      jumpMultiplier: 1.08,
      boostDurationBonus: 1.5,
      starExpMultiplier: 1.05,
      startShield: false,
      iceGrip: false,
      magnetBonus: 0.18,
    },
  },
  {
    id: 'byuri',
    name: '별이',
    title: '달토끼 우주인',
    carName: '별빛 UFO 우주카',
    unlockLevel: 5,
    description: '달나라에서 별을 모으러 온 반짝반짝 우주 토끼예요!',
    cheerPhrase: '우주 끝까지 붕붕! 반짝이는 별을 모아줘!',
    passiveLabel: '별 경험치 +25% ✨',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/byuri_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/byuri_front.png`,
    primaryColor: '#A78BFA',
    secondaryColor: '#F3E8FF',
    cardBg: 'linear-gradient(135deg, #FAF5FF 0%, #E9D5FF 100%)',
    trailType: 'star',
    hornNotes: [523.25, 659.25, 783.99, 1046.5],
    stats: {
      maxHearts: 4,
      jumpMultiplier: 1.12,
      boostDurationBonus: 1.0,
      starExpMultiplier: 1.25,
      startShield: false,
      iceGrip: true,
      magnetBonus: 0.28,
    },
  },
  {
    id: 'luna',
    name: '루나',
    title: '왕관 무지개 요정 토끼',
    carName: '무지개 마차 슈퍼카',
    unlockLevel: 6,
    description: '반짝이는 왕관과 무지개 날개를 가진 전설의 귀여운 토끼예요!',
    cheerPhrase: '반짝반짝! 무지개 마법으로 출발하자!',
    passiveLabel: '시작 보호막 + 무지개 마법 👑',
    backSprite: `${import.meta.env.BASE_URL}assets/characters/luna_back.png`,
    frontSprite: `${import.meta.env.BASE_URL}assets/characters/luna_front.png`,
    primaryColor: '#F472B6',
    secondaryColor: '#FDF2F8',
    cardBg: 'linear-gradient(135deg, #FEF3C7 0%, #FCE7F3 50%, #E0E7FF 100%)',
    trailType: 'rainbow',
    hornNotes: [523.25, 659.25, 783.99, 1046.5, 1318.5],
    stats: {
      maxHearts: 4,
      jumpMultiplier: 1.18,
      boostDurationBonus: 2.0,
      starExpMultiplier: 1.3,
      startShield: true,
      iceGrip: true,
      magnetBonus: 0.35,
    },
  },
];

export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
