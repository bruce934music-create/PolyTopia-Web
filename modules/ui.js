import { calcIncome, HARVEST, canHarvest, EXPAND_COST, MAX_RANGE } from './economy.js';
import { PALETTE } from './state.js';

export function updateUI(s, ui, data, h) {
  const el = document.getElementById('panel');
  const cur = s.players[s.currentPlayer], me = s.players[0], sel = ui.selected;
  let html = `<h2>第 ${s.turn} 回合</h2>
    <p><b style="color:${cur.color}">${cur.name}</b> ${s.winner === null ? '行動中' : ''}</p>
    <p>星星：${me.stars}（每回合 +${calcIncome(s, 0)}）</p>
    <p>我的顏色：${PALETTE.map(c => `<button class="sw${c === me.color ? ' on' : ''}" data-color="${c}" style="background:${c}" aria-label="選擇顏色"></button>`).join('')}</p><hr>`;

  if (s.winner !== null) html += `<h2>${s.players[s.winner].name}獲勝</h2>`;
  else if (sel && sel.type === 'city') {
    const c = s.cities.find(c => c.id === sel.id);
    const hv = canHarvest(s, c.x, c.y, me.id) && HARVEST[s.map[c.y][c.x].resource];
    const ex = c.range < MAX_RANGE ? EXPAND_COST[c.range] : null;
    html += `<p><b>城市</b> Lv${c.level}　人口 ${c.pop}/${c.level + 1}　範圍 ${c.range}</p>` +
      (hv ? `<button data-harvest-city ${me.stars < hv.cost ? 'disabled' : ''}>採集城內資源（${hv.cost} 星）</button>` : '') +
      (ex ? `<button data-expand ${me.stars < ex ? 'disabled' : ''}>擴張範圍（${ex} 星）</button>` : '<p>範圍已達最大</p>') +
      '<p>訓練單位：</p>' +
      Object.entries(data.units).map(([k, d]) =>
        `<button data-build="${k}" ${me.stars < d.cost ? 'disabled' : ''}>${d.name}（${d.cost} 星）</button>`).join('') +
      '<p>綠框是可採集的資源，點它來採集。</p>';
  } else if (sel && sel.type === 'tile') {
    const hv = HARVEST[s.map[sel.y][sel.x].resource];
    html += `<button data-harvest="1" ${me.stars < hv.cost ? 'disabled' : ''}>${hv.label}（${hv.cost} 星）</button>`;
  } else if (sel) {
    const u = s.units.find(u => u.id === sel.id), d = data.units[u.type];
    const st = u.moved && u.attacked ? '已行動' : u.moved ? '已移動，可攻擊' : '可行動';
    html += `<p><b>${d.name}</b>（${st}）<br>生命 ${u.hp}/${d.hp}　攻 ${d.atk}　防 ${d.def}<br>移動 ${d.move}　射程 ${d.range}</p>`;
  } else html += '<p>點選你的單位或城市。佔領灰色村莊可增加收入。</p>';

  html += `<p class="msg">${ui.msg}</p><hr>
    <button id="next">下一個單位</button>
    <button id="end" ${cur.isAI || s.winner !== null ? 'disabled' : ''}>結束回合</button>
    <button id="new">新遊戲</button>
    <details><summary>規則說明</summary><p>
    🍎🦌 在自己城市範圍內可採集（一開始是周圍一格，可花星星擴張）：花 2 星，城市人口 +1，人口達「等級+1」就升級。城市所在格的資源，從城市面板採集。<br>
    每座城市每回合 +2 星。<br>
    💎 花 5 星蓋礦坑，每回合 +2 星。<br>
    🌲 森林：防禦 +50%，進入後本回合不能再走。城市內防禦也 +50%。<br>
    ⛰️ 山和水不能通行。單位不能穿越其他單位。<br>
    單位亮白框＝可行動，黃框＝已移動但可攻擊，灰色＝已行動完。沒行動的單位下回合回血（城市內 +4，其他 +2）。</p></details>`;
  el.innerHTML = html;

  el.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => h.setColor(b.dataset.color)));
  el.querySelectorAll('[data-build]').forEach(b => b.addEventListener('click', () => h.build(sel.id, b.dataset.build)));
  el.querySelectorAll('[data-harvest]').forEach(b => b.addEventListener('click', () => h.harvest(sel.x, sel.y)));
  el.querySelectorAll('[data-harvest-city]').forEach(b => b.addEventListener('click', () => {
    const c = s.cities.find(c => c.id === sel.id); h.harvest(c.x, c.y);
  }));
  el.querySelectorAll('[data-expand]').forEach(b => b.addEventListener('click', () => h.expand(sel.id)));
  el.querySelector('#next').addEventListener('click', h.nextUnit);
  el.querySelector('#end').addEventListener('click', h.endTurn);
  el.querySelector('#new').addEventListener('click', h.newGame);
}
