import { drawTerrain, drawResource, drawCity, drawIcon } from './sprites.js';

export function render(canvas, s, ui, data) {
  const ctx = canvas.getContext('2d'), n = s.size, T = canvas.width / n;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const t = s.map[y][x];
    drawTerrain(ctx, x, y, T, t.terrain);
    if (t.resource) drawResource(ctx, t.resource, (x + .76) * T, (y + .3) * T, T * .42);
    if (t.resource === 'mine') { ctx.fillStyle = s.players[t.owner].color; ctx.fillRect(x * T, y * T, T * .12, T); }
  }

  for (const c of s.cities)
    drawCity(ctx, c.x, c.y, T, { color: c.owner === null ? '#9aa3ad' : s.players[c.owner].color, level: c.level, pop: c.pop, capital: c.capital });

  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (const p of ui.moves) ctx.fillRect(p.x * T, p.y * T, T, T);
  ctx.fillStyle = 'rgba(255,0,0,.45)';
  for (const u of ui.targets) ctx.fillRect(u.x * T, u.y * T, T, T);
  ctx.lineWidth = 3; ctx.strokeStyle = '#1fc16b';
  for (const p of ui.harvestable) ctx.strokeRect(p.x * T + 2, p.y * T + 2, T - 4, T - 4);

  for (const u of s.units) {
    const mine = u.owner === s.currentPlayer;
    const done = mine && u.moved && u.attacked, half = mine && u.moved && !u.attacked;
    const cx = (u.x + .5) * T, cy = (u.y + .44) * T, max = data.units[u.type].hp, ratio = u.hp / max;
    ctx.globalAlpha = done ? .55 : 1;   // 已行動：半透明
    // 腳下陣營色底座（白框=可行動、黃框=已移動可攻擊、灰=已行動完）
    ctx.beginPath(); ctx.ellipse(cx, (u.y + .82) * T, T * .34, T * .12, 0, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#7d8489' : s.players[u.owner].color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = done ? 'rgba(0,0,0,.3)' : half ? '#f2c230' : '#fff'; ctx.stroke();
    drawIcon(ctx, u.type, cx, cy, T * .95, s.players[u.owner].color);
    const bw = T * .56, bx = cx - bw / 2, by = (u.y + .84) * T;   // 血條
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(bx, by, bw, T * .09);
    ctx.fillStyle = ratio > .5 ? '#3ddc6b' : ratio > .25 ? '#f2c230' : '#e5484d'; ctx.fillRect(bx, by, bw * ratio, T * .09);
    ctx.globalAlpha = 1;
  }

  const sel = ui.selected && (ui.selected.type === 'unit' ? s.units.find(o => o.id === ui.selected.id)
    : ui.selected.type === 'city' ? s.cities.find(o => o.id === ui.selected.id) : ui.selected);
  if (sel) { ctx.lineWidth = 3; ctx.strokeStyle = '#f2c230'; ctx.strokeRect(sel.x * T + 1.5, sel.y * T + 1.5, T - 3, T - 3); }
}
