import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';
const src = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const real = { self: {} }; vm.runInNewContext(src('games/dino-keeper/dinos.js'), real);
const DATA = real.self.DinoData, T = DATA.TUNE;
// 규칙은 그림이 얼마나 끝났는지와 상관없이 10종 × (기본 + 색 2가지)로 시험한다
const KINDS = ['trex', 'trike', 'brachio', 'stego', 'ankylo', 'para', 'raptor', 'spino', 'pachy', 'dilo'];
const MEAT = ['trex', 'raptor', 'spino', 'dilo'];
const ctx = { self: { DinoData: { ...DATA, DINOS: KINDS.map((id) => ({ id, name: id, diet: MEAT.includes(id) ? 'meat' : 'plant', starter: false, colors: 2, fact: '' })) } } };
vm.runInNewContext(src('games/dino-keeper/rules.js'), ctx);
const K = ctx.self.Keeper;
const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m); // vm 배열은 deepEqual 이 실패한다
const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const D1 = '2026-12-25', D2 = '2026-12-26', FREE = Infinity;
const open = (kind = 'trex', seed = 7) => { const s = K.emptyStore(); K.startFirst(s, kind, '콩이', D1); const g = K.newGame(s); K.wake(g, FREE); g.random = rng(seed); return g; };
const run = (g, ms, day = D1, left = FREE) => { const ev = []; for (let t = 0; t < ms; t += 100) ev.push(...K.tick(g, 100, left, day, g.random)); return ev; };
const want = (g, day = D1) => { const ev = []; for (let i = 0; i < 200 && !g.store.want && !g.glow; i++) ev.push(...run(g, 100, day)); assert.ok(g.store.want || g.glow, '20초 안에 바라는 것이 생긴다'); return ev; };
const care = (g, n, day = D1) => { const ev = []; for (let i = 0; i < n; i++) { ev.push(...want(g, day)); if (g.glow) return ev; ev.push(...K.satisfy(g)); } return ev; };
const reload = (g, day = D1) => { const n = K.newGame(K.readStore(JSON.stringify(g.store), day)); n.random = g.random; return n; };
const raise = (g, day) => { for (let i = 0; i < 100 && !g.glow; i++) care(g, 1, day); assert.ok(g.glow, '알이 준비된다'); K.bear(g.store, day); g.glow = false; K.home(g.store).name = 'x'; };

test('바라는 것은 밥 2, 놀기 2, 청소 1, 주사 1 이 섞이고 이어서 같지 않다', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const g = open('trex', seed), s = g.store, got = []; K.home(s).laid = true;
    for (let i = 0; i < 24; i++) { want(g); got.push(s.want.type); K.satisfy(g); }
    for (let i = 0; i < 24; i += 6) same(got.slice(i, i + 6).sort(), ['clean', 'feed', 'feed', 'play', 'play', 'sick']);
    got.forEach((t, i) => assert.notEqual(t, got[i - 1]));
  }
});
test('육식은 고기와 물고기, 초식은 나뭇잎과 열매만 바란다', () => {
  for (const [kind, foods] of [['trex', ['fish', 'meat']], ['trike', ['berry', 'leaf']]]) {
    const g = open(kind), seen = new Set(); K.home(g.store).laid = true;
    for (let i = 0; i < 200; i++) { want(g); if (g.store.want.type === 'feed') seen.add(g.store.want.item); K.satisfy(g); }
    same([...seen].sort(), foods);
  }
});
test('깨어나고 2초 뒤, 들어준 뒤에는 10초 뒤에 바란다. 들어주기 전에는 그대로 기다린다', () => {
  const g = open(); same(run(g, T.wakeRestMs - 100), []); same(run(g, 100), ['want']);
  const w = JSON.stringify(g.store.want); same(run(g, 600000), []); same(g.store.want, JSON.parse(w)); assert.equal(K.home(g.store).hearts, 0);
  K.satisfy(g); same(run(g, T.restMs - 100), []); same(run(g, 100), ['want']);
});
test('오래 멈췄다 돌아온 프레임은 0.1초만 흐른다', () => {
  const g = open(); same(K.tick(g, 3600000, FREE, D1, g.random), []); assert.equal(g.rest, T.wakeRestMs - 100);
});
test('바라는 것이 없을 때 들어주면 하트가 차지 않는다', () => {
  const g = open(); same(K.satisfy(g), []); assert.equal(K.home(g.store).hearts, 0);
});
test('자는 동안에는 들어줄 수 없고 바라던 것이 그대로 남는다', () => {
  const g = open(); want(g); const n = reload(g); same(K.satisfy(n), []); same(n.store, g.store); K.wake(n, FREE); same(K.satisfy(n), ['heart']);
});

