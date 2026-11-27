const TERRAIN = { grass: '#93d16f', forest: '#4f9d4a', mountain: '#a3a6a8', water: '#5fb3e6' };
const RES = { fruit: '🍎', animal: '🦌', ore: '💎', mine: '⛏️' };

export function render(canvas, s, ui, data) {
  const ctx = canvas.getContext('2d'), n = s.size, T = canvas.width / n;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const t = s.map[y][x];
    ctx.fillStyle = TERRAIN[t.terrain]; ctx.fillRect(x * T, y * T, T, T);
    ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.strokeRect(x * T, y * T, T, T);
    if (t.terrain === 'mountain') { ctx.font = `${T * .5}px sans-serif`; ctx.fillText('⛰️', (x + .5) * T, (y + .5) * T); }
    if (t.terrain === 'forest') { ctx.font = `${T * .45}px sans-serif`; ctx.fillText('🌲', (x + .5) * T, (y + .5) * T); }
    if (t.resource) { ctx.font = `${T * .32}px sans-serif`; ctx.fillText(RES[t.resource], (x + .78) * T, (y + .25) * T); }
    if (t.resource === 'mine') { ctx.fillStyle = s.players[t.owner].color; ctx.fillRect(x * T, y * T, T * .16, T); }
  }

  for (const c of s.cities) {
    ctx.fillStyle = c.owner === null ? '#d8d2c4' : s.players[c.owner].color;
    ctx.fillRect(c.x * T + T * .12, c.y * T + T * .12, T * .76, T * .76);
    ctx.fillStyle = c.owner === null ? '#444' : '#fff'; ctx.font = `bold ${T * .17}px sans-serif`;
    ctx.fillText((c.capital ? '★' : '') + 'Lv' + c.level, (c.x + .5) * T, (c.y + .2) * T);
    ctx.fillText(`${c.pop}/${c.level + 1}`, (c.x + .5) * T, (c.y + .34) * T);
  }

  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (const p of ui.moves) ctx.fillRect(p.x * T, p.y * T, T, T);
  ctx.fillStyle = 'rgba(255,0,0,.45)';
  for (const u of ui.targets) ctx.fillRect(u.x * T, u.y * T, T, T);
  ctx.lineWidth = 3; ctx.strokeStyle = '#1fc16b';
  for (const p of ui.harvestable) ctx.strokeRect(p.x * T + 2, p.y * T + 2, T - 4, T - 4);

  for (const u of s.units) {
    const mine = u.owner === s.currentPlayer;
    const done = mine && u.moved && u.attacked, half = mine && u.moved && !u.attacked;
    const cx = (u.x + .5) * T, cy = (u.y + .5) * T;
    ctx.globalAlpha = done ? .5 : 1;   // 已行動：灰色、半透明
    ctx.beginPath(); ctx.arc(cx, cy, T * .28, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#7d8489' : s.players[u.owner].color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = done ? 'rgba(0,0,0,.3)' : half ? '#f2c230' : '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${T * .3}px sans-serif`; ctx.fillText(data.units[u.type].icon, cx, cy);
    ctx.fillStyle = '#000'; ctx.font = `bold ${T * .2}px sans-serif`; ctx.fillText(u.hp, cx, (u.y + .88) * T);
    ctx.globalAlpha = 1;
  }

  const sel = ui.selected && (ui.selected.type === 'unit' ? s.units.find(o => o.id === ui.selected.id)
    : ui.selected.type === 'city' ? s.cities.find(o => o.id === ui.selected.id) : ui.selected);
  if (sel) { ctx.lineWidth = 3; ctx.strokeStyle = '#f2c230'; ctx.strokeRect(sel.x * T + 1.5, sel.y * T + 1.5, T - 3, T - 3); }
}
