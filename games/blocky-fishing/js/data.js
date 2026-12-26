'use strict';
// ───────── 게임 데이터: 희귀도 · 장비 · 보트 · 지역 · 물고기 · 보스 ─────────
const BOSS_CHANCE = 0.01; // 보스 서식 지역에서 입질 1회당 정확히 1%

const RARITY = [
  { id: 'common', name: '일반', en: 'Common', color: '#8fa3ad', w: 100, xp: 10, price: 10 },
  { id: 'uncommon', name: '고급', en: 'Uncommon', color: '#3fbf5f', w: 48, xp: 22, price: 34 },
  { id: 'rare', name: '희귀', en: 'Rare', color: '#2f9bff', w: 20, xp: 55, price: 115 },
  { id: 'epic', name: '영웅', en: 'Epic', color: '#b45cff', w: 8, xp: 140, price: 420 },
  { id: 'legendary', name: '전설', en: 'Legendary', color: '#ff9d1c', w: 2.6, xp: 380, price: 1600 },
  { id: 'mythical', name: '신화', en: 'Mythical', color: '#ff4d7e', w: 0.8, xp: 1000, price: 6500 },
];

const RODS = [
  { id: 'rod0', name: '기본 낚싯대', price: 0, max: 8, dur: 60, power: 1, cast: 14, desc: '처음 받은 정든 나무 낚싯대', c: ['#9a6b3d', '#7b5230', '#e8dcc3'] },
  { id: 'rod1', name: '초보자용 낚싯대', price: 400, max: 35, dur: 100, power: 1.25, cast: 17, desc: '가볍고 다루기 쉬운 입문용', c: ['#4cae6a', '#2f7d49', '#f4f4f4'] },
  { id: 'rod2', name: '튼튼한 낚싯대', price: 2800, max: 180, dur: 180, power: 1.6, cast: 20, desc: '묵직한 물고기도 버티는 힘', c: ['#3d7fd1', '#27538f', '#dfe9f5'] },
  { id: 'rod3', name: '고급 낚싯대', price: 16000, max: 1200, dur: 300, power: 2.1, cast: 24, desc: '장인이 만든 정밀한 낚싯대', c: ['#a34fd6', '#6d2f94', '#ffd766'] },
  { id: 'rod4', name: '전설의 낚싯대', price: 90000, max: 12000, dur: 600, power: 3, cast: 30, desc: '심연의 고래도 끌어올린다', c: ['#ffc21f', '#d98a00', '#ff5e7a'] },
];
const LINES = [
  { id: 'line0', name: '기본 줄', price: 0, max: 10, desc: '얇고 평범한 나일론 줄', c: '#f3f3f3' },
  { id: 'line1', name: '튼튼한 줄', price: 600, max: 120, desc: '여러 겹으로 꼰 합사 줄', c: '#58c26e' },
  { id: 'line2', name: '고급 줄', price: 8000, max: 1200, desc: '강철 섬유를 섞은 줄', c: '#5aa9ff' },
  { id: 'line3', name: '전설의 줄', price: 60000, max: 12000, desc: '별빛으로 짠, 끊어지지 않는 줄', c: '#ffcf33' },
];
const LURES = [
  { id: 'spoon', name: '기본 스푼 루어', price: 0, speed: 1, rare: 1, desc: '무난하게 두루 통하는 은색 스푼' },
  { id: 'minnow', name: '물고기 모양 루어', price: 250, speed: 1.15, rare: 1.05, desc: '작은 물고기를 쫓는 포식자용' },
  { id: 'worm', name: '벌레 모양 루어', price: 250, speed: 1.15, rare: 1.05, desc: '바닥을 뒤지는 물고기가 좋아함' },
  { id: 'shiny', name: '반짝이는 루어', price: 2200, speed: 1.3, rare: 1.35, desc: '빛에 끌리는 화려한 물고기용' },
  { id: 'rare', name: '희귀 루어', price: 12000, speed: 1.5, rare: 1.9, desc: '희귀 등급 이상이 더 자주 접근' },
  { id: 'legend', name: '전설 루어', price: 55000, speed: 1.8, rare: 2.8, desc: '전설과 신화를 부르는 루어' },
];
const LURE_PREF = 3; // 선호 루어를 쓰면 등장 가중치 3배

const BOATS = [
  { id: 'boat0', name: '나무 보트', price: 500, speed: 5.5, accel: 4, turn: 1.7, color: '#a8713c', desc: '노를 저어 가는 소박한 쪽배' },
  { id: 'boat1', name: '낚시 보트', price: 2000, speed: 8.5, accel: 6, turn: 1.8, color: '#3f8fd9', desc: '작은 모터와 낚싯대 거치대' },
  { id: 'boat2', name: '스피드 보트', price: 5000, speed: 16, accel: 13, turn: 2.1, color: '#ef4b4b', desc: '물살을 가르는 가장 날렵한 배' },
  { id: 'boat3', name: '대형 낚시 보트', price: 15000, speed: 11, accel: 6, turn: 1.3, color: '#ffffff', desc: '조타실을 갖춘 든든한 원양 어선' },
  { id: 'boat4', name: '황금 보트', price: 50000, speed: 20, accel: 15, turn: 2.0, color: '#ffc524', desc: '온몸이 황금으로 빛나는 최고의 배' },
];
const BOAT_COLORS = ['#a8713c', '#3f8fd9', '#ef4b4b', '#ffffff', '#ffc524', '#37b57a', '#ff8fc0', '#8a63d8', '#2b3440'];

