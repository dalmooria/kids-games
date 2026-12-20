import { useCallback, useEffect, useState } from 'react';

const TIMER_KEY = 'bunny_vroom_play_timer_v1';
const TICK_MS = 1000;
export const EXTEND_MINUTES = 5;

interface PlayTime {
  day: string;
  usedMs: number;
}

function today(): string {
  return new Date().toDateString();
}

// 오늘 사용한 시간을 읽는다. 날짜가 바뀌면 0부터 다시 센다.
function loadUsedMs(): number {
  try {
    const saved = JSON.parse(localStorage.getItem(TIMER_KEY) ?? 'null') as PlayTime | null;
    if (saved && saved.day === today() && Number.isFinite(saved.usedMs)) return saved.usedMs;
  } catch {
    // 저장값이 깨졌으면 새로 시작
  }
  return 0;
}

function saveUsedMs(usedMs: number): void {
  try {
    localStorage.setItem(TIMER_KEY, JSON.stringify({ day: today(), usedMs }));
  } catch {
    // Ignore storage quota errors
  }
}

/** 화면이 보이는 동안의 놀이 시간을 저장하므로, 새로고침해도 제한이 풀리지 않는다. */
export function usePlayTimer(limitMinutes: number | null) {
  const limitMs = limitMinutes ? limitMinutes * 60 * 1000 : null;
  const [timeUp, setTimeUp] = useState(() => limitMs !== null && loadUsedMs() >= limitMs);

  useEffect(() => {
    if (limitMs === null) {
      setTimeUp(false);
      return;
    }
    if (loadUsedMs() >= limitMs) {
      setTimeUp(true);
      return;
    }
    if (timeUp) {
      setTimeUp(false);
      return;
    }
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const used = loadUsedMs() + TICK_MS;
      saveUsedMs(used);
      if (used >= limitMs) setTimeUp(true);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [limitMs, timeUp]);

  /** 보호자 확인 후: 정해진 시간만큼만 더 놀고 다시 알린다. */
  const extend = useCallback(() => {
    if (limitMs === null) return;
    saveUsedMs(Math.max(0, limitMs - EXTEND_MINUTES * 60 * 1000));
    setTimeUp(false);
  }, [limitMs]);

  /** 보호자가 타이머를 새로 설정하면 처음부터 센다. */
  const restart = useCallback(() => {
    saveUsedMs(0);
    setTimeUp(false);
  }, []);

  return { timeUp, extend, restart };
}
