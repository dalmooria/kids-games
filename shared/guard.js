// 게임 주소를 직접 열면 게임방으로 보낸다(코인 시간은 게임방에서만 잰다).
// 개발 서버(npm run dev)처럼 /games/ 아래가 아닐 때는 그대로 둔다.
(function () {
  var m = location.pathname.match(/\/games\/([\w-]+)\//);
  if (window.top === window && m) location.replace('../../#/play/' + m[1]);
})();