// lv: 필요 레벨, cost: 잠금 해제 코인, boat: 필요한 보트 단계
const REGIONS = [
  { id: 'grass', name: '초원 호수', lv: 1, cost: 0, mult: 1, layout: 'lake', desc: '햇살과 꽃이 가득한 평화로운 호수',
    sky: ['#4aa8f0', '#cfeeff'], water: ['#5fd6d0', '#1b7fb4'], ground: ['#76c84f', '#5fb040'], soil: '#9b6b43', bed: '#d9c48c', rock: '#9aa3a8' },
  { id: 'forest', name: '깊은 숲속 호수', lv: 3, cost: 300, mult: 1.5, layout: 'lake', desc: '안개 낀 침엽수림 속 고요한 호수',
    sky: ['#5b9fc0', '#c9e2d6'], water: ['#4fae96', '#0f4d55'], ground: ['#4c8a45', '#3b7340'], soil: '#6b4b34', bed: '#8a7a55', rock: '#7d8a86' },
  { id: 'river', name: '강과 폭포', lv: 5, cost: 900, mult: 2, layout: 'river', desc: '커다란 폭포에서 흘러내리는 맑은 강',
    sky: ['#3f9be8', '#d9f0ff'], water: ['#8fe8ee', '#2b91c9'], ground: ['#8cc653', '#6fae45'], soil: '#8a6a4e', bed: '#b9b7a8', rock: '#8f979c' },
  { id: 'beach', name: '바닷가', lv: 7, cost: 1800, mult: 2.5, layout: 'beach', desc: '등대가 지키는 하얀 모래 해변',
    sky: ['#3aa0f2', '#e6f6ff'], water: ['#63d8e0', '#1766b0'], ground: ['#f0dba0', '#e6cd8a'], soil: '#d6b878', bed: '#eedca6', rock: '#8c8f94' },
  { id: 'tropic', name: '열대 바다', lv: 10, cost: 4500, mult: 3.5, layout: 'beach', desc: '산호초와 야자수의 에메랄드 바다',
    sky: ['#17b0f5', '#ffeccf'], water: ['#4ff0d8', '#0593c4'], ground: ['#fff0c2', '#f5dfa4'], soil: '#e2c284', bed: '#fff1c9', rock: '#a08f86' },
  { id: 'ice', name: '얼음 호수', lv: 12, cost: 7000, mult: 4, layout: 'lake', desc: '눈 덮인 산에 둘러싸인 얼음 호수',
    sky: ['#7fbce8', '#eef7ff'], water: ['#a9ecf7', '#2f7fb5'], ground: ['#f4fbff', '#e3f0f8'], soil: '#a9bccb', bed: '#b8cfdd', rock: '#8fa6b8' },
  { id: 'deep', name: '깊은 바다', lv: 14, cost: 10000, mult: 6, layout: 'sea', boat: 1, desc: '검은 파도 아래 거대한 상어가 산다',
    sky: ['#3b7bb8', '#b9d3e6'], water: ['#2f86b0', '#0a2f63'], ground: ['#7ba65a', '#69944d'], soil: '#7a6a58', bed: '#5d7a88', rock: '#6d7780' },
  { id: 'icesea', name: '얼음 바다', lv: 16, cost: 18000, mult: 8, layout: 'sea', boat: 2, desc: '오로라 아래 유빙이 떠다니는 바다',
    sky: ['#4f8fc4', '#dff1fb'], water: ['#7fd4ee', '#123f7c'], ground: ['#f2faff', '#dcecf6'], soil: '#9fc7e0', bed: '#7fa9c4', rock: '#8fb4cc' },
  { id: 'volcano', name: '화산 바다', lv: 19, cost: 32000, mult: 11, layout: 'sea', boat: 3, desc: '용암이 끓어오르는 붉은 바다',
    sky: ['#7a3b3b', '#ffb27a'], water: ['#e0764a', '#5a1a2e'], ground: ['#4a4146', '#3b3338'], soil: '#352c31', bed: '#5a3a3a', rock: '#2f282c' },
  { id: 'abyss', name: '심해', lv: 22, cost: 50000, mult: 15, layout: 'sea', boat: 4, desc: '빛나는 수정과 고대 유적의 심연',
    sky: ['#2a1f5c', '#8a6fc9'], water: ['#5a4fc0', '#0d0a33'], ground: ['#5d4f8a', '#4c4076'], soil: '#3a305c', bed: '#3c3470', rock: '#463c70' },
];

const BEHAVIORS = {
  calm: { name: '느긋함', surge: 0.7, freq: 0.6, speed: 0.7, hint: '차분하게 버텨요' },
  dart: { name: '재빠름', surge: 0.9, freq: 1.7, speed: 1.6, hint: '짧고 잦은 돌진을 해요' },
  dive: { name: '잠수', surge: 1.25, freq: 0.8, speed: 0.9, hint: '깊이 파고들어요' },
  jump: { name: '점프', surge: 1.15, freq: 1.1, speed: 1.3, hint: '물 위로 뛰어올라요' },
  brute: { name: '괴력', surge: 1.45, freq: 0.75, speed: 1.0, hint: '오래 세게 당겨요' },
  drift: { name: '떠다님', surge: 0.55, freq: 0.5, speed: 0.4, hint: '흐느적거려요' },
  erratic: { name: '변덕', surge: 1.05, freq: 1.4, speed: 1.2, hint: '언제 튈지 몰라요' },
};

