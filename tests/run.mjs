// 輕量測試：node tests/run.mjs 直接跑，無外部依賴。
// 涵蓋 V305 修復案例 + 地圖可達性抽查 + 少量 AI 對打（不產生非法指令）。
import fs from 'node:fs';
import { createState } from '../modules/state.js';
import { generateMap, ensureReachable } from '../modules/mapgen.js';
import { applyAction } from '../modules/rules.js';
import { calcIncome, canHarvest, unitCap } from '../modules/economy.js';
import { aiPlay } from '../modules/ai.js';

const data = {
  units: JSON.parse(fs.readFileSync(new URL('../data/units.json', import.meta.url), 'utf8')),
  difficulty: JSON.parse(fs.readFileSync(new URL('../data/difficulty.json', import.meta.url), 'utf8')),
};
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error('✗', name); } };
const eq = (name, a, b) => ok(`${name}（${a} !== ${b}）`, a === b);
const newGame = (difficulty = 'normal', players = 2) => {
  const s = createState({ size: 12, players, difficulty });
  generateMap(s, data);
  return s;
};
const act = (s, a) => applyAction(s, a, data);

// ── 存檔驗證 ──
{
  const store = {};
  globalThis.localStorage = {
    getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = v, removeItem: k => delete store[k],
  };
  const { loadGame, saveGame } = await import('../modules/save.js');
  const good = newGame();
  saveGame(good);
  ok('合法存檔可讀回', !!loadGame());
  const tamper = (name, fn) => {
    const raw = JSON.parse(JSON.stringify({ v: 1, state: good }));
    fn(raw);
    store['polytopia-web-save'] = JSON.stringify(raw);
    ok(name, loadGame() === null);
  };
  tamper('版本號錯誤被拒', r => r.v = 999);
  tamper('空地圖被拒', r => r.state.map = []);
  tamper('地圖尺寸不符被拒', r => r.state.map.pop());
  tamper('非法地形被拒', r => r.state.map[0][0].terrain = 'lava');
  tamper('非法資源被拒', r => r.state.map[0][0].resource = 'gold');
  tamper('惡意名稱長度被拒', r => r.state.players[0].name = 'x'.repeat(100));
  tamper('非法顏色被拒', r => r.state.players[0].color = 'red" onmouseover="alert(1)');
  tamper('負星星被拒', r => r.state.players[0].stars = -5);
  tamper('currentPlayer 越界被拒', r => r.state.currentPlayer = 9);
  tamper('winner 不存在被拒', r => r.state.winner = 9);
  tamper('difficulty 非法被拒', r => r.state.difficulty = 'insane');
  tamper('城市座標越界被拒', r => r.state.cities[0].x = 99);
  tamper('單位類型非法被拒', r => r.state.units[0].type = 'dragon');
  tamper('id 重複被拒', r => r.state.units[0].id = r.state.cities[0].id);
  tamper('nextId 太小被拒', r => r.state.nextId = 1);
  tamper('礦坑擁有者非法被拒', r => { r.state.map[5][5] = { terrain: 'mountain', resource: 'mine', owner: 9 }; });
  // 名稱含 HTML 但長度合法：存檔可讀（顯示端 ui.js 會 escape），這裡只確認不當掉
  const raw = { v: 1, state: JSON.parse(JSON.stringify(good)) };
  raw.state.players[0].name = '<img src=x onerror=alert(1)>';
  store['polytopia-web-save'] = JSON.stringify(raw);
  ok('含 HTML 的短名稱可讀回（靠 UI escape 防注入）', !!loadGame());
  const raw2 = { v: 1, state: JSON.parse(JSON.stringify(good)) };
  raw2.state.units[0].type = 'shield'; raw2.state.units[0].hp = 12;
  store['polytopia-web-save'] = JSON.stringify(raw2);
  ok('盾牌兵存檔可讀回', loadGame()?.units[0].type === 'shield');
}

// ── 首回合收入對稱 ──
{
  let s = newGame('hard'); // 困難 incomeBonus +1 也要第二輪起算
  eq('開局玩家星星', s.players[0].stars, 5);
  s = act(s, { type: 'endTurn' }).state;
  eq('第一輪 AI 不領收入', s.players[1].stars, 5);
  s = act(s, { type: 'endTurn' }).state;
  eq('第二輪玩家領收入（首都 Lv1 = 2）', s.players[0].stars, 7);
  s = act(s, { type: 'endTurn' }).state;
  eq('第二輪 AI 領收入 + 困難加成', s.players[1].stars, 5 + 2 + 1);
}

