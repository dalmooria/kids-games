/** 게임방(부모 화면) 안에서 열렸고 놀이 코인이 켜져 있는지. 저장 형식은 shared/coins.js 참고 */
export function hubCoinsOn(): boolean {
  if (window.top === window) return false;
  try {
    const hub = JSON.parse(localStorage.getItem('gameroom_v1') ?? '{}') as { settings?: { on?: boolean } };
    return hub.settings?.on !== false;
  } catch {
    return true;
  }
}