// 모델: b 몸통, c [등, 옆, 배, 지느러미, 무늬], n 길이·h 높이·w 폭(복셀), p 무늬, t 꼬리, d 등지느러미, x 추가 장식
const FISH = [];
function reg(region, rows) {
  const R = REGIONS.find(r => r.id === region);
  for (const [id, name, rar, wmin, wmax, lmin, lmax, lure, beh, m] of rows) {
    const base = Math.round(RARITY[rar].price * R.mult * (1 + Math.min(0.5, Math.log10(1 + wmax) * 0.15)));
    FISH.push({ id, name, rar, region, w: [wmin, wmax], l: [lmin, lmax], lure, beh, m,
      price: [Math.max(3, Math.round(base * 0.6)), Math.round(base * 1.8)] });
  }
}
reg('grass', [
  ['bungeo', '붕어', 0, .1, 1.5, 10, 38, 'worm', 'calm', { b: 'oval', n: 13, h: 7, w: 3, c: ['#6f7a4a', '#a9a764', '#e4dcae', '#8a8050', '#8c8b52'], p: 'net', t: 'fork', d: 'long' }],
  ['ingeo', '잉어', 1, 1, 14, 35, 95, 'worm', 'brute', { b: 'torp', n: 17, h: 6, w: 5, c: ['#7a5b34', '#b98a4a', '#eed9a4', '#b56a3c', '#94703d'], p: 'net', t: 'fork', d: 'long', x: ['whisker'] }],
  ['goldcarp', '황금잉어', 4, 2, 18, 40, 100, 'legend', 'brute', { b: 'torp', n: 17, h: 7, w: 5, c: ['#ffb300', '#ffd23b', '#fff3b0', '#ff8f1f', '#ffe98a'], p: 'net', t: 'fan', d: 'long', x: ['whisker'] }],
  ['pirami', '피라미', 0, .01, .08, 6, 16, 'spoon', 'dart', { b: 'slim', n: 12, h: 3, w: 3, c: ['#4d7f8c', '#a8d7d6', '#f1fbf8', '#ef8a62', '#ff7f6b'], p: 'bands', t: 'fork', d: 'std' }],
  ['megi', '메기', 1, .5, 8, 30, 90, 'worm', 'dive', { b: 'cat', n: 17, h: 5, w: 7, c: ['#3e443a', '#5a6150', '#cfcdb2', '#3a3f36', '#2f342c'], p: 'none', t: 'fan', d: 'none', x: ['whisker', 'whisker2'] }],
  ['bluegill', '블루길', 0, .05, .9, 8, 26, 'spoon', 'dart', { b: 'disc', n: 11, h: 8, w: 3, c: ['#2f4f6b', '#4f7fa0', '#f1a13c', '#2c5a7d', '#23405a'], p: 'stripeV', t: 'fork', d: 'spike' }],
  ['bass', '배스', 1, .3, 4, 20, 55, 'minnow', 'jump', { b: 'torp', n: 15, h: 6, w: 5, c: ['#46653a', '#7f9c56', '#eff0d8', '#5d7d42', '#2e4426'], p: 'stripeH', t: 'fork', d: 'spike', x: ['jaw'] }],
  ['ssogari', '쏘가리', 2, .3, 5, 20, 60, 'minnow', 'erratic', { b: 'torp', n: 15, h: 7, w: 5, c: ['#8a6a1f', '#d3a93a', '#f7e7a8', '#b98822', '#4b3410'], p: 'leopard', t: 'fan', d: 'spike', x: ['jaw'] }],
  ['gamulchi', '가물치', 2, 1, 9, 35, 100, 'minnow', 'brute', { b: 'long', n: 21, h: 4, w: 5, c: ['#2e3426', '#565b3d', '#c8c49a', '#3d4230', '#1d2118'], p: 'bands', t: 'fan', d: 'long' }],
  ['hyangeo', '향어', 1, .8, 9, 30, 75, 'worm', 'calm', { b: 'oval', n: 15, h: 8, w: 5, c: ['#5b5a33', '#8e8648', '#d9cb87', '#6f6635', '#e8e2b4'], p: 'bigscale', t: 'fork', d: 'long' }],
  ['chambungeo', '참붕어', 0, .02, .3, 6, 14, 'worm', 'calm', { b: 'oval', n: 10, h: 5, w: 3, c: ['#5d6d63', '#b7c0ad', '#f3f2e2', '#a7a886', '#454f48'], p: 'stripeH', t: 'fork', d: 'std' }],
  ['napjaru', '납자루', 0, .01, .1, 5, 12, 'spoon', 'dart', { b: 'disc', n: 10, h: 6, w: 3, c: ['#3e7d74', '#8fd3c2', '#ffd9d9', '#ff7d8c', '#46b0d8'], p: 'half', t: 'fork', d: 'long' }],
  ['gangjunchi', '강준치', 1, .3, 6, 30, 95, 'minnow', 'jump', { b: 'slim', n: 19, h: 5, w: 3, c: ['#7d94a3', '#dce7ee', '#ffffff', '#b3c2cc', '#a5b9c6'], p: 'none', t: 'fork', d: 'std', x: ['upjaw'] }],
  ['dongja', '동자개', 0, .03, .5, 10, 28, 'worm', 'erratic', { b: 'cat', n: 13, h: 4, w: 5, c: ['#4d4320', '#c7a22d', '#f8e79a', '#7a6420', '#3a3014'], p: 'bands', t: 'fork', d: 'std', x: ['whisker'] }],
]);
reg('forest', [
  ['songeo', '송어', 0, .3, 4, 20, 60, 'spoon', 'jump', { b: 'torp', n: 15, h: 5, w: 3, c: ['#5e6f63', '#a7b3a0', '#f2efe2', '#b28a66', '#3c473f'], p: 'spots', t: 'fork', d: 'std' }],
  ['rainbow', '무지개송어', 1, .4, 6, 25, 75, 'spoon', 'jump', { b: 'torp', n: 16, h: 5, w: 3, c: ['#4f7a6a', '#c9d8d2', '#f7f7f2', '#7d9a86', '#ff6f91'], p: 'rainbow', t: 'fork', d: 'std' }],
  ['sancheoneo', '산천어', 0, .05, .8, 12, 32, 'worm', 'dart', { b: 'torp', n: 13, h: 5, w: 3, c: ['#5a6a3f', '#c8b86f', '#fff6da', '#e59a4d', '#47597b'], p: 'parr', t: 'fork', d: 'std' }],
  ['brown', '갈색송어', 1, .5, 8, 25, 80, 'minnow', 'dive', { b: 'torp', n: 16, h: 6, w: 3, c: ['#5b3d22', '#a9783f', '#f3dca0', '#7c5228', '#c8362f'], p: 'spots', t: 'fan', d: 'std' }],
  ['euneo', '은어', 0, .03, .4, 10, 28, 'spoon', 'dart', { b: 'slim', n: 14, h: 4, w: 3, c: ['#6c8063', '#dbe6cf', '#ffffff', '#c8cf8e', '#f3dd4a'], p: 'cheek', t: 'fork', d: 'sail' }],
  ['bigbass', '큰입배스', 2, .6, 8, 25, 70, 'minnow', 'jump', { b: 'cat', n: 15, h: 7, w: 5, c: ['#2f5a37', '#6fa056', '#f4f2da', '#437a45', '#1e3a25'], p: 'stripeH', t: 'fork', d: 'spike', x: ['jaw', 'jaw2'] }],
  ['eel', '장어', 1, .2, 4, 40, 110, 'worm', 'erratic', { b: 'eel', n: 24, h: 3, w: 3, c: ['#33372c', '#4d5340', '#dcd7b0', '#3e4335', '#2a2d24'], p: 'none', t: 'point', d: 'ribbon' }],
  ['bigmegi', '대형메기', 3, 8, 70, 90, 230, 'worm', 'brute', { b: 'cat', n: 20, h: 7, w: 9, c: ['#2b2f33', '#4a5057', '#d8d2c4', '#30353a', '#6b7480'], p: 'leopard', t: 'fan', d: 'std', x: ['whisker', 'whisker2'] }],
  ['sturgeon', '철갑상어', 3, 10, 90, 90, 230, 'rare', 'brute', { b: 'long', n: 22, h: 5, w: 5, c: ['#4e5b63', '#7e8d95', '#e6e8e4', '#5a6870', '#cfd8dc'], p: 'none', t: 'shark', d: 'back', x: ['scute', 'snout', 'whisker'] }],
  ['goldtrout', '황금송어', 4, .6, 7, 25, 75, 'legend', 'jump', { b: 'torp', n: 16, h: 6, w: 3, c: ['#f29b1d', '#ffcf3f', '#fff6c4', '#ff7a45', '#ff5a4a'], p: 'rainbow', t: 'fan', d: 'sail' }],
  ['whitetrout', '흰색송어', 2, .5, 6, 25, 70, 'shiny', 'calm', { b: 'torp', n: 16, h: 5, w: 3, c: ['#eef3f7', '#ffffff', '#ffffff', '#ffd4dc', '#ffc2cc'], p: 'rainbow', t: 'fan', d: 'std' }],
  ['bluetrout', '청색송어', 2, .5, 6, 25, 70, 'shiny', 'dart', { b: 'torp', n: 16, h: 5, w: 3, c: ['#1b4fae', '#4b9bff', '#d5ecff', '#2368d9', '#0f2f73'], p: 'spots', t: 'fork', d: 'sail' }],
]);
reg('river', [
  ['salmon', '연어', 2, 2, 16, 50, 110, 'shiny', 'jump', { b: 'torp', n: 18, h: 6, w: 5, c: ['#4c6b5a', '#e0533f', '#f7b7a0', '#8c3a33', '#2f4a3c'], p: 'mask', t: 'fork', d: 'std', x: ['hook'] }],
  ['hwangeo', '황어', 0, .1, 1.5, 15, 45, 'spoon', 'calm', { b: 'torp', n: 14, h: 5, w: 3, c: ['#5d6350', '#d2b25c', '#fff1c9', '#e0813f', '#ff8a3b'], p: 'stripeH', t: 'fork', d: 'std' }],
  ['kkeokji', '꺽지', 1, .05, .7, 10, 28, 'minnow', 'erratic', { b: 'oval', n: 12, h: 6, w: 5, c: ['#3f5145', '#6d8266', '#c5cba5', '#4a5e4c', '#26352c'], p: 'stripeV', t: 'fan', d: 'spike', x: ['earspot'] }],
  ['kkeuri', '끄리', 0, .05, .8, 12, 35, 'minnow', 'dart', { b: 'slim', n: 15, h: 5, w: 3, c: ['#3b74a8', '#bcd9ec', '#ffffff', '#ff9c5b', '#5cc2e8'], p: 'bands', t: 'fork', d: 'std', x: ['jaw'] }],
  ['moraemuji', '모래무지', 0, .02, .3, 8, 25, 'worm', 'calm', { b: 'slim', n: 14, h: 3, w: 3, c: ['#b09463', '#dcc692', '#fff6dc', '#c9ae78', '#6b532f'], p: 'dots', t: 'fork', d: 'std', x: ['whisker'] }],
  ['swiri', '쉬리', 1, .01, .06, 6, 15, 'shiny', 'dart', { b: 'slim', n: 14, h: 3, w: 3, c: ['#2b3f73', '#ffa43d', '#ffffff', '#ffd25c', '#5a7fe0'], p: 'triline', t: 'fork', d: 'std' }],
  ['dolgogi', '돌고기', 0, .01, .1, 6, 15, 'worm', 'erratic', { b: 'cat', n: 11, h: 4, w: 3, c: ['#5c4a34', '#a8895e', '#ecdcb8', '#caa56d', '#2b2118'], p: 'stripeH', t: 'fork', d: 'std', x: ['snoutpig'] }],
  ['chammaja', '참마자', 0, .03, .4, 10, 25, 'worm', 'calm', { b: 'torp', n: 14, h: 4, w: 3, c: ['#7e8b86', '#cdd6cf', '#fbfbf3', '#c9c39b', '#4f5c59'], p: 'dotrows', t: 'fork', d: 'sail', x: ['whisker'] }],
  ['pike', '강꼬치고기', 3, 2, 22, 50, 130, 'minnow', 'erratic', { b: 'long', n: 22, h: 5, w: 3, c: ['#3e5b2f', '#7b9a4a', '#f0efc9', '#b06a35', '#dbe59a'], p: 'dots', t: 'fork', d: 'back', x: ['longjaw'] }],
  ['giantsturgeon', '거대 철갑상어', 5, 80, 450, 200, 480, 'legend', 'brute', { b: 'long', n: 26, h: 7, w: 7, c: ['#3a4350', '#66758a', '#dfe4ea', '#4b596b', '#f2d48a'], p: 'bands', t: 'shark', d: 'back', x: ['scute', 'snout', 'whisker', 'whisker2'] }],
]);
reg('beach', [
  ['godeungeo', '고등어', 0, .2, 2, 20, 50, 'spoon', 'dart', { b: 'torp', n: 16, h: 5, w: 3, c: ['#1f6f8f', '#c4dde5', '#ffffff', '#5b8a9a', '#0f3548'], p: 'wavy', t: 'lun', d: 'two' }],
  ['jeongeori', '정어리', 0, .03, .2, 10, 25, 'spoon', 'dart', { b: 'slim', n: 13, h: 4, w: 3, c: ['#2f5f9a', '#c9d9ea', '#ffffff', '#9fb4c8', '#22406b'], p: 'dotrows', t: 'fork', d: 'std' }],
  ['galchi', '갈치', 1, .3, 4, 60, 180, 'shiny', 'erratic', { b: 'ribbon', n: 26, h: 4, w: 1, c: ['#d3dfe8', '#f3f9ff', '#ffffff', '#a8c0d2', '#bcd'], p: 'none', t: 'point', d: 'ribbon', x: ['jaw'] }],
  ['chamdom', '참돔', 2, .8, 10, 30, 100, 'worm', 'brute', { b: 'oval', n: 14, h: 8, w: 5, c: ['#d8434f', '#ff8a86', '#ffe1da', '#e65a5f', '#59c8ff'], p: 'dots', t: 'fork', d: 'spike' }],
  ['gamseongdom', '감성돔', 1, .5, 6, 25, 65, 'worm', 'brute', { b: 'oval', n: 14, h: 8, w: 5, c: ['#3c444c', '#818c95', '#e6e9ea', '#4a535b', '#59636c'], p: 'stripeV', t: 'fork', d: 'spike' }],
  ['nongeo', '농어', 1, .8, 9, 35, 100, 'minnow', 'jump', { b: 'torp', n: 18, h: 5, w: 3, c: ['#5f7480', '#cfdbe0', '#ffffff', '#7d929d', '#3a4a54'], p: 'dots', t: 'fork', d: 'two', x: ['jaw'] }],
  ['gwangeo', '광어', 1, .8, 9, 30, 90, 'minnow', 'dive', { b: 'flat', n: 14, h: 2, w: 9, c: ['#7a6540', '#94794c', '#f7f2e6', '#66532f', '#c9ae74'], p: 'leopard', t: 'fan' }],
  ['ureok', '우럭', 0, .3, 3, 18, 50, 'worm', 'dive', { b: 'oval', n: 13, h: 7, w: 5, c: ['#36322e', '#5a524a', '#a59a8a', '#3f3933', '#7a6e60'], p: 'spots', t: 'fan', d: 'spike', x: ['jaw'] }],
  ['dodari', '도다리', 0, .2, 2, 15, 45, 'worm', 'dive', { b: 'flat', n: 11, h: 2, w: 9, c: ['#6d5b45', '#8b7458', '#fbf5e8', '#a78c5f', '#4a3c2c'], p: 'dots', t: 'fan' }],
  ['muneo', '문어', 2, 1, 18, 40, 150, 'worm', 'drift', { b: 'octo', c: ['#b5322f', '#d9534a', '#ffb7a0', '#c23c37', '#ffd9c9'] }],
  ['ojingeo', '오징어', 1, .1, 1.5, 15, 45, 'shiny', 'drift', { b: 'squid', c: ['#d98f7a', '#f7d3c3', '#fff1ea', '#e8a48f', '#b5533f'] }],
  ['gabojing', '갑오징어', 2, .3, 5, 15, 50, 'shiny', 'drift', { b: 'cuttle', c: ['#7a5a44', '#c39d78', '#f3e2c8', '#e6c79f', '#4d3626'] }],
  ['kkotge', '꽃게', 0, .1, .8, 12, 22, 'worm', 'erratic', { b: 'crab', c: ['#3f7f8c', '#5aa2a8', '#f2f2e6', '#e8693f', '#dfeee8'], x: ['paddle'] }],
  ['daege', '대게', 2, .5, 3, 40, 90, 'rare', 'calm', { b: 'crab', c: ['#d9632f', '#f08a4a', '#ffe2c0', '#e8743a', '#ffd0a0'], x: ['longleg'] }],
  ['haepari', '해파리', 0, .2, 6, 15, 80, 'shiny', 'drift', { b: 'jelly', c: ['#cfe7ff', '#a9d0ff', '#ffffff', '#ffb8e0', '#e3f2ff'] }],
  ['shark', '상어', 4, 60, 400, 180, 420, 'rare', 'brute', { b: 'shark', n: 22, h: 6, w: 5, c: ['#5b6b78', '#7f909d', '#f4f6f7', '#56656f', '#3f4c56'], p: 'none', t: 'shark', d: 'shark', x: ['gill', 'teeth'] }],
]);
reg('tropic', [
  ['tang', '열대어', 0, .1, .8, 10, 30, 'spoon', 'dart', { b: 'disc', n: 11, h: 7, w: 3, c: ['#1746c9', '#2f6bff', '#3f7cff', '#ffd91f', '#0a1540'], p: 'half', t: 'fork', d: 'long' }],
  ['clown', '흰동가리', 0, .02, .3, 6, 15, 'worm', 'calm', { b: 'oval', n: 11, h: 6, w: 3, c: ['#ff6a13', '#ff8427', '#ffa04d', '#ff7a1c', '#ffffff'], p: 'clown', t: 'fan', d: 'std' }],
  ['butterfly', '나비고기', 0, .05, .4, 8, 22, 'spoon', 'dart', { b: 'disc', n: 10, h: 9, w: 3, c: ['#ffd62e', '#ffe666', '#fffbe0', '#ffc400', '#22262b'], p: 'eyeband', t: 'fan', d: 'long', x: ['snoutpig'] }],
  ['angel', '엔젤피시', 1, .1, 1.5, 12, 38, 'shiny', 'calm', { b: 'disc', n: 11, h: 9, w: 3, c: ['#2746b8', '#3d7bf0', '#ffe14d', '#ffcc21', '#ffe14d'], p: 'stripeH2', t: 'fan', d: 'trail' }],
  ['puffer', '복어', 1, .3, 5, 15, 60, 'worm', 'erratic', { b: 'puffer', n: 10, h: 9, w: 9, c: ['#b08a2f', '#e8c75a', '#ffffff', '#f2b233', '#5a431a'], p: 'spots', t: 'fan', d: 'back', x: ['thorn'] }],
  ['lionfish', '쏠배감펭', 2, .3, 2, 15, 42, 'minnow', 'drift', { b: 'oval', n: 12, h: 6, w: 5, c: ['#a32c22', '#d85a3c', '#ffe3cf', '#c8452e', '#fff2e6'], p: 'stripeV', t: 'fan', d: 'quill', x: ['quillfin'] }],
  ['tuna', '참치', 3, 40, 350, 120, 300, 'minnow', 'brute', { b: 'torp', n: 19, h: 8, w: 7, c: ['#17305f', '#7f97b5', '#eef3f8', '#ffd22e', '#2b4a80'], p: 'none', t: 'lun', d: 'two', x: ['finlet'] }],
  ['marlin', '청새치', 4, 60, 500, 200, 430, 'rare', 'jump', { b: 'torp', n: 20, h: 6, w: 5, c: ['#153a8f', '#4f82d9', '#eef5ff', '#1c4bb3', '#8cc2ff'], p: 'stripeV', t: 'lun', d: 'long', x: ['bill'] }],
  ['sailfish', '돛새치', 3, 20, 100, 150, 340, 'minnow', 'jump', { b: 'slim', n: 20, h: 5, w: 3, c: ['#20497a', '#9bb8cf', '#ffffff', '#2f3f9e', '#6d7bff'], p: 'dots', t: 'lun', d: 'giant', x: ['bill'] }],
  ['manta', '만타가오리', 4, 200, 1400, 300, 650, 'shiny', 'drift', { b: 'ray', c: ['#22303f', '#33475c', '#f6fafc', '#1b2733', '#dfe8ee'] }],
  ['turtle', '바다거북', 3, 50, 180, 70, 130, 'shiny', 'calm', { b: 'turtle', c: ['#4f7a3a', '#7fae55', '#f0e2ae', '#6b9a78', '#3a5a2a'] }],
  ['whaleshark', '고래상어', 5, 2000, 9000, 500, 1200, 'legend', 'calm', { b: 'shark', n: 24, h: 8, w: 9, c: ['#2f5872', '#4a7a98', '#f1f6f8', '#2a4d64', '#e4f2f8'], p: 'dots', t: 'shark', d: 'shark', x: ['gill', 'wide'] }],
  ['dolphin', '돌고래', 3, 80, 280, 170, 350, 'spoon', 'jump', { b: 'dolphin', n: 19, h: 6, w: 5, c: ['#5f83a3', '#8fb2cc', '#f7fbfd', '#56779a', '#41607c'], p: 'none', t: 'fluke', d: 'shark', x: ['beak'] }],
  ['barracuda', '바라쿠다', 2, 3, 40, 60, 170, 'minnow', 'dart', { b: 'long', n: 23, h: 4, w: 3, c: ['#4c5f6d', '#c4d3da', '#ffffff', '#4a5a66', '#2c3a44'], p: 'stripeV', t: 'lun', d: 'two', x: ['longjaw', 'teeth'] }],
  ['moray', '곰치', 2, 3, 28, 60, 200, 'worm', 'erratic', { b: 'eel', n: 24, h: 5, w: 3, c: ['#8a6d1c', '#d6b233', '#f4e28f', '#a8861f', '#3b2d0a'], p: 'leopard', t: 'point', d: 'ribbon', x: ['jaw', 'teeth'] }],
]);
reg('ice', [
  ['bingeo', '빙어', 0, .005, .05, 6, 15, 'worm', 'dart', { b: 'slim', n: 12, h: 3, w: 3, c: ['#a8cfe0', '#e2f5fc', '#ffffff', '#cbe8f3', '#8fc3da'], p: 'stripeH', t: 'fork', d: 'std' }],
  ['snowtrout', '눈꽃산천어', 0, .1, 1.2, 14, 38, 'spoon', 'jump', { b: 'torp', n: 14, h: 5, w: 3, c: ['#6d8fb5', '#cfe2f5', '#ffffff', '#9fc0e2', '#ffffff'], p: 'parr', t: 'fork', d: 'std' }],
  ['yeolmogeo', '열목어', 2, .8, 9, 30, 95, 'minnow', 'brute', { b: 'torp', n: 17, h: 6, w: 5, c: ['#6b3f4a', '#c07a78', '#ffe3d8', '#8f4a50', '#4a2630'], p: 'spots', t: 'fork', d: 'std', x: ['redeye'] }],
  ['icetrout', '얼음송어', 1, .4, 6, 25, 75, 'spoon', 'jump', { b: 'torp', n: 16, h: 5, w: 3, c: ['#5fb8dd', '#a8e6fb', '#f3fdff', '#7ad2f0', '#e9fbff'], p: 'spots', t: 'fan', d: 'sail' }],
  ['whitemegi', '흰메기', 2, 2, 28, 50, 150, 'worm', 'dive', { b: 'cat', n: 18, h: 6, w: 7, c: ['#dfe7ee', '#f6fafd', '#ffffff', '#ffd2d8', '#c5d3df'], p: 'none', t: 'fan', d: 'none', x: ['whisker', 'whisker2'] }],
  ['char', '북극곤들매기', 1, .5, 8, 25, 85, 'shiny', 'dive', { b: 'torp', n: 16, h: 6, w: 3, c: ['#3d5a52', '#7f9a7f', '#ff7a45', '#ff6238', '#ffd9b8'], p: 'dots', t: 'fork', d: 'std' }],
  ['silvercarp', '은빛잉어', 3, 3, 24, 45, 115, 'shiny', 'jump', { b: 'oval', n: 17, h: 8, w: 5, c: ['#b8c8d8', '#eaf2fa', '#ffffff', '#9fb6cc', '#cddcea'], p: 'bigscale', t: 'fan', d: 'std', x: ['whisker'] }],
  ['snowsturgeon', '설원철갑상어', 4, 30, 260, 140, 380, 'rare', 'brute', { b: 'long', n: 24, h: 6, w: 7, c: ['#a9c6dc', '#d8ebf7', '#ffffff', '#8fb3cf', '#5f8fb8'], p: 'none', t: 'shark', d: 'back', x: ['scute', 'snout', 'whisker'] }],
  ['icelegend', '전설의 얼음물고기', 5, 10, 90, 80, 210, 'legend', 'erratic', { b: 'oval', n: 17, h: 8, w: 5, c: ['#38b6ff', '#8fe3ff', '#eafcff', '#c9f6ff', '#ffffff'], p: 'crystal', t: 'fan', d: 'giant', x: ['crystal', 'glow'] }],
]);
reg('deep', [
  ['bangeo', '방어', 0, 2, 18, 50, 120, 'minnow', 'brute', { b: 'torp', n: 18, h: 6, w: 5, c: ['#2c5f7c', '#b9d0da', '#ffffff', '#e3c23c', '#f2d23f'], p: 'stripeH', t: 'lun', d: 'long' }],
  ['daegu', '대구', 0, 1.5, 20, 40, 120, 'worm', 'dive', { b: 'cat', n: 17, h: 6, w: 5, c: ['#6b5a40', '#a8926a', '#f4ecd8', '#7d6a4b', '#4b3e2b'], p: 'leopard', t: 'fan', d: 'two', x: ['chin'] }],
  ['agwi', '아귀', 1, 3, 35, 40, 140, 'worm', 'dive', { b: 'puffer', n: 13, h: 6, w: 11, c: ['#4d3a30', '#6d5344', '#d9c4b0', '#3d2d25', '#2e221c'], p: 'leopard', t: 'fan', d: 'none', x: ['lure', 'teeth'] }],
  ['swordfish', '황새치', 2, 60, 450, 180, 420, 'minnow', 'brute', { b: 'torp', n: 20, h: 7, w: 5, c: ['#2d2f47', '#6b6f8c', '#dfe1ec', '#26283d', '#8f94b8'], p: 'none', t: 'lun', d: 'shark', x: ['bill', 'bigbill'] }],
  ['mola', '개복치', 3, 200, 1600, 150, 330, 'shiny', 'drift', { b: 'mola', c: ['#6e7f8c', '#a5b5bf', '#eef2f3', '#5c6d7a', '#d5dfe4'] }],
  ['giantsquid', '대왕오징어', 4, 80, 600, 400, 1200, 'rare', 'erratic', { b: 'squid', c: ['#8a1f2f', '#c33c48', '#ffb0a0', '#a02a38', '#ffe0a0'], x: ['big'] }],
]);
reg('icesea', [
  ['myeongtae', '명태', 0, .5, 3, 30, 70, 'spoon', 'calm', { b: 'slim', n: 17, h: 4, w: 3, c: ['#6e6a5a', '#b7b29c', '#ffffff', '#847f6c', '#4c493d'], p: 'wavy', t: 'fork', d: 'two' }],
  ['arcticcod', '북극대구', 0, 2, 25, 50, 130, 'worm', 'dive', { b: 'cat', n: 17, h: 6, w: 5, c: ['#4f7690', '#9cc0d4', '#ffffff', '#5f8aa5', '#dff2fb'], p: 'spots', t: 'fork', d: 'two', x: ['chin'] }],
  ['kingcrab', '킹크랩', 2, 2, 11, 60, 170, 'rare', 'calm', { b: 'crab', c: ['#a82a2a', '#d2453a', '#ffe0c8', '#bf3530', '#ffb39a'], x: ['longleg', 'thorn'] }],
  ['narwhal', '일각돌고래', 4, 700, 1600, 350, 520, 'legend', 'dive', { b: 'dolphin', n: 20, h: 7, w: 7, c: ['#8f9fb0', '#c9d6e0', '#ffffff', '#7d8ea0', '#5c6c7d'], p: 'spots', t: 'fluke', d: 'none', x: ['horn'] }],
  ['greenland', '그린란드상어', 3, 300, 1000, 250, 640, 'minnow', 'calm', { b: 'shark', n: 23, h: 7, w: 7, c: ['#4a4f52', '#6c7376', '#9aa1a3', '#42474a', '#585e61'], p: 'dots', t: 'shark', d: 'back', x: ['gill', 'greeneye'] }],
]);
reg('volcano', [
  ['lavabream', '용암돔', 0, 1, 12, 30, 80, 'worm', 'brute', { b: 'oval', n: 14, h: 8, w: 5, c: ['#2d2124', '#4a2f2f', '#ff7a2a', '#ff5a1f', '#ffb52e'], p: 'crack', t: 'fork', d: 'spike', x: ['glow'] }],
  ['volcrab', '화산게', 1, 2, 16, 30, 90, 'worm', 'erratic', { b: 'crab', c: ['#33292d', '#4d3b40', '#ff8a33', '#ff6420', '#ffcf40'], x: ['thorn', 'glow'] }],
  ['magmaeel', '마그마장어', 2, 5, 60, 100, 300, 'shiny', 'erratic', { b: 'eel', n: 26, h: 4, w: 3, c: ['#3a1c1c', '#d13f1c', '#ffc23d', '#ff7a1f', '#ffe06b'], p: 'crack', t: 'point', d: 'ribbon', x: ['glow'] }],
  ['obsidian', '흑요석상어', 4, 200, 1300, 250, 550, 'rare', 'brute', { b: 'shark', n: 22, h: 7, w: 7, c: ['#17141f', '#2a2438', '#55486e', '#1d1928', '#a45cff'], p: 'crack', t: 'shark', d: 'shark', x: ['gill', 'teeth', 'glow'] }],
  ['phoenix', '불사조물고기', 5, 40, 320, 120, 320, 'legend', 'jump', { b: 'torp', n: 17, h: 7, w: 5, c: ['#e0281f', '#ff7a1f', '#ffe066', '#ffb21f', '#fff3a8'], p: 'flame', t: 'trail', d: 'giant', x: ['quillfin', 'glow'] }],
]);
reg('abyss', [
  ['lantern', '초롱아귀', 0, 2, 30, 30, 110, 'shiny', 'drift', { b: 'puffer', n: 12, h: 9, w: 7, c: ['#241a3a', '#3a2b5c', '#5b4688', '#2b1f45', '#4a3a75'], p: 'none', t: 'fan', d: 'none', x: ['lure', 'teeth', 'glow'] }],
  ['blob', '블롭피시', 1, 1, 9, 20, 45, 'worm', 'drift', { b: 'puffer', n: 11, h: 7, w: 9, c: ['#e79aa8', '#f5b9c0', '#ffd9d9', '#d9808f', '#c96a7c'], p: 'none', t: 'point', d: 'none', x: ['nose', 'frown'] }],
  ['coelacanth', '실러캔스', 3, 30, 110, 120, 210, 'rare', 'calm', { b: 'torp', n: 18, h: 7, w: 5, c: ['#233a6b', '#3d5f9e', '#8fb0dd', '#2b4a82', '#dfeaff'], p: 'leopard', t: 'fan', d: 'two', x: ['lobefin'] }],
  ['oarfish', '산갈치', 4, 60, 320, 400, 1100, 'shiny', 'erratic', { b: 'ribbon', n: 30, h: 4, w: 1, c: ['#c7d7ea', '#eef5ff', '#ffffff', '#ff4d5e', '#7fa0cc'], p: 'dots', t: 'point', d: 'ribbon', x: ['crest'] }],
  ['voidjelly', '심해해파리', 2, 5, 90, 60, 320, 'shiny', 'drift', { b: 'jelly', c: ['#7a4dff', '#4fe0ff', '#c8f6ff', '#ff6ee7', '#e9d8ff'], x: ['glow'] }],
  ['megalodon', '메갈로돈', 5, 4000, 11000, 1000, 1800, 'legend', 'brute', { b: 'shark', n: 24, h: 9, w: 9, c: ['#3c3550', '#5f5580', '#d8d2ea', '#352e48', '#8d7fc0'], p: 'stripeV', t: 'shark', d: 'shark', x: ['gill', 'teeth'] }],
]);