test('첫 공룡은 하트 8개에 알을 낳고, 다시 낳지 않는다', () => {
  const g = open(); care(g, 7); assert.equal(g.store.egg, null); care(g, 1); same(run(g, 100), ['egg']);
  const e = g.store.egg; assert.ok(e.first); assert.equal(e.parent, 1); assert.equal(e.laidDay, D1); assert.notEqual(e.kind, 'trex'); assert.ok(K.home(g.store).laid);
  g.store.egg = null; assert.ok(!care(g, 40).includes('egg')); assert.equal(K.meter(g.store).mode, 'done');
});
test('알이 있으면 세 번 품을 때까지 한 번 걸러 한 번 알 품기를 바란다', () => {
  const g = open(); care(g, 8); run(g, 100); const got = [];
  for (let i = 0; i < 9 && g.store.egg.warm < 3; i++) { want(g); got.push(g.store.want.type); K.satisfy(g); }
  same(got.map((t) => t === 'warm'), [true, false, true, false, true]);
});
test('첫 알은 그날, 다음 알은 다음 날 준비된다', () => {
  const g = open(); care(g, 8); run(g, 100); care(g, 5); assert.ok(K.eggReady(g.store.egg, D1));
  g.store.egg.first = false; assert.ok(!K.eggReady(g.store.egg, D1)); assert.ok(K.eggReady(g.store.egg, D2));
  g.store.egg.warm = 2; assert.ok(!K.eggReady(g.store.egg, D2));
});
test('날짜를 과거로 돌리면 낳은 날을 오늘로 고쳐 하룻밤 뒤에 준비된다', () => {
  const g = open(); care(g, 8, '2027-06-01'); run(g, 100, '2027-06-01'); Object.assign(g.store.egg, { first: false, warm: 3 });
  assert.ok(run(g, 100, D1).includes('save')); assert.equal(g.store.egg.laidDay, D1); assert.ok(!g.glow); assert.ok(K.eggReady(g.store.egg, D2));
});
test('새끼는 36개에 어른이 되고 12개마다 커진다. 어른은 12개에 알을 낳는다', () => {
  const g = open(); care(g, 8); run(g, 100); raise(g, D1); const d = K.home(g.store); d.hearts = 0;
  const ev = care(g, 35); assert.equal(ev.filter((e) => e === 'step').length, 2); assert.equal(K.step(d), 2); assert.ok(!d.grown);
  assert.ok(care(g, 1).includes('grown')); assert.equal(K.step(d), 3); same(K.meter(g.store), { mode: 'lay', have: 0, goal: 12 });
  care(g, 11); run(g, 100); assert.equal(g.store.egg, null); care(g, 1); assert.ok(run(g, 100).includes('egg')); assert.equal(g.store.egg.first, false);
});
test('알에 모인 하트는 12개까지이고 새끼가 그만큼 자란 채 태어난다', () => {
  const g = open(); care(g, 8); run(g, 100); g.store.egg.first = false;
  const ev = care(g, 20); assert.equal(ev.filter((e) => e === 'full').length, 1); assert.equal(g.store.egg.hearts, 12); assert.equal(ev.at(-1), 'happy');
  const d = K.bear(g.store, D2); assert.equal(d.hearts, 12); assert.equal(K.step(d), 1);
});
test('알 9개에 10종, 이어서 20개에 모든 색이 모이고 그 뒤에도 알을 낳는다', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = K.emptyStore(), r = rng(seed), ids = () => s.dinos.map((d) => d.kind + d.color); K.startFirst(s, KINDS[seed % 10], '콩이', D1);
    const lay = () => { s.egg = { ...K.pickEgg(s, r), laidDay: D1, parent: s.home, first: false, warm: 3, hearts: 0 }; K.bear(s, D2); };
    for (let i = 0; i < 9; i++) lay(); assert.equal(new Set(s.dinos.map((d) => d.kind)).size, 10); assert.ok(s.dinos.every((d) => d.color === 0));
    for (let i = 0; i < 20; i++) lay(); assert.equal(new Set(ids()).size, 30); lay(); assert.equal(s.dinos.length, 31);
  }
});
test('무엇을 데려와도 둥지에 알이 있거나 아직 낳지 않은 공룡이 있다', () => {
  const g = open('trex', 3), r = rng(5); let day = 25;
  for (let i = 0; i < 1500; i++) {
    const s = g.store; if (g.glow) { K.bear(s, `2027-01-${day}`); g.glow = false; }
    if (r() < 0.05) K.bring(s, s.dinos[Math.floor(r() * s.dinos.length)].id);
    if (r() < 0.03) day = day === 28 ? 10 : day + 1;
    if (!s.want) run(g, 10100, `2027-01-${day}`); K.satisfy(g);
    assert.ok(s.egg || s.dinos.some((d) => !d.laid)); assert.ok(s.dinos.filter((d) => d.parent === s.home).length <= 1);
  }
  assert.ok(g.store.dinos.length > 5);
});
test('데려오면 하트는 공룡마다 이어지고 알은 둥지에 남는다', () => {
  const g = open(); care(g, 8); run(g, 100); raise(g, D1); const s = g.store, baby = K.home(s); care(g, 5); baby.hearts = 20; const had = baby.hearts; want(g);
  assert.ok(K.bring(s, 1)); assert.equal(s.want, null); assert.equal(K.meter(s).mode, 'done'); assert.ok(!K.bring(s, 1)); assert.ok(!K.bring(s, 99));
  K.bring(s, baby.id); assert.equal(K.home(s).hearts, had);
  s.egg = { kind: 'stego', color: 0, laidDay: D1, parent: 1, first: false, warm: 3, hearts: 4 }; care(g, 1); assert.equal(baby.hearts, had + 1); assert.equal(s.egg.hearts, 4);
});
test('아직 낳지 않은 어른은 하트를 다 채우고 둥지가 빌 때까지 기다린다', () => {
  const g = open(), s = g.store; s.dinos.push({ ...K.home(s), id: 2, kind: 'stego', laid: true }); const d = K.home(s);
  s.egg = { kind: 'para', color: 0, laidDay: D1, parent: 2, first: false, warm: 3, hearts: 0 };
  care(g, 14); assert.equal(d.hearts, 12); assert.equal(s.egg.hearts, 2); assert.ok(!d.laid); same(K.meter(s), { mode: 'egg', have: 2, goal: 12 });
  s.egg = null; assert.ok(run(g, 100).includes('egg')); assert.ok(d.laid);
});

