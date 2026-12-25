// learn.js 를 브라우저 없이 돌리는 테스트 도우미. learn.js 가 쓰는 만큼만 흉내 낸다.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

class El {
  constructor() { this.kids = []; this.dataset = {}; this.className = ''; this.classList = { add: (c) => { this.className += ' ' + c; } }; }
  append(...xs) { this.kids.push(...xs.map((x) => (x instanceof El || x.text !== undefined ? x : { text: String(x) }))); }
  get firstChild() { return this.kids[0] || null; }
  get textContent() { return this.kids.map((k) => (k instanceof El ? k.textContent : k.text)).join(''); }
  set textContent(t) { this.kids = t === '' ? [] : [{ text: String(t) }]; }
  setAttribute(k, v) { this[k] = v; }
  all() { return this.kids.flatMap((k) => (k instanceof El ? [k, ...k.all()] : [])); }
  querySelector() { return this.all().find((e) => e.dataset.ok === '1'); } // learn.js 는 정답 버튼만 찾는다
}

export function openLearn(config, profile = {}) {
  const app = new El(), sent = [], origin = 'http://test', parent = { postMessage: (m) => sent.push(m) };
  let timers = [], receive;
  const ctx = {
    window: { parent, addEventListener: (n, f) => { if (n === 'message') receive = f; } }, location: { origin },
    document: { createElement: () => new El(), createTextNode: (t) => ({ text: t }), getElementById: () => app },
    localStorage: { getItem: () => '1', setItem() {} },
    setTimeout: (f) => timers.push(f), clearTimeout() {},
  };
  vm.runInNewContext(readFileSync(new URL('../shared/learn.js', import.meta.url), 'utf8'), ctx);
  ctx.window.Learn.start(config);
  const tell = (data) => receive({ origin, source: parent, data: { start: 2, progress: {}, coins: true, full: false, ...profile, ...data } });
  tell({ type: 'learn-profile' });
  return {
    app, tell, sent,
    text: () => app.textContent,
    press: (t) => app.all().find((e) => e.onclick && e.textContent.includes(t)).onclick(),
    answer: (ok) => app.all().find((e) => e.onclick && e.dataset.ok === (ok ? '1' : '')).onclick(),
    tick: () => { const now = timers; timers = []; now.forEach((f) => f()); },
  };
}