const BOSSES = [
  { id: 'b_shark', name: '심해의 거대 상어', region: 'deep', w: [500, 2000], l: [600, 1200], price: [50000, 150000], hp: 100, pull: 1.35, qte: ['mash'], every: 5.2,
    lure: 'rare', trait: '엄청난 힘으로 낚싯줄을 당겨요', tip: '돌진하면 연타로 버티기', color: '#5f7cff', reward: 60000,
    m: { b: 'shark', n: 28, h: 9, w: 9, c: ['#0d1016', '#1b202b', '#3a4356', '#0a0c11', '#ff3344'], p: 'none', t: 'shark', d: 'shark', x: ['gill', 'teeth', 'redeye', 'scar', 'glow'] } },
  { id: 'b_carp', name: '황금 고대 잉어', region: 'grass', w: [200, 800], l: [300, 600], price: [30000, 100000], hp: 80, pull: 1.0, qte: ['dir'], every: 3.6,
    lure: 'legend', trait: '빠르게 헤엄치고 방향을 자주 바꿔요', tip: '화살표 방향으로 낚싯대 꺾기', color: '#ffc21f', reward: 40000,
    m: { b: 'torp', n: 24, h: 10, w: 7, c: ['#e08a00', '#ffc21f', '#fff0a0', '#ff7a1f', '#fff7c8'], p: 'bigscale', t: 'trail', d: 'giant', x: ['whisker', 'whisker2', 'crown', 'glow'] } },
  { id: 'b_kraken', name: '얼음 바다의 크라켄', region: 'icesea', w: [1000, 5000], l: [800, 2000], price: [100000, 300000], hp: 120, pull: 1.15, qte: ['seq'], every: 5.4,
    lure: 'shiny', trait: '여러 개의 다리로 저항해요', tip: '다리 순서대로 방향 입력', color: '#4fd4ff', reward: 90000,
    m: { b: 'octo', c: ['#1a4fa8', '#2f7fe0', '#a8e4ff', '#2463c2', '#d8f6ff'], x: ['kraken', 'glow'] } },
  { id: 'b_dragon', name: '화염 드래곤피시', region: 'volcano', w: [800, 3000], l: [700, 1500], price: [150000, 400000], hp: 125, pull: 1.4, qte: ['ring'], every: 4.0,
    lure: 'legend', trait: '매우 빠르고 강력하게 저항해요', tip: '불꽃 고리가 겹칠 때 입력', color: '#ff5a1f', reward: 120000,
    m: { b: 'dragon', n: 28, h: 6, w: 5, c: ['#b81414', '#ff4a1f', '#ffc23d', '#ff8a1f', '#ffe98a'], x: ['glow'] } },
  { id: 'b_whale', name: '심연의 고대 고래', region: 'abyss', w: [3000, 10000], l: [2000, 3500], price: [500000, 1000000], hp: 190, pull: 1.5, qte: ['mash', 'dir', 'seq', 'ring'], every: 4.2,
    lure: 'legend', trait: '게임에서 가장 잡기 어려운 보스', tip: '모든 공격을 번갈아 사용', color: '#b05cff', reward: 300000,
    m: { b: 'whale', n: 28, h: 11, w: 13, c: ['#1a1030', '#38206b', '#6a4bb0', '#22143f', '#c98cff'], x: ['glow', 'rune'] } },
];
for (const b of BOSSES) { b.boss = true; b.rar = 5; b.beh = 'brute'; }
const FISH_BY_ID = Object.fromEntries([...FISH, ...BOSSES].map(f => [f.id, f]));
const REGION_BY_ID = Object.fromEntries(REGIONS.map(r => [r.id, r]));
const byId = (list, id) => list.find(x => x.id === id);

