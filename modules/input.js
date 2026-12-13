import { getValidMoves, getAttackTargets } from './rules.js';
import { unitAt, cityAt } from './state.js';
import { canHarvest } from './economy.js';

// 依目前選取的對象，重新計算可移動格、可攻擊目標、可採集資源
export function refreshSelection(s, ui, data) {
  ui.moves = []; ui.targets = []; ui.harvestable = [];
  const sel = ui.selected; if (!sel) return;
  if (sel.type === 'unit') {
    const u = s.units.find(u => u.id === sel.id);
    if (!u) { ui.selected = null; return; }
    ui.moves = getValidMoves(s, u, data); ui.targets = getAttackTargets(s, u, data);
  } else if (sel.type === 'city') {
    const c = s.cities.find(c => c.id === sel.id);
    if (!c) { ui.selected = null; return; }
    if (c.owner === s.currentPlayer) // 別人的城市只看資訊，不標可採集
      for (let dy = -c.range; dy <= c.range; dy++) for (let dx = -c.range; dx <= c.range; dx++)
        if ((dx || dy) && canHarvest(s, c.x + dx, c.y + dy, c.owner)) ui.harvestable.push({ x: c.x + dx, y: c.y + dy });
  } else if (!canHarvest(s, sel.x, sel.y, s.currentPlayer)) ui.selected = null;
}

// 點擊 → 轉成 action 交給 dispatch；輪到電腦時忽略操作。Esc 取消選取。
export function bindInput(canvas, getState, ui, dispatch, redraw) {
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !getState() || !ui.selected) return;
    ui.selected = null; ui.msg = ''; redraw();
  });
  canvas.addEventListener('click', e => {
    const s = getState();
    if (!s || s.winner !== null || s.players[s.currentPlayer].isAI) return;
    const r = canvas.getBoundingClientRect(), T = r.width / s.size;
    const x = Math.floor((e.clientX - r.left) / T), y = Math.floor((e.clientY - r.top) / T);
    const sel = ui.selected;
    if (sel && sel.type === 'unit') {
      const t = ui.targets.find(u => u.x === x && u.y === y);
      if (t) return dispatch({ type: 'attack', unitId: sel.id, targetId: t.id });
      if (ui.moves.some(p => p.x === x && p.y === y)) return dispatch({ type: 'move', unitId: sel.id, x, y });
    }
    const u = unitAt(s, x, y), c = cityAt(s, x, y), me = s.currentPlayer;
    if (u && u.owner === me) ui.selected = { type: 'unit', id: u.id };
    else if (c) ui.selected = { type: 'city', id: c.id }; // 中立/敵方城市也能點，面板顯示基本資訊
    else if (canHarvest(s, x, y, me)) ui.selected = { type: 'tile', x, y };
    else ui.selected = null;
    ui.msg = '';
    redraw();
  });
}
