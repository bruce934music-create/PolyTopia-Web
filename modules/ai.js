import { applyAction, getValidMoves, getAttackTargets } from './rules.js';
import { dist } from './state.js';

// 回傳 action 陣列：先打、再朝最近目標前進、最後造兵
export function aiPlay(state, pid, data) {
  const actions = []; let s = state;
  const run = a => { const r = applyAction(s, a, data); if (!r.error) { s = r.state; actions.push(a); } return !r.error; };

  for (const id of s.units.filter(u => u.owner === pid).map(u => u.id)) {
    const get = () => s.units.find(u => u.id === id);
    const tryAttack = () => {
      const u = get(); if (!u) return;
      const t = getAttackTargets(s, u, data)[0];
      if (t) run({ type: 'attack', unitId: id, targetId: t.id });
    };
    tryAttack();
    const u = get(); if (!u || u.moved) continue;
    const goals = [...s.cities.filter(c => c.owner !== pid), ...s.units.filter(x => x.owner !== pid)];
    if (!goals.length) continue;
    const goal = goals.reduce((b, g) => dist(u, g) < dist(u, b) ? g : b);
    const mv = getValidMoves(s, u, data).reduce((b, p) => !b || dist(p, goal) < dist(b, goal) ? p : b, null);
    if (mv && dist(mv, goal) < dist(u, goal)) run({ type: 'move', unitId: id, x: mv.x, y: mv.y });
    tryAttack();
  }

  for (const c of s.cities.filter(c => c.owner === pid)) { // 星星夠就採集範圍內資源，再擴張
    for (let dy = -c.range; dy <= c.range; dy++) for (let dx = -c.range; dx <= c.range; dx++)
      if (s.players[pid].stars >= 4) run({ type: 'harvest', x: c.x + dx, y: c.y + dy });
    if (s.players[pid].stars >= 10) run({ type: 'expand', cityId: c.id });
  }

  for (const c of s.cities.filter(c => c.owner === pid)) {
    const pick = Math.random() < .5 ? 'archer' : 'warrior';
    run({ type: 'build', cityId: c.id, item: pick }) || run({ type: 'build', cityId: c.id, item: 'warrior' });
  }
  return actions;
}
