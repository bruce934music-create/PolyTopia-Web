// 電腦 AI：回傳 action 陣列，跟玩家送出的指令格式一樣。
// 行為強弱由 data/difficulty.json 控制：
//   search   模擬每個單位「移動 × 攻擊」的所有組合，打分數挑最好的（關掉就是「往目標走、看到就打」）
//   smartEco 有規劃地花錢：危險時先造兵，平時優先蓋礦坑、讓快升級的城市升級
//   skipRate 每個單位有多少機率「發呆」不動；incomeBonus 電腦每回合多拿（或少拿）的星星
// 註：試過「怕被反擊就不靠近」「殘血就撤退」，AI 對打測試反而輸比較多（搶城太慢），所以沒有採用。
import { applyAction, getValidMoves, getAttackTargets } from './rules.js';
import { dist, unitAt, cityAt } from './state.js';
import { HARVEST, EXPAND_COST, MAX_RANGE, canHarvest, harvestCity, unitCap, unitCount } from './economy.js';

const passable = t => t !== 'water' && t !== 'mountain';
const key = p => p.x + ',' + p.y;

export function aiPlay(state, pid, data) {
  const L = data.difficulty[state.difficulty] || data.difficulty.normal;
  const actions = []; let s = state;
  const run = a => { const r = applyAction(s, a, data); if (!r.error) { s = r.state; actions.push(a); } return !r.error; };
  const path = pathFinder(state);
  const claimed = new Set();   // 這回合已經有單位要去的目標，避免全部擠向同一個

  for (const id of unitOrder(s, pid, data)) {
    if (Math.random() < L.skipRate) continue;
    if (!s.units.some(u => u.id === id) || s.winner !== null) continue;
    const plan = L.search ? bestPlan(s, id, pid, data, path, claimed) : simplePlan(s, id, pid, data, path);
    for (const a of plan) run(a);
  }
  if (s.winner === null) (L.smartEco ? smartEconomy : simpleEconomy)(() => s, pid, data, L, run);
  return actions;
}

// ── 路徑：從目標格往外做 BFS，得到「每一格走到目標要幾步」（地形不會變，所以整回合共用）
function pathFinder(s) {
  const cache = new Map();
  return (goal, p) => {
    const k = key(goal);
    if (!cache.has(k)) cache.set(k, bfs(s, goal));
    return cache.get(k)[p.y][p.x];
  };
}
function bfs(s, g) {
  const n = s.size, d = Array.from({ length: n }, () => Array(n).fill(Infinity));
  d[g.y][g.x] = 0;
  let queue = [g];
  while (queue.length) {
    const next = [];
    for (const c of queue) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= n || y >= n || d[y][x] !== Infinity || !passable(s.map[y][x].terrain)) continue;
      d[y][x] = d[c.y][c.x] + 1; next.push({ x, y });
    }
    queue = next;
  }
  return d;
}

// 先動「現在就能打到人」的單位，其中遠程優先（打完不會被反擊）
function unitOrder(s, pid, data) {
  const k = u => (getAttackTargets(s, u, data).length ? 0 : 2) + (data.units[u.type].range > 1 ? 0 : 1);
  return s.units.filter(u => u.owner === pid).sort((a, b) => k(a) - k(b)).map(u => u.id);
}

// ── 選目標：價值 ÷ 距離，最划算的那個
function pickGoal(s, u, pid, path, claimed) {
  const reach = g => path(g, u), cands = [];
  for (const c of s.cities) if (c.owner !== pid)
    cands.push({ g: c, v: c.owner === null ? 10 : unitAt(s, c.x, c.y) ? 12 : 20 });   // 沒人守的敵城最香
  for (const e of s.units) if (e.owner !== pid) cands.push({ g: e, v: e.hp <= 4 ? 9 : 6 });
  let best = null, bestScore = 0;
  for (const { g, v } of cands) {
    const d = reach(g); if (d === Infinity) continue;
    const sc = v / (d + 2); // 不分散目標：多隻單位集中打同一座城，才突破得了防守加成與回血
    if (sc > bestScore) { bestScore = sc; best = g; }
  }
  return best;
}