// ── 礦坑易主 ──
{
  let s = newGame();
  const cap1 = s.cities.find(c => c.owner === 1);
  s.map[cap1.y][cap1.x - 1] = { terrain: 'mountain', resource: 'mine', owner: 1 };
  eq('礦坑在自己城市範圍內有收入', calcIncome(s, 1), 4); // 首都 2 + 礦坑 2
  for (const c of s.cities) if (c.owner === 1) c.owner = 0; // 模擬城市全被佔
  eq('失去城市覆蓋後礦坑無收入', calcIncome(s, 1), 0);

  // 佔領城市時範圍內礦坑轉給佔領者
  s = newGame();
  const enemyCap = s.cities.find(c => c.owner === 1);
  s.map[enemyCap.y][enemyCap.x - 1] = { terrain: 'mountain', resource: 'mine', owner: 1 };
  const attacker = s.units.find(u => u.owner === 0);
  attacker.x = enemyCap.x - 1; attacker.y = enemyCap.y + 1; // 站在首都斜鄰格（礦坑格旁）
  s.map[attacker.y][attacker.x] = { terrain: 'grass', resource: null };
  s.units = s.units.filter(u => u.owner !== 1); // 清掉守軍方便佔領
  const r = act(s, { type: 'move', unitId: attacker.id, x: enemyCap.x, y: enemyCap.y });
  ok('佔領移動成功', !r.error);
  eq('佔領後礦坑轉給佔領者', r.state.map[enemyCap.y][enemyCap.x - 1].owner, 0);
  eq('佔領最後一城獲勝', r.state.winner, 0);

  // 敵方礦坑在自己城市範圍內可花 5 星奪回；自己的不可重複採集
  s = newGame();
  const cap0 = s.cities.find(c => c.owner === 0);
  s.map[cap0.y][cap0.x + 1] = { terrain: 'mountain', resource: 'mine', owner: 1 };
  s.players[0].stars = 10;
  ok('敵方礦坑可奪回', canHarvest(s, cap0.x + 1, cap0.y, 0));
  const r2 = act(s, { type: 'harvest', x: cap0.x + 1, y: cap0.y });
  ok('奪回成功', !r2.error);
  eq('奪回後擁有者是自己', r2.state.map[cap0.y][cap0.x + 1].owner, 0);
  eq('奪回花 5 星', r2.state.players[0].stars, 5);
  ok('自己的礦坑不可重複採集', !canHarvest(r2.state, cap0.x + 1, cap0.y, 0));
}

// ── 採集歸屬與滿級 ──
{
  let s = newGame();
  s.cities = [
    { id: 101, owner: 0, x: 2, y: 2, level: 1, pop: 0, range: 2, capital: true },
    { id: 102, owner: 0, x: 5, y: 2, level: 1, pop: 0, range: 2, capital: false },
    { id: 103, owner: 1, x: 10, y: 10, level: 1, pop: 0, range: 1, capital: true },
  ];
  s.nextId = 200;
  s.map[2][4] = { terrain: 'grass', resource: 'fruit' }; // 距 101 兩格、距 102 一格
  s.players[0].stars = 10;
  let r = act(s, { type: 'harvest', x: 4, y: 2 });
  eq('人口給最近的城市', r.state.cities[1].pop, 1);
  eq('較遠城市沒拿到人口', r.state.cities[0].pop, 0);

  // 同距時優先離升級最近者
  s.cities[0].x = 3; // 兩城都距水果 1 格
  s.cities[0].pop = 1; s.cities[1].pop = 0; // 101 還差 1 人口升級
  s.map[2][4] = { terrain: 'grass', resource: 'fruit' };
  r = act(s, { type: 'harvest', x: 4, y: 2 });
  eq('同距優先快升級的城市（升級了）', r.state.cities[0].level, 2);

  // 滿級城市不浪費採集：有未滿級城市覆蓋就給它，全部滿級不可採集
  s.cities[0].level = 5; s.cities[0].pop = 0; s.cities[1].level = 1; s.cities[1].pop = 0;
  s.map[2][4] = { terrain: 'grass', resource: 'fruit' };
  ok('有未滿級城市時可採集', canHarvest(s, 4, 2, 0));
  r = act(s, { type: 'harvest', x: 4, y: 2 });
  eq('人口給未滿級城市', r.state.cities[1].pop, 1);
  eq('滿級城市人口不累積', r.state.cities[0].pop, 0);
  s.cities[1].level = 5;
  s.map[2][4] = { terrain: 'grass', resource: 'fruit' };
  ok('全部滿級時水果不可採集', !canHarvest(s, 4, 2, 0));
  ok('全部滿級時採集被拒', !!act(s, { type: 'harvest', x: 4, y: 2 }).error);
}