test('60초가 남으면 해가 지고 새로 바라지 않는다. 이불을 덮으면 잠들고 깨지 않는다', () => {
  const g = open(); assert.ok(!K.tuck(g)); same(run(g, 100, D1, 60), ['dusk']); same(run(g, 60000, D1, 50), []);
  assert.ok(K.tuck(g)); assert.ok(g.asleep); assert.ok(!K.wake(g, 40)); same(run(g, 100, D1, 600), ['dawn']); assert.ok(g.asleep); assert.ok(K.wake(g, 600));
});
test('코인 기능이 꺼져 있으면 해가 지지 않는다', () => { const g = open(); K.wake(g, FREE); assert.ok(!run(g, 60000).includes('dusk')); });
test('열면 늘 자고 있고, 바라던 것과 하트가 이어진다', () => {
  const g = open(); care(g, 3); run(g, 10000); const n = reload(g, D2); assert.ok(n.asleep); same(n.store, g.store); same(run(n, 60000, D2), []);
  n.store.want = null; same(run(n, 60000, D2), []); assert.equal(n.store.want, null);
});
test('준비된 알은 4분 30초 넘게 남아야 빛나고, 빛난 뒤에는 2분까지 기다린다', () => {
  const g = open(); care(g, 8); run(g, 100); g.store.egg.warm = 3;
  run(g, 100, D1, 270); assert.ok(!g.glow); g.store.want = { type: 'sick' };
  assert.ok(run(g, 100, D1, 271).includes('glow')); assert.equal(g.store.want, null); same(run(g, 60000, D1, 130), []);
  assert.ok(K.canStart(g, 121)); assert.ok(!K.canStart(g, 120)); same(run(g, 100, D1, 120), ['dim']); assert.ok(!g.glow); assert.ok(run(g, 20000, D1, 110).includes('want'));
});