// ── 進階：列出所有「留在原地 / 移動到某格」×「不打 / 打某個敵人」，模擬後評分
function bestPlan(s, id, pid, data, path, claimed) {
  const u = s.units.find(x => x.id === id);
  const goal = pickGoal(s, u, pid, path, claimed);
  if (goal) claimed.add(key(goal));
  const sim = (st, a) => { const r = applyAction(st, a, data); return r.error ? null : r.state; };
  let best = { score: -Infinity, plan: [] };
  const consider = (plan, st) => {
    const sc = evaluate(st, id, pid, data, path, goal);
    if (sc > best.score) best = { score: sc, plan };
  };
  const bases = [[[], s]];
  for (const m of getValidMoves(s, u, data)) {
    const a = { type: 'move', unitId: id, x: m.x, y: m.y }, st = sim(s, a);
    if (st) bases.push([[a], st]);
  }
  for (const [plan, st] of bases) {
    consider(plan, st);
    const uu = st.units.find(x => x.id === id);
    if (uu) for (const t of getAttackTargets(st, uu, data)) {
      const a = { type: 'attack', unitId: id, targetId: t.id }, st2 = sim(st, a);
      if (st2) consider([...plan, a], st2);
    }
  }
  return best.plan;
}

// 單位價值：越貴、血越多越值錢
const unitValue = (u, data) => { const D = data.units[u.type]; return (D.cost + 2) * 2 * (.3 + .7 * u.hp / D.hp); };
const cityValue = c => 15 + 3 * c.level;

// 盤面分數（站在 pid 這邊看）：自己的單位與城市 − 敵人的
function material(st, pid, data) {
  let m = st.winner === pid ? 1000 : 0;
  for (const u of st.units) m += (u.owner === pid ? 1 : -1) * unitValue(u, data);
  for (const c of st.cities) if (c.owner !== null) m += (c.owner === pid ? 1 : -1) * cityValue(c);
  return m;
}

function evaluate(st, id, pid, data, path, goal) {
  let sc = material(st, pid, data);
  const u = st.units.find(x => x.id === id);
  if (u) {
    const D = data.units[u.type];
    if (goal) { const d = path(goal, u); sc -= (d === Infinity ? 30 : d) * 1.5; }   // 越接近目標越好
    const c = cityAt(st, u.x, u.y);
    const enemyNear = st.units.some(e => e.owner !== pid && dist(e, u) <= 3);
    if (c && c.owner === pid && !enemyNear) sc -= 3;   // 沒敵人時別擋在自己城市上（會擋住造兵）
    if (!u.moved && !u.attacked && u.hp < D.hp)   // 原地休息下回合回血
      sc += (Math.min(D.hp, u.hp + (c && c.owner === pid ? 4 : 2)) - u.hp) / D.hp * unitValue(u, data) * .5;
  }
  return sc;
}

// ── 簡單：看到敵人就打；否則沿著最短路徑走向最近的目標，走完再看能不能打
function simplePlan(s, id, pid, data, path) {
  const u = s.units.find(x => x.id === id);
  const ts = getAttackTargets(s, u, data);
  if (ts.length) return [{ type: 'attack', unitId: id, targetId: ts[0].id }];
  const goals = [...s.cities.filter(c => c.owner !== pid), ...s.units.filter(e => e.owner !== pid)].filter(g => path(g, u) < Infinity);
  if (!goals.length) return [];
  const goal = goals.reduce((b, g) => path(g, u) < path(b, u) ? g : b);
  const mv = getValidMoves(s, u, data).reduce((b, p) => !b || path(goal, p) < path(goal, b) ? p : b, null);
  if (!mv || path(goal, mv) >= path(goal, u)) return [];
  const move = { type: 'move', unitId: id, x: mv.x, y: mv.y }, r = applyAction(s, move, data);
  if (r.error) return [];
  const uu = r.state.units.find(x => x.id === id), t2 = getAttackTargets(r.state, uu, data);
  return t2.length ? [move, { type: 'attack', unitId: id, targetId: t2[0].id }] : [move];
}

// ── 經濟
function simpleEconomy(get, pid, data, L, run) {
  const stars = () => get().players[pid].stars;
  for (const c of get().cities.filter(c => c.owner === pid)) {
    for (let dy = -c.range; dy <= c.range; dy++) for (let dx = -c.range; dx <= c.range; dx++)
      if (stars() >= L.harvestMin) run({ type: 'harvest', x: c.x + dx, y: c.y + dy });
    if (stars() >= L.expandMin) run({ type: 'expand', cityId: c.id });
  }
  for (const c of get().cities.filter(c => c.owner === pid)) {
    const r = Math.random();
    run({ type: 'build', cityId: c.id, item: r < .4 ? 'archer' : r < .65 && data.units.shield ? 'shield' : 'warrior' })
      || run({ type: 'build', cityId: c.id, item: 'warrior' });
  }
}

