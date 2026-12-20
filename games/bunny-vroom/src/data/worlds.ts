export type WorldThemeId = 'meadow' | 'antarctic' | 'candy' | 'beach' | 'sky';

export interface WorldPalette {
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  hillFar: string;
  hillNear: string;
  grassLight: string;
  grassDark: string;
  roadLight: string;
  roadDark: string;
  rumbleLight: string;
  rumbleDark: string;
  laneLine: string;
}

export interface WorldDef {
  id: WorldThemeId;
  name: string;
  emoji: string;
  subtitle: string;
  badgeColor: string;
  isIcy?: boolean;
  propType: 'tree' | 'igloo' | 'lollipop' | 'palm' | 'cloudpillar';
  obstacleStyle: 'meadow' | 'ice' | 'candy' | 'beach' | 'sky';
  goalLabel: string;
  palette: WorldPalette;
}

export interface StageDef {
  id: string;
  worldId: WorldThemeId;
  stageNumber: number;
  name: string;
  distance: number; // meters
  baseSpeed: number; // units per second
  obstacleInterval: number; // average meters between obstacle rows
  curveIntensity: number;
  hillIntensity: number;
  movingObstacleChance: number;
  clearXpBonus: number;
  isEndless?: boolean;
}

export const WORLDS: WorldDef[] = [
  {
    id: 'meadow',
    name: '당근 초원 길',
    emoji: '🥕',
    subtitle: '살랑살랑 꽃과 당근이 가득한 들판',
    badgeColor: '#4ADE80',
    propType: 'tree',
    obstacleStyle: 'meadow',
    goalLabel: '피크닉 아치',
    palette: {
      skyTop: '#60C5FF',
      skyBottom: '#DDF6FF',
      sunColor: '#FFE566',
      hillFar: '#9AE6B4',
      hillNear: '#68D391',
      grassLight: '#86EFAC',
      grassDark: '#4ADE80',
      roadLight: '#F3E8D2',
      roadDark: '#E7D7B9',
      rumbleLight: '#FF8C42',
      rumbleDark: '#FFFDF7',
      laneLine: '#FFFFFF',
    },
  },
  {
    id: 'antarctic',
    name: '반짝 남극 얼음길',
    emoji: '❄️',
    subtitle: '남극탐험처럼 시원한 얼음과 이글루!',
    badgeColor: '#38BDF8',
    isIcy: true,
    propType: 'igloo',
    obstacleStyle: 'ice',
    goalLabel: '이글루 기지',
    palette: {
      skyTop: '#38BDF8',
      skyBottom: '#E0F2FE',
      sunColor: '#FEF9C3',
      hillFar: '#BAE6FD',
      hillNear: '#7DD3FC',
      grassLight: '#F0F9FF',
      grassDark: '#D8F1FF',
      roadLight: '#C8ECFF',
      roadDark: '#B3E3FF',
      rumbleLight: '#38BDF8',
      rumbleDark: '#FFFFFF',
      laneLine: '#FFFFFF',
    },
  },
  {
    id: 'candy',
    name: '달콤 딸기 과자나라',
    emoji: '🍓',
    subtitle: '딸기 크림과 도넛이 반겨주는 길',
    badgeColor: '#FB7185',
    propType: 'lollipop',
    obstacleStyle: 'candy',
    goalLabel: '케이크 성',
    palette: {
      skyTop: '#F9A8D4',
      skyBottom: '#FFF1F2',
      sunColor: '#FDE68A',
      hillFar: '#FBCFE8',
      hillNear: '#F472B6',
      grassLight: '#FFE4EC',
      grassDark: '#FECDD3',
      roadLight: '#D9A077',
      roadDark: '#C88D64',
      rumbleLight: '#FB7185',
      rumbleDark: '#FFF8F0',
      laneLine: '#FFF1F2',
    },
  },
  {
    id: 'beach',
    name: '파랑 바닷가 해변길',
    emoji: '🏖️',
    subtitle: '야자수와 파도 소리가 들리는 모래길',
    badgeColor: '#FBBF24',
    propType: 'palm',
    obstacleStyle: 'beach',
    goalLabel: '해변 파라솔',
    palette: {
      skyTop: '#22D3EE',
      skyBottom: '#CFFAFE',
      sunColor: '#FDE047',
      hillFar: '#67E8F9',
      hillNear: '#2DD4BF',
      grassLight: '#FEF08A',
      grassDark: '#FDE047',
      roadLight: '#FDE6C4',
      roadDark: '#F5D5A7',
      rumbleLight: '#38BDF8',
      rumbleDark: '#FFFBEB',
      laneLine: '#FFFFFF',
    },
  },
  {
    id: 'sky',
    name: '무지개 구름 하늘길',
    emoji: '🌈',
    subtitle: '별똥별과 구름 위를 달리는 마법 길',
    badgeColor: '#A78BFA',
    propType: 'cloudpillar',
    obstacleStyle: 'sky',
    goalLabel: '무지개 궁전',
    palette: {
      skyTop: '#818CF8',
      skyBottom: '#F5D0FE',
      sunColor: '#FEF08A',
      hillFar: '#DDD6FE',
      hillNear: '#C4B5FD',
      grassLight: '#F5F3FF',
      grassDark: '#EDE9FE',
      roadLight: '#FBCFE8',
      roadDark: '#E9D5FF',
      rumbleLight: '#F472B6',
      rumbleDark: '#FDE68A',
      laneLine: '#FFFFFF',
    },
  },
];

