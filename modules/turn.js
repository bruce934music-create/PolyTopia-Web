import { calcIncome } from './economy.js';
import { cityAt } from './state.js';

// 直接修改傳入的 s（rules.js 已先複製）
export function endTurn(s, data) {
  const n = s.players.length, owns = id => s.cities.some(c => c.owner === id);
  let next = s.currentPlayer;
  do { next = (next + 1) % n; if (next === 0) s.turn++; } while (!owns(next) && next !== s.currentPlayer);
  s.currentPlayer = next;
  for (const u of s.units.filter(u => u.owner === next)) {
    if (!u.moved && !u.attacked) { // 上回合沒行動 → 回血（自己城市 +4，其他 +2）
      const c = cityAt(s, u.x, u.y);
      u.hp = Math.min(data.units[u.type].hp, u.hp + (c && c.owner === u.owner ? 4 : 2));
    }
    u.moved = u.attacked = false;
  }
  // 第一輪雙方都不領收入（先手用開局 5 星、後手也不先領），第二輪起才正常領；
  // 難度 incomeBonus 同樣第二輪起算。turn 在輪回玩家 0 時 +1，所以 turn>1 就是第二輪起。
  if (s.turn > 1) {
    const bonus = s.players[next].isAI ? (data.difficulty[s.difficulty]?.incomeBonus ?? 0) : 0; // 電腦難度收入加減
    s.players[next].stars += Math.max(0, calcIncome(s, next) + bonus);
  }
  return checkWinner(s);
}

// 只剩一位玩家擁有城市 → 立刻獲勝（佔領城市後也會呼叫）
export function checkWinner(s) {
  const alive = s.players.filter(p => s.cities.some(c => c.owner === p.id));
  if (alive.length === 1) s.winner = alive[0].id;
  return s;
}