function smartEconomy(get, pid, data, L, run) {
  const stars = () => get().players[pid].stars;
  const myCities = () => get().cities.filter(c => c.owner === pid);
  const s0 = get(), mine = s0.units.filter(u => u.owner === pid), enemy = s0.units.filter(u => u.owner !== pid);
  const danger = enemy.some(e => myCities().some(c => dist(e, c) <= 3));
  const wantArmy = Math.min(10, myCities().length + 2, unitCap(s0, pid)); // 不超過單位上限
  const needArmy = danger || mine.length < wantArmy || mine.length < enemy.length;

  const build = (dangerous = false) => {   // 每座城市造一隻（城上沒單位才行），離敵人近的城市先造
    if (unitCount(get(), pid) >= unitCap(get(), pid)) return; // 已達單位上限就略過
    const front = myCities().sort((a, b) => nearestEnemy(get(), a, pid) - nearestEnemy(get(), b, pid));
    for (const c of front) {
      const item = pickUnit(get(), pid, data, dangerous);
      run({ type: 'build', cityId: c.id, item }) || run({ type: 'build', cityId: c.id, item: 'warrior' });
    }
  };

  if (needArmy) build(danger);

  // 投資：礦坑（蓋新的或奪回敵方的，5 星換每回合 +2）優先，
  // 其次是「離升級最近」的城市的水果、動物
  for (let guard = 0; guard < 20; guard++) {
    const s = get(), opts = [];
    for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
      const r = s.map[y][x].resource, h = HARVEST[r];
      if (!h || !canHarvest(s, x, y, pid) || h.cost > stars()) continue;
      if (r === 'ore' || r === 'mine') opts.push({ x, y, v: 2 / h.cost }); // mine = 奪回敵方礦坑
      else {
        const c = harvestCity(s, x, y, pid);
        if (c) opts.push({ x, y, v: 1 / ((c.level + 1 - c.pop) * h.cost) });
      }
    }
    if (!opts.length || stars() < L.harvestMin) break;
    const best = opts.reduce((b, o) => o.v > b.v ? o : b);
    if (!run({ type: 'harvest', x: best.x, y: best.y })) break;
  }

  // 擴張：外圈至少有 2 個資源才值得
  for (const c of myCities()) {
    if (c.range >= MAX_RANGE || stars() < Math.max(L.expandMin, EXPAND_COST[c.range])) continue;
    let res = 0;
    for (let dy = -c.range - 1; dy <= c.range + 1; dy++) for (let dx = -c.range - 1; dx <= c.range + 1; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== c.range + 1) continue;
      if (HARVEST[get().map[c.y + dy]?.[c.x + dx]?.resource]) res++;
    }
    if (res >= 2) run({ type: 'expand', cityId: c.id });
  }

  build();   // 剩下的錢造兵
}

const nearestEnemy = (s, c, pid) => Math.min(99, ...s.units.filter(e => e.owner !== pid).map(e => dist(e, c)));

// 兵種：還有中立城市時要有騎兵去搶；平時弓手、劍士各半（劍士在前面擋，弓手在後面打）
function pickUnit(s, pid, data, danger = false) {
  const mine = s.units.filter(u => u.owner === pid), n = k => mine.filter(u => u.type === k).length;
  // 危險時先造一隻盾牌兵守城（同時最多一隻；模擬顯示盾牌兵太多會拖成僵局）
  if (danger && data.units.shield && n('shield') < 1) return 'shield';
  if (s.cities.some(c => c.owner === null) && n('rider') < 2 && data.units.rider) return 'rider';
  // 後期中立城市搶完後也要有騎兵：移動 2 能繞防線、搶空城，是打破僵局的關鍵
  if (s.turn > 15 && data.units.rider && n('rider') * 2 < n('warrior') + n('archer')) return 'rider';
  return n('archer') < n('warrior') ? 'archer' : 'warrior';
}
