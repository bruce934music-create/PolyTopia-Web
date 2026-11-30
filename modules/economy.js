import { unitAt, makeUnit, dist } from './state.js';

// 採集設定（之後可搬到 data/ 的 json）
export const HARVEST = {
  fruit:  { cost: 2, label: '採集水果' },
  animal: { cost: 2, label: '狩獵動物' },
  ore:    { cost: 5, label: '蓋礦坑' },
};
const MINE_INCOME = 2, MAX_LEVEL = 5;
export const EXPAND_COST = { 1: 6, 2: 10 }, MAX_RANGE = 3; // 目前範圍 → 擴張費用
export const cityIncome = c => c.level + 1;   // Lv1 = 2 星，每升一級多 1 星

// 收入 = 每座城市（等級 + 1）+ 礦坑 × 2
export function calcIncome(s, pid) {
  let sum = s.cities.filter(c => c.owner === pid).reduce((t, c) => t + cityIncome(c), 0);
  for (const row of s.map) for (const t of row) if (t.resource === 'mine' && t.owner === pid) sum += MINE_INCOME;
  return sum;
}

const nearCity = (s, x, y, pid) => s.cities.find(c => c.owner === pid && dist(c, { x, y }) <= c.range);
export const canHarvest = (s, x, y, pid) => {
  const t = s.map[y]?.[x];
  return !!(t && HARVEST[t.resource] && nearCity(s, x, y, pid));
};

// 水果/動物：城市人口 +1，人口達「等級+1」就升級；礦石：蓋礦坑
export function harvest(s, action) {
  const me = s.players[s.currentPlayer], { x, y } = action;
  const err = m => ({ state: s, error: m });
  if (!canHarvest(s, x, y, me.id)) return err('只能採集自己城市範圍內的資源');
  const t = s.map[y][x], h = HARVEST[t.resource];
  if (me.stars < h.cost) return err('星星不足');
  me.stars -= h.cost;
  if (t.resource === 'ore') { t.resource = 'mine'; t.owner = me.id; }
  else {
    t.resource = null;
    const c = nearCity(s, x, y, me.id);
    c.pop++;
    if (c.pop >= c.level + 1 && c.level < MAX_LEVEL) { c.pop -= c.level + 1; c.level++; }
  }
  return { state: s };
}

// 擴張：花星星增加城市的採集範圍（每座城市都可以）
export function expand(s, action) {
  const me = s.players[s.currentPlayer], c = s.cities.find(c => c.id === action.cityId);
  const err = m => ({ state: s, error: m });
  if (!c || c.owner !== me.id) return err('不是你的城市');
  if (c.range >= MAX_RANGE) return err('已達最大範圍');
  const cost = EXPAND_COST[c.range];
  if (me.stars < cost) return err('星星不足');
  me.stars -= cost; c.range++;
  return { state: s };
}

export function trainUnit(s, action, data) {
  const me = s.players[s.currentPlayer];
  const city = s.cities.find(c => c.id === action.cityId);
  const d = data.units[action.item];
  const err = m => ({ state: s, error: m });
  if (!city || city.owner !== me.id) return err('不是你的城市');
  if (!d) return err('未知的單位');
  if (me.stars < d.cost) return err('星星不足');
  if (unitAt(s, city.x, city.y)) return err('城市上已有單位');
  me.stars -= d.cost;
  const u = makeUnit(s, action.item, me.id, city.x, city.y, data);
  u.moved = u.attacked = true; // 新單位本回合不能行動
  s.units.push(u);
  return { state: s };
}
