import { unitAt, makeUnit, dist } from './state.js';

// 採集設定（之後可搬到 data/ 的 json）；mine 是「奪回敵方礦坑」，花費與蓋礦坑相同
export const HARVEST = {
  fruit:  { cost: 2, label: '採集水果' },
  animal: { cost: 2, label: '狩獵動物' },
  ore:    { cost: 5, label: '蓋礦坑' },
  mine:   { cost: 5, label: '奪回礦坑' },
};
const MINE_INCOME = 2;
export const MAX_LEVEL = 5;
export const EXPAND_COST = { 1: 6, 2: 10 }, MAX_RANGE = 3; // 目前範圍 → 擴張費用
export const cityIncome = c => c.level + 1;   // Lv1 = 2 星，每升一級多 1 星

// 單位上限：每位玩家 = 4 + 其所有城市 (等級 + 2) 之和（城市越多、越大，能養的兵越多）。
// 公式經 AI 對打模擬校準（相同種子各 20 局）：上限太小攻方形成不了兵力優勢、
// 防守方靠城市加成與回血就能拖成僵局；這個大小配合 AI 集中攻擊與後期騎兵，
// 普通/困難皆 0 局僵局，場上單位最多約 32（無上限時曾達 78）。
export const unitCap = (s, pid) =>
  4 + s.cities.filter(c => c.owner === pid).reduce((t, c) => t + c.level + 2, 0);
export const unitCount = (s, pid) => s.units.filter(u => u.owner === pid).length;

const coveringCities = (s, x, y, pid) =>
  s.cities.filter(c => c.owner === pid && dist(c, { x, y }) <= c.range);

// 收入 = 每座城市（等級 + 1）+ 礦坑 × 2；礦坑只在擁有者有城市範圍覆蓋時才算
// （城市被佔領、礦坑落到敵方範圍後，原主人就領不到這筆錢）
export function calcIncome(s, pid) {
  let sum = s.cities.filter(c => c.owner === pid).reduce((t, c) => t + cityIncome(c), 0);
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
    const t = s.map[y][x];
    if (t.resource === 'mine' && t.owner === pid && coveringCities(s, x, y, pid).length)
      sum += MINE_INCOME;
  }
  return sum;
}

// 水果/動物的人口歸屬：覆蓋範圍內距離最近的未滿級城市；
// 同距時優先「離升級最近」（還差的人口最少）者；全部滿級回傳 null（不可採集）
export function harvestCity(s, x, y, pid) {
  const cands = coveringCities(s, x, y, pid).filter(c => c.level < MAX_LEVEL);
  if (!cands.length) return null;
  const need = c => c.level + 1 - c.pop;
  return cands.sort((a, b) =>
    dist(a, { x, y }) - dist(b, { x, y }) || need(a) - need(b) || a.id - b.id)[0];
}

export const canHarvest = (s, x, y, pid) => {
  const t = s.map[y]?.[x];
  if (!t || !HARVEST[t.resource]) return false;
  if (t.resource === 'mine') // 敵方礦坑在自己城市範圍內可奪回；自己的礦坑不可重複採集
    return t.owner !== pid && coveringCities(s, x, y, pid).length > 0;
  if (t.resource === 'ore') return coveringCities(s, x, y, pid).length > 0;
  return !!harvestCity(s, x, y, pid); // 水果/動物：要有未滿級城市能收人口
};

// 水果/動物：最近的未滿級城市人口 +1，人口達「等級+1」就升級；
// 礦石：蓋礦坑；敵方礦坑：花 5 星奪回（擁有者改為自己）
export function harvest(s, action) {
  const me = s.players[s.currentPlayer], { x, y } = action;
  const err = m => ({ state: s, error: m });
  if (!canHarvest(s, x, y, me.id)) return err('只能採集自己城市範圍內的資源');
  const t = s.map[y][x], h = HARVEST[t.resource];
  if (me.stars < h.cost) return err('星星不足');
  me.stars -= h.cost;
  if (t.resource === 'ore' || t.resource === 'mine') { t.resource = 'mine'; t.owner = me.id; }
  else {
    const c = harvestCity(s, x, y, me.id);
    t.resource = null;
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
  const cap = unitCap(s, me.id), count = unitCount(s, me.id);
  if (count >= cap) return err(`已達單位上限（${count}/${cap}），升級或佔領城市可提高上限`);
  if (me.stars < d.cost) return err('星星不足');
  if (unitAt(s, city.x, city.y)) return err('城市上已有單位');
  me.stars -= d.cost;
  const u = makeUnit(s, action.item, me.id, city.x, city.y, data);
  u.moved = u.attacked = true; // 新單位本回合不能行動
  s.units.push(u);
  return { state: s };
}
