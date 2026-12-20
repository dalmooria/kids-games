import { CHARACTERS } from '../data/characters';
import { getLevelForXp } from '../data/progression';

export type ControlMode = 'buttons' | 'drag';

export interface GameSettings {
  controlMode: ControlMode;
  easyMode: boolean;
  soundEnabled: boolean;
  bgmEnabled: boolean;
  playTimerMinutes: number | null; // null = off, 10, 15, 20
}

export interface StageRecord {
  cleared: boolean;
  bestStars: number;
}

export interface SaveData {
  version: number;
  totalXp: number;
  totalStars: number;
  selectedCharacterId: string;
  unlockedCharacterIds: string[];
  pendingUnboxIds: string[];
  stageRecords: Record<string, StageRecord>;
  settings: GameSettings;
}

const SAVE_KEY = 'bunny_vroom_adventure_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    totalXp: 0,
    totalStars: 0,
    selectedCharacterId: 'mochi',
    unlockedCharacterIds: ['mochi'],
    pendingUnboxIds: [],
    stageRecords: {},
    settings: {
      controlMode: 'buttons',
      easyMode: false,
      soundEnabled: true,
      bgmEnabled: true,
      playTimerMinutes: null,
    },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      unlockedCharacterIds:
        parsed.unlockedCharacterIds && parsed.unlockedCharacterIds.length > 0
          ? parsed.unlockedCharacterIds
          : ['mochi'],
      pendingUnboxIds: parsed.pendingUnboxIds ?? [],
      stageRecords: parsed.stageRecords ?? {},
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyRunReward(
  prev: SaveData,
  opts: {
    stageId: string;
    cleared: boolean;
    starsCollected: number;
    xpEarned: number;
  }
): {
  next: SaveData;
  oldLevel: number;
  newLevel: number;
  newlyPendingUnboxIds: string[];
} {
  const oldLevel = getLevelForXp(prev.totalXp);
  const newTotalXp = prev.totalXp + opts.xpEarned;
  const newLevel = getLevelForXp(newTotalXp);

  const newlyPendingUnboxIds: string[] = [];
  for (const ch of CHARACTERS) {
    if (
      ch.unlockLevel <= newLevel &&
      !prev.unlockedCharacterIds.includes(ch.id) &&
      !prev.pendingUnboxIds.includes(ch.id)
    ) {
      newlyPendingUnboxIds.push(ch.id);
    }
  }

  const prevRecord = prev.stageRecords[opts.stageId] ?? { cleared: false, bestStars: 0 };
  const nextStageRecords: Record<string, StageRecord> = {
    ...prev.stageRecords,
    [opts.stageId]: {
      cleared: prevRecord.cleared || opts.cleared,
      bestStars: Math.max(prevRecord.bestStars, opts.starsCollected),
    },
  };

  const next: SaveData = {
    ...prev,
    totalXp: newTotalXp,
    totalStars: prev.totalStars + opts.starsCollected,
    pendingUnboxIds: [...prev.pendingUnboxIds, ...newlyPendingUnboxIds],
    stageRecords: nextStageRecords,
  };
  persistSave(next);
  return { next, oldLevel, newLevel, newlyPendingUnboxIds };
}

export function completeUnbox(prev: SaveData, characterId: string, equip = true): SaveData {
  const unlocked = prev.unlockedCharacterIds.includes(characterId)
    ? prev.unlockedCharacterIds
    : [...prev.unlockedCharacterIds, characterId];
  const pending = prev.pendingUnboxIds.filter((id) => id !== characterId);
  const next: SaveData = {
    ...prev,
    unlockedCharacterIds: unlocked,
    pendingUnboxIds: pending,
    selectedCharacterId: equip ? characterId : prev.selectedCharacterId,
  };
  persistSave(next);
  return next;
}
