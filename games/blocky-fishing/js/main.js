'use strict';
{
  const boot = hot => {
    try {
      const saved = Save.load(), h = hot?.S ? sanitize(hot.S) : null; S = h && (!saved || h.savedAt >= saved.savedAt) ? h : saved || S;
      G.init(); World.load(S.region); World.tod = .4; G.p.copy(World.spawn); G.refreshGear(); G.spawnBoat(); G.spawnAmbient(); UI.init(); $('loading').remove(); requestAnimationFrame(t => G.frame(t)); Online.init();
    } catch (e) { console.error(e); $('loading').textContent = '이 기기에서는 3D 화면(WebGL)을 열 수 없어요. 브라우저의 하드웨어 가속을 켜고 다시 열어 주세요.'; }
  };
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify({ ...S, savedAt: S.savedAt || 0 })) }));
  if (typeof THREE === 'undefined') $('loading').textContent = '3D 엔진을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; else if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
// 한 번 열어 본 기기에서는 인터넷이 끊겨도 게임이 열리게 한다
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