// ── 單位上限 ──
{
  let s = newGame();
  const cap0 = s.cities.find(c => c.owner === 0);
  eq('開局上限 = 4 + 首都 Lv1 的 3', unitCap(s, 0), 7);
  s.players[0].stars = 99;
  s.units = s.units.filter(u => u.owner !== 0); // 清空城上單位
  // 造滿上限：每造一隻就把城上單位移開
  for (let i = 0; i < 3; i++) {
    const r = act(s, { type: 'build', cityId: cap0.id, item: i === 2 ? 'shield' : 'warrior' });
    ok(`上限內可造兵 ${i + 1}`, !r.error);
    s = r.state;
    const u = s.units.find(u => u.owner === 0 && u.x === cap0.x && u.y === cap0.y);
    u.x = cap0.x + 1; u.y = cap0.y + i;
    s.map[u.y][u.x] = { terrain: 'grass', resource: null };
  }
  eq('盾牌兵已造出且生命 12', s.units.find(u => u.type === 'shield')?.hp, 12);
  // 補滿到上限（7 隻）後再造應被拒
  while (s.units.filter(u => u.owner === 0).length < unitCap(s, 0))
    s.units.push({ id: s.nextId++, type: 'warrior', owner: 0, x: 5, y: 5 + s.units.length % 5, hp: 10, moved: false, attacked: false });
  const r = act(s, { type: 'build', cityId: cap0.id, item: 'warrior' });
  ok('超過上限被拒', !!r.error && r.error.includes('單位上限'));
}

// ── 淘汰玩家單位清除（3 人局） ──
{
  let s = newGame('normal', 3);
  const cap2 = s.cities.find(c => c.owner === 2);
  const attacker = s.units.find(u => u.owner === 0);
  attacker.x = cap2.x + 1; attacker.y = cap2.y;
  s.map[attacker.y][attacker.x] = { terrain: 'grass', resource: null };
  s.units = s.units.filter(u => !(u.owner === 2 && u.x === cap2.x && u.y === cap2.y));
  // 補一隻玩家2的單位在遠處，確認淘汰時會被清掉
  s.units.push({ id: s.nextId++, type: 'warrior', owner: 2, x: 0, y: 11, hp: 10, moved: false, attacked: false });
  ok('淘汰前玩家2有單位', s.units.some(u => u.owner === 2));
  const r = act(s, { type: 'move', unitId: attacker.id, x: cap2.x, y: cap2.y });
  ok('佔領成功', !r.error);
  ok('被淘汰玩家單位被清除', !r.state.units.some(u => u.owner === 2));
  eq('還有其他玩家時不判勝', r.state.winner, null);
}

// ── 地圖可達性 ──
{
  const reachableAll = s => {
    const seen = new Set([s.cities[0].x + ',' + s.cities[0].y]), q = [s.cities[0]];
    while (q.length) {
      const c = q.pop();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
        if (x < 0 || y < 0 || x >= s.size || y >= s.size || seen.has(k)) continue;
        const t = s.map[y][x].terrain;
        if (t === 'water' || t === 'mountain') continue;
        seen.add(k); q.push({ x, y });
      }
    }
    return s.cities.every(c => seen.has(c.x + ',' + c.y));
  };
  let bad = 0;
  for (let i = 0; i < 200; i++) if (!reachableAll(newGame())) bad++;
  eq('200 張地圖城市全可達', bad, 0);

  // 保底開鑿：手動把一座城市用山圍死，ensureReachable 應修好
  const s = newGame();
  const c = s.cities.find(c => c.owner === null) || s.cities[1];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if (dx || dy) s.map[c.y + dy][c.x + dx] = { terrain: 'mountain', resource: 'ore' };
  ok('圍死後確實不可達', !reachableAll(s));
  ensureReachable(s);
  ok('開鑿後可達', reachableAll(s));
}

// ── AI 對打：不產生非法指令 ──
{
  let errors = 0, finished = 0;
  for (let g = 0; g < 4; g++) {
    let s = newGame(g % 2 ? 'hard' : 'normal');
    for (let step = 0; step < 400 && s.winner === null; step++) {
      for (const a of aiPlay(s, s.currentPlayer, data)) {
        const r = act(s, a);
        if (r.error) errors++; else s = r.state;
        if (s.winner !== null) break;
      }
      if (s.winner === null) s = act(s, { type: 'endTurn' }).state;
    }
    if (s.winner !== null) finished++;
  }
  eq('AI 指令非法次數', errors, 0);
  ok(`AI 對打有分出勝負（${finished}/4）`, finished >= 3);
}

console.log(`\n${pass} 通過，${fail} 失敗`);
process.exit(fail ? 1 : 0);