test('하루 놀이 시간을 짧게 정해도 알이 깨어날 수 있다', () => {
  const c = { self: {} }; vm.runInNewContext(src('shared/coins.js'), c); const C = c.self.Coins;
  const from = (o) => { const s = C.defaults(); Object.assign(s.settings, o); return K.glowFrom(C, JSON.stringify(s)); };
  same([{}, { on: false }, { dailyCoins: 3 }].map(from), [270, 270, 270]);
  same([{ dailyCoins: 5, minPerCoin: 1 }, { dailyCoins: 4, minPerCoin: 1 }, { dailyCoins: 0 }].map(from), [150, 120, 120]);
  assert.equal(K.glowFrom(C, null), 270); assert.equal(K.glowFrom(null, ''), 270);
  const g = open(); care(g, 8); run(g, 100); g.store.egg.warm = 3; run(g, 100, D1, 230); assert.ok(!g.glow);
  g.glowFrom = 120; run(g, 100, D1, 230); assert.ok(g.glow); assert.ok(K.canStart(g, 200)); run(g, 100, D1, 120); assert.ok(!g.glow);
});
test('장면이 나오는 동안에는 해가 지지 않는다', () => { const g = open(); g.busy = true; same(run(g, 1000, D1, 20), []); g.busy = false; same(run(g, 100, D1, 20), ['dusk']); });

test('여섯 번 두드리면 두 번마다 금이 가고 5초 뒤 태어난다', () => {
  const h = K.newHatch(), ev = []; for (let i = 0; i < 6; i++) ev.push(...K.tapHatch(h)); same(ev, ['tap', 'crack', 'tap', 'crack', 'tap', 'open']);
  same(K.tapHatch(h), []); const at = []; for (let t = 100; t <= 9000; t += 100) if (K.tickHatch(h, 100, FREE).includes('born')) at.push(t); same(at, [T.openMs]);
});
test('손을 놓고 있어도 30초가 남으면 저절로 태어나고 20초 넘게 남는다', () => {
  const h = K.newHatch(); let left = 31, born = 0; K.tapHatch(h);
  for (let i = 0; i < 9; i++) same(K.tickHatch(h, 100, left), []);
  while (!born && left > 0) { left -= 0.1; if (K.tickHatch(h, 100, left).includes('born')) born = left; } assert.ok(born > 20, String(born));
});
test('보여 주기 전에 닫으면 같은 알, 보여 준 뒤에 닫으면 이름 없는 새끼', () => {
  const g = open(); care(g, 8); run(g, 100); g.store.egg.warm = 3; const e = g.store.egg, h = K.newHatch(); for (let i = 0; i < 6; i++) K.tapHatch(h);
  same(reload(g).store.egg, e); const d = K.bear(g.store, D1), n = reload(g); assert.equal(n.store.egg, null); assert.equal(K.unnamed(n.store).id, d.id);
  assert.equal(d.kind, e.kind); assert.equal(d.parent, 1); assert.equal(n.store.home, d.id);
});
test('이름 보기는 6개이고 쓰는 이름과 방금 본 이름은 나오지 않는다', () => {
  const g = open(), a = K.offerNames(g.store, g.random), b = K.offerNames(g.store, g.random, a);
  assert.equal(new Set([...a, ...b]).size, 12); assert.ok(![...a, ...b].includes('콩이'));
  g.store.dinos = DATA.NAMES.map((name, i) => ({ ...K.home(g.store), id: i + 1, name })); assert.equal(new Set(K.offerNames(g.store, g.random)).size, 6);
});

test('남은 시간은 게임방과 같은 방법으로 센다', () => {
  const c = { self: {} }; vm.runInNewContext(src('shared/coins.js'), c); const C = c.self.Coins, s = C.defaults();
  const left = (day = D1) => K.timeLeft(C, JSON.stringify(s), day);
  assert.equal(left(), 1800); C.spend(s, 'k1', 'play', 1750, D1); assert.equal(left(), 50); assert.equal(left(D2), 1800);
  C.adjust(s, 'k1', 50, D1); C.spend(s, 'k1', 'earn', 3600, D1); assert.equal(left(), 50); s.settings.on = false; assert.equal(left(), Infinity);
  assert.equal(K.timeLeft(null, '', D1), Infinity);
});

const saved = () => { const g = open(); care(g, 8); run(g, 100); raise(g, D1); care(g, 2); run(g, 10000); const s = g.store;
  s.egg = { kind: 'stego', color: 0, laidDay: D1, parent: 1, first: false, warm: 1, hearts: 2 }; return s; };