export const STAGES: StageDef[] = [
  {
    id: 'meadow-1',
    worldId: 'meadow',
    stageNumber: 1,
    name: '당근 초원 산책',
    distance: 780,
    baseSpeed: 21,
    obstacleInterval: 54,
    curveIntensity: 0.45,
    hillIntensity: 0.25,
    movingObstacleChance: 0,
    clearXpBonus: 32,
  },
  {
    id: 'meadow-2',
    worldId: 'meadow',
    stageNumber: 2,
    name: '꽃밭 깡총 드라이브',
    distance: 920,
    baseSpeed: 23,
    obstacleInterval: 48,
    curveIntensity: 0.7,
    hillIntensity: 0.4,
    movingObstacleChance: 0.12,
    clearXpBonus: 38,
  },
  {
    id: 'antarctic-1',
    worldId: 'antarctic',
    stageNumber: 1,
    name: '펭귄 마을 얼음길',
    distance: 950,
    baseSpeed: 23.5,
    obstacleInterval: 46,
    curveIntensity: 0.85,
    hillIntensity: 0.45,
    movingObstacleChance: 0.18,
    clearXpBonus: 42,
  },
  {
    id: 'antarctic-2',
    worldId: 'antarctic',
    stageNumber: 2,
    name: '오로라 빙하 질주',
    distance: 1080,
    baseSpeed: 25,
    obstacleInterval: 43,
    curveIntensity: 1.05,
    hillIntensity: 0.55,
    movingObstacleChance: 0.24,
    clearXpBonus: 48,
  },
  {
    id: 'candy-1',
    worldId: 'candy',
    stageNumber: 1,
    name: '딸기 크림 산책로',
    distance: 1050,
    baseSpeed: 25,
    obstacleInterval: 43,
    curveIntensity: 0.95,
    hillIntensity: 0.5,
    movingObstacleChance: 0.22,
    clearXpBonus: 50,
  },
  {
    id: 'candy-2',
    worldId: 'candy',
    stageNumber: 2,
    name: '도넛 롤러코스터',
    distance: 1160,
    baseSpeed: 26.5,
    obstacleInterval: 40,
    curveIntensity: 1.15,
    hillIntensity: 0.7,
    movingObstacleChance: 0.28,
    clearXpBonus: 56,
  },
  {
    id: 'beach-1',
    worldId: 'beach',
    stageNumber: 1,
    name: '야자수 모래 해변',
    distance: 1140,
    baseSpeed: 26.5,
    obstacleInterval: 40,
    curveIntensity: 1.05,
    hillIntensity: 0.5,
    movingObstacleChance: 0.3,
    clearXpBonus: 58,
  },
  {
    id: 'sky-1',
    worldId: 'sky',
    stageNumber: 1,
    name: '무지개 구름 대모험',
    distance: 1260,
    baseSpeed: 28,
    obstacleInterval: 38,
    curveIntensity: 1.2,
    hillIntensity: 0.75,
    movingObstacleChance: 0.32,
    clearXpBonus: 70,
  },
];

export const ENDLESS_STAGE: StageDef = {
  id: 'endless-meadow',
  worldId: 'sky',
  stageNumber: 99,
  name: '끝없는 무지개 드라이브',
  distance: 99999,
  baseSpeed: 24,
  obstacleInterval: 44,
  curveIntensity: 0.95,
  hillIntensity: 0.55,
  movingObstacleChance: 0.24,
  clearXpBonus: 0,
  isEndless: true,
};

export function getWorldById(id: WorldThemeId): WorldDef {
  return WORLDS.find((w) => w.id === id) ?? WORLDS[0];
}

export function getStageById(id: string): StageDef {
  if (id === ENDLESS_STAGE.id) return ENDLESS_STAGE;
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
