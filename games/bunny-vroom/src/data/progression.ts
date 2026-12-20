// Kid-friendly XP thresholds for levels 1 through 6+
// Designed so a 7-year-old unlocks their first new cute character right after 1 short stage!
export const LEVEL_THRESHOLDS: number[] = [
  0,   // Lv.1 (Mochi - start!)
  42,  // Lv.2 (Pingu - unlocked after ~1 stage!)
  105, // Lv.3 (Berry - Strawberry Bunny!)
  190, // Lv.4 (Somi - Cloud Kitten!)
  295, // Lv.5 (Byuri - Space Moon Bunny!)
  420, // Lv.6 (Luna - Crowned Rainbow Fairy Bunny!)
];

export const MAX_CHARACTER_LEVEL = LEVEL_THRESHOLDS.length;

export function getLevelForXp(totalXp: number): number {
  let lvl = 1;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalXp >= LEVEL_THRESHOLDS[i]) {
      lvl = i + 1;
    }
  }
  return lvl;
}

export function getLevelProgress(totalXp: number): {
  level: number;
  currentLevelXp: number;
  neededForNext: number;
  ratio: number;
  isMax: boolean;
} {
  const level = getLevelForXp(totalXp);
  const idx = level - 1;
  if (idx >= LEVEL_THRESHOLDS.length - 1) {
    return {
      level,
      currentLevelXp: totalXp - LEVEL_THRESHOLDS[idx],
      neededForNext: 100,
      ratio: 1,
      isMax: true,
    };
  }
  const base = LEVEL_THRESHOLDS[idx];
  const next = LEVEL_THRESHOLDS[idx + 1];
  const currentLevelXp = totalXp - base;
  const neededForNext = next - base;
  return {
    level,
    currentLevelXp,
    neededForNext,
    ratio: Math.min(1, Math.max(0, currentLevelXp / neededForNext)),
    isMax: false,
  };
}