test('저장한 값을 그대로 읽는다. 처음이거나 못 읽는 값이면 처음부터', () => {
  const s = saved(); same(K.readStore(JSON.stringify(s), D2), s);
  for (const t of [null, '', '{bad', 'null', '[]', '{"v":2}', '{"v":1}', '{"v":1,"dinos":[{}]}']) same(K.readStore(t, D1), K.emptyStore(), String(t));
});
test('한 항목이 깨지면 그 항목만 바뀐다', () => {
  const s = saved(), base = JSON.stringify(s), bad = (fn) => { const x = JSON.parse(base); fn(x); return K.readStore(JSON.stringify(x), D2); }, but = (fn) => { const x = JSON.parse(base); fn(x); return x; };
  same(bad((x) => { x.dinos[1].name = 7; }), but((x) => { x.dinos[1].name = ''; }));
  same(bad((x) => { x.dinos[1].hearts = -1; }), but((x) => { x.dinos[1].hearts = 0; }));
  same(bad((x) => { x.home = 42; }), s); same(bad((x) => { x.want = { type: 'dance' }; }), but((x) => { x.want = null; }));
  same(bad((x) => { x.want = { type: 'feed', item: 'cake' }; }), but((x) => { x.want = null; }));
  same(bad((x) => { x.bag = ['feed', 'feed']; }), but((x) => { x.bag = []; }));
  same(bad((x) => { x.egg.warm = 99; }), but((x) => { x.egg.warm = 0; })); same(bad((x) => { x.egg.laidDay = 'x'; }), but((x) => { x.egg.laidDay = D2; }));
  for (const fn of [(x) => { x.egg = null; }, (x) => { x.egg.warm = 3; }]) assert.equal(bad((x) => { x.want = { type: 'warm' }; fn(x); }).want, null, '품을 알이 없으면 바라지 않는다');
  assert.equal(bad((x) => { x.dinos[1].kind = 'dragon'; x.want = { type: 'feed', item: 'leaf' }; }).want, null, '육식 공룡은 나뭇잎을 바라지 않는다');
  const one = bad((x) => { x.dinos[1].kind = 'dragon'; }); same(one.dinos, [s.dinos[0]]); assert.equal(one.home, 1);
  const dup = bad((x) => { x.dinos[1].id = 1; }); assert.equal(dup.dinos.length, 1);
});
test('알이 깨진 값이면 알만 버리고 다시 낳을 수 있다', () => {
  const s = saved(); s.dinos[1].laid = true; s.egg.kind = 'dragon'; const n = K.readStore(JSON.stringify(s), D2);
  assert.equal(n.egg, null); assert.equal(n.dinos.length, 2); assert.equal(n.dinos[1].laid, false); assert.equal(n.dinos[0].laid, true);
});
test('동산은 종류마다 한 칸이고 색이 다른 공룡이 함께 있다', () => {
  const s = saved(); s.dinos.push({ ...s.dinos[0], id: 9, color: 2 }); const p = K.park(s);
  assert.equal(p.length, 10); same(p[0].dinos.map((d) => d.id), [1, 9]); assert.equal(p.filter((c) => c.dinos.length).length, 2);
});

test('그림: dinos.js 에 있는 공룡은 색마다 9장, 물건과 배경은 12장이고 모두 가볍다', () => {
  const size = (p) => statSync(new URL('../games/dino-keeper/' + p, import.meta.url)).size;
  for (const d of DATA.DINOS) for (let c = 0; c <= d.colors; c++) for (const p of DATA.POSES) assert.ok(size(DATA.art(d.id, c, p)) < 60 * 1024, `${d.id}-${c} ${p}`);
  for (const p of ['egg', 'meat', 'fish', 'leaf', 'berry', 'syringe', 'sponge', 'ball', 'blanket', 'spot']) assert.ok(size(`art/props/${p}.webp`) < 60 * 1024, p);
  for (const p of ['nest', 'park']) assert.ok(size(`art/props/${p}.webp`) < 250 * 1024, p);
});
test('데이터: 공룡과 이름이 겹치지 않고 처음 고를 공룡이 있다', () => {
  const ids = [...DATA.DINOS].map((d) => d.id); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every((id) => KINDS.includes(id)));
  assert.ok(DATA.DINOS.some((d) => d.starter)); assert.ok(DATA.DINOS.every((d) => d.name && d.fact && DATA.FOODS[d.diet]));
  assert.ok(DATA.NAMES.length >= 40); assert.equal(new Set(DATA.NAMES).size, DATA.NAMES.length); assert.ok(DATA.NAMES.every((n) => n.length <= 8));
});
