import { applyAction, getValidMoves, getAttackTargets, damage } from './rules.js';
import { dist } from './state.js';

const COUNTER = { warrior: 'archer', archer: 'rider', rider: 'warrior' };

// 回傳 action 陣列；行為由 data/difficulty.json 的參數控制
export function aiPlay(state, pid, data) {
  const L = data.difficulty[state.difficulty] || data.difficulty.normal;
  const actions = []; let s = state;
  const run = a => { const r = applyAction(s, a, data); if (!r.error) { s = r.state; actions.push(a); } return !r.error; };
  const stars = () => s.players[pid].stars;
  const step = (u, g) => getValidMoves(s, u, data).reduce((b, p) => !b || dist(p, g) < dist(b, g) ? p : b, null);

  for (const id of s.units.filter(u => u.owner === pid).map(u => u.id)) {
    if (Math.random() < L.skipRate) continue;
    const get = () => s.units.find(u => u.id === id);
    const tryAttack = () => {
      const u = get(); if (!u) return;
      const ts = getAttackTargets(s, u, data); if (!ts.length) return;
      if (!L.smart) return run({ type: 'attack', unitId: id, targetId: ts[0].id });
      const score = t => {   // 預估傷害 − 反擊傷害，能擊殺加分
        const dm = damage(s, u, t, data), kill = dm >= t.hp;
        const back = !kill && dist(u, t) <= data.units[t.type].range ? damage(s, t, u, data) : 0;
        return dm - back + (kill ? 10 : 0);
      };
      const best = ts.reduce((b, t) => score(t) > score(b) ? t : b);
      if (score(best) > 0) run({ type: 'attack', unitId: id, targetId: best.id });
    };
    tryAttack();
    const u = get(); if (!u || u.moved) continue;
    const mine = s.cities.filter(c => c.owner === pid);
    if (L.retreat && u.hp <= 4 && mine.length) {   // 殘血撤回城市休息回血
      const home = mine.reduce((b, c) => dist(u, c) < dist(u, b) ? c : b);
      const mv = dist(u, home) > 0 && step(u, home);
      if (mv && dist(mv, home) < dist(u, home)) run({ type: 'move', unitId: id, x: mv.x, y: mv.y });
      continue;
    }
    const neutral = s.cities.filter(c => c.owner === null);
    const goals = L.smart && neutral.length ? neutral : [...s.cities.filter(c => c.owner !== pid), ...s.units.filter(x => x.owner !== pid)];
    if (!goals.length) continue;
    const goal = goals.reduce((b, g) => dist(u, g) < dist(u, b) ? g : b);
    const mv = step(u, goal);
    if (mv && dist(mv, goal) < dist(u, goal)) run({ type: 'move', unitId: id, x: mv.x, y: mv.y });
    tryAttack();
  }

  for (const c of s.cities.filter(c => c.owner === pid)) {   // 採集範圍內資源，再擴張
    for (let dy = -c.range; dy <= c.range; dy++) for (let dx = -c.range; dx <= c.range; dx++)
      if (stars() >= L.harvestMin) run({ type: 'harvest', x: c.x + dx, y: c.y + dy });
    if (stars() >= L.expandMin) run({ type: 'expand', cityId: c.id });
  }

  const enemy = s.units.filter(u => u.owner !== pid), count = k => enemy.filter(u => u.type === k).length;
  const common = ['warrior', 'archer', 'rider'].reduce((b, k) => count(k) > count(b) ? k : b, 'warrior');
  for (const c of s.cities.filter(c => c.owner === pid)) {
    const pick = L.smart && enemy.length ? COUNTER[common] : Math.random() < .5 ? 'archer' : 'warrior';
    run({ type: 'build', cityId: c.id, item: pick }) || run({ type: 'build', cityId: c.id, item: 'warrior' });
  }
  return actions;
}