// 등장 가중치 → 확률
function fishWeights(regionId, lure, night) {
  const L = byId(LURES, lure);
  return FISH.filter(f => f.region === regionId).map(f => {
    let w = RARITY[f.rar].w;
    if (f.rar >= 2) w *= L.rare * (night ? 1.25 : 1);
    if (f.lure === lure) w *= LURE_PREF;
    return [f, w];
  });
}
function rollFish(regionId, lure, night, rnd = Math.random) {
  const boss = BOSSES.find(b => b.region === regionId);
  if (boss && rnd() < BOSS_CHANCE) return boss;
  const ws = fishWeights(regionId, lure, night);
  let r = rnd() * ws.reduce((a, b) => a + b[1], 0);
  for (const [f, w] of ws) if ((r -= w) <= 0) return f;
  return ws[ws.length - 1][0];
}
// 도감에 보여줄 기본 확률(기본 루어·낮 기준, %)
function baseChance(f) {
  if (f.boss) return BOSS_CHANCE * 100;
  const ws = FISH.filter(g => g.region === f.region), sum = ws.reduce((a, g) => a + RARITY[g.rar].w, 0);
  const share = BOSSES.some(b => b.region === f.region) ? 1 - BOSS_CHANCE : 1;
  return RARITY[f.rar].w / sum * 100 * share;
}
function rollSize(f, rnd = Math.random) {
  const s = f.boss ? rnd() : Math.pow(rnd(), 1.7);
  const wk = f.boss ? f.w[0] + (f.w[1] - f.w[0]) * s : f.w[0] * Math.pow(f.w[1] / f.w[0], s);
  const lp = Math.min(1, Math.max(0, s + (rnd() - 0.5) * 0.1));
  const digits = wk < 1 ? 1000 : wk < 100 ? 100 : 10;
  return { size: s, w: Math.max(f.w[0], Math.round(wk * digits) / digits), l: Math.round((f.l[0] + (f.l[1] - f.l[0]) * lp) * 10) / 10,
    price: Math.round(f.price[0] + (f.price[1] - f.price[0]) * s) };
}
const xpFor = lv => Math.round(60 * Math.pow(lv, 1.55));
