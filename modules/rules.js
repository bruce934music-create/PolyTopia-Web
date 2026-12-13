import { unitAt, cityAt, dist } from './state.js';
import { trainUnit, harvest, expand } from './economy.js';
import { endTurn, checkWinner } from './turn.js';

const blocked = t => t === 'water' || t === 'mountain';

// BFS 路徑搜尋：不能穿越單位；進入森林後本回合移動力用完
export function getValidMoves(s, unit, data) {
  if (unit.moved) return [];
  const seen = new Set([unit.x + ',' + unit.y]), out = [];
  let queue = [{ x: unit.x, y: unit.y, left: data.units[unit.type].move }];
  while (queue.length) {
    const next = [];
    for (const c of queue) {
      if (c.left <= 0) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
        if (x < 0 || y < 0 || x >= s.size || y >= s.size || seen.has(k)) continue;
        const t = s.map[y][x].terrain;
        if (blocked(t) || unitAt(s, x, y)) continue;
        seen.add(k); out.push({ x, y });
        next.push({ x, y, left: t === 'forest' ? 0 : c.left - 1 });
      }
    }
    queue = next;
  }
  return out;
}

export function getAttackTargets(s, unit, data) {
  if (unit.attacked) return [];
  const range = data.units[unit.type].range;
  return s.units.filter(u => u.owner !== unit.owner && dist(u, unit) <= range);
}

// 防守加成：森林或自己的城市 +50%
const bonus = (s, u) => (s.map[u.y][u.x].terrain === 'forest' || cityAt(s, u.x, u.y)?.owner === u.owner ? 1.5 : 1);

export function damage(s, a, d, data) {
  const A = data.units[a.type], D = data.units[d.type];
  const af = A.atk * a.hp / A.hp, df = D.def * d.hp / D.hp * bonus(s, d);
  return Math.round(af / (af + df) * A.atk * 4.5);
}

function fight(s, a, d, data) {
  d.hp -= damage(s, a, d, data);
  if (d.hp > 0 && dist(a, d) <= data.units[d.type].range) a.hp -= damage(s, d, a, data);
}

// 回傳 { state, error? }；不修改傳入的 state
export function applyAction(state, action, data) {
  const s = structuredClone(state);
  const err = m => ({ state, error: m });
  if (s.winner !== null) return err('遊戲已結束');
  const me = s.players[s.currentPlayer];
  const unit = s.units.find(u => u.id === action.unitId);

  switch (action.type) {
    case 'move': {
      if (!unit || unit.owner !== me.id) return err('不是你的單位');
      if (!getValidMoves(s, unit, data).some(p => p.x === action.x && p.y === action.y)) return err('無法移動到該處');
      unit.x = action.x; unit.y = action.y; unit.moved = true;
      const c = cityAt(s, unit.x, unit.y);
      if (c && c.owner !== unit.owner) { // 佔領後本回合結束
        const prevOwner = c.owner;
        c.owner = unit.owner; unit.attacked = true;
        // 城市範圍內的礦坑一併轉給佔領者
        for (let y = c.y - c.range; y <= c.y + c.range; y++)
          for (let x = c.x - c.range; x <= c.x + c.range; x++) {
            const t = s.map[y]?.[x];
            if (t && t.resource === 'mine') t.owner = unit.owner;
          }
        // 佔領某玩家最後一座城市 → 該玩家被淘汰，移除其所有單位（為 3~4 人模式準備）
        if (prevOwner !== null && !s.cities.some(o => o.owner === prevOwner))
          s.units = s.units.filter(u => u.owner !== prevOwner);
        checkWinner(s);
      }
      return { state: s };
    }
    case 'attack': {
      const t = s.units.find(u => u.id === action.targetId);
      if (!unit || !t || unit.owner !== me.id) return err('無法攻擊');
      if (!getAttackTargets(s, unit, data).some(u => u.id === t.id)) return err('目標不在範圍內');
      fight(s, unit, t, data);
      unit.attacked = unit.moved = true;
      s.units = s.units.filter(u => u.hp > 0);
      return { state: s };
    }
    case 'build': return trainUnit(s, action, data);
    case 'harvest': return harvest(s, action);
    case 'expand': return expand(s, action);
    case 'endTurn': return { state: endTurn(s, data) };
  }
  return err('未知的指令');
}
