import { calcIncome, cityIncome, HARVEST, canHarvest, EXPAND_COST, MAX_RANGE } from './economy.js';
import { PALETTE } from './state.js';
import { svgIcon } from './sprites.js';

// 開始畫面：選顏色與電腦難度，按開始後鎖定；h = { start, resume(有自動存檔才有), import }
export function renderStart(el, pick, difficulty, h) {
  el.hidden = false;
  el.innerHTML = `<div class="card"><h2>小多邊形戰記</h2><p>選擇你的顏色</p>
    <div>${PALETTE.map(c => `<button class="sw${c === pick.color ? ' on' : ''}" data-color="${c}" style="background:${c}" aria-label="顏色"></button>`).join('')}</div>
    <p>電腦難度</p>
    <div>${Object.entries(difficulty).map(([k, d]) =>
      `<button class="lv${k === pick.level ? ' on' : ''}" data-level="${k}">${svgIcon('star', 14).repeat(d.stars)} ${d.name}</button>`).join('')}</div>
    <p><button id="go" class="go">開始新遊戲</button></p>
    <p>${h.resume ? '<button id="resume">繼續上次遊戲</button>' : ''}<button id="import-start">匯入存檔</button></p>
    <p><small>V303</small></p></div>`;
  const again = () => renderStart(el, pick, difficulty, h);
  el.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { pick.color = b.dataset.color; again(); });
  el.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { pick.level = b.dataset.level; again(); });
  el.querySelector('#go').onclick = () => { el.hidden = true; h.start(); };
  if (h.resume) el.querySelector('#resume').onclick = h.resume;
  el.querySelector('#import-start').onclick = h.import;
}

export function updateUI(s, ui, data, h) {
  const el = document.getElementById('panel');
  const cur = s.players[s.currentPlayer], me = s.players[0], sel = ui.selected;
  const cost = n => `${svgIcon('star', 13)}${n}`;
  let html = `<h2>第 ${s.turn} 回合</h2>
    <p><span class="dot" style="background:${cur.color}"></span> <b>${cur.name}</b></p>
    <p>${svgIcon('star', 20, '#e0a419')} <b>${me.stars}</b>　<small>每回合 +${calcIncome(s, 0)}</small></p><hr>`;

  if (s.winner !== null) html += `<h2>${s.players[s.winner].name}獲勝</h2>`;
  else if (sel && sel.type === 'city') {
    const c = s.cities.find(c => c.id === sel.id);
    const hv = canHarvest(s, c.x, c.y, me.id) && HARVEST[s.map[c.y][c.x].resource];
    const ex = c.range < MAX_RANGE ? EXPAND_COST[c.range] : null;
    const pips = Array.from({ length: c.level + 1 }, (_, i) => `<span class="pip${i < c.pop ? ' on' : ''}"></span>`).join('');
    html += `<p><b>城市 Lv${c.level}</b>　範圍 ${c.range}　<small>收入 +${cityIncome(c)}</small></p><p>${pips}</p>` +
      (hv ? `<button data-harvest-city ${me.stars < hv.cost ? 'disabled' : ''}>採集城內資源 ${cost(hv.cost)}</button>` : '') +
      (ex ? `<button data-expand ${me.stars < ex ? 'disabled' : ''}>擴張 ${cost(ex)}</button>` : '') +
      '<p>' + Object.entries(data.units).map(([k, d]) =>
        `<button data-build="${k}" title="${d.name}" ${me.stars < d.cost ? 'disabled' : ''}>${svgIcon(k, 20)} ${cost(d.cost)}</button>`).join('') +
      '</p><p><small>綠框＝可採集</small></p>';
  } else if (sel && sel.type === 'tile') {
    const hv = HARVEST[s.map[sel.y][sel.x].resource];
    html += `<button data-harvest ${me.stars < hv.cost ? 'disabled' : ''}>${hv.label} ${cost(hv.cost)}</button>`;
  } else if (sel) {
    const u = s.units.find(u => u.id === sel.id), d = data.units[u.type];
    const st = u.moved && u.attacked ? '已行動' : u.moved ? '可攻擊' : '可行動';
    html += `<p>${svgIcon(u.type, 22)} <b>${d.name}</b>　<small>${st}</small></p>
      <div class="bar"><i style="width:${Math.round(u.hp / d.hp * 100)}%"></i></div>
      <p><small>生命 ${u.hp}/${d.hp}　攻 ${d.atk}　防 ${d.def}　移 ${d.move}　射 ${d.range}</small></p>`;
  } else html += '<p><small>點選你的單位或城市</small></p>';

  html += `<p class="msg">${ui.msg}</p><hr>
    <button id="next">下一個單位</button>
    <button id="end" ${cur.isAI || s.winner !== null ? 'disabled' : ''}>結束回合</button>
    <button id="new">新遊戲</button>
    <p><button id="export">匯出存檔</button><button id="import">匯入存檔</button></p>
    <details><summary>規則說明</summary><p>
    水果、鹿：在自己城市範圍內可採集，花 2 星，城市人口 +1，人口滿就升級。城市所在格的資源，從城市面板採集。<br>
    每座城市每回合 +（等級+1）星，Lv1 是 2 星，升級越多收入越高。水晶：花 5 星蓋礦坑，每回合 +2 星。<br>
    佔領最後一座敵方城市就立刻獲勝。<br>
    森林和城市內防禦 +50%，進入森林後本回合不能再走。山和水不能通行。<br>
    亮白框＝可行動，黃框＝已移動可攻擊，灰色＝已行動完。沒行動的單位下回合回血。<br>
    遊戲會自動存在這個瀏覽器裡，重新整理後按「繼續上次遊戲」。要換電腦或備份，請用「匯出存檔」下載 .json 檔。</p></details>`;
  el.innerHTML = html;

  el.querySelectorAll('[data-build]').forEach(b => b.addEventListener('click', () => h.build(sel.id, b.dataset.build)));
  el.querySelectorAll('[data-harvest]').forEach(b => b.addEventListener('click', () => h.harvest(sel.x, sel.y)));
  el.querySelectorAll('[data-harvest-city]').forEach(b => b.addEventListener('click', () => {
    const c = s.cities.find(c => c.id === sel.id); h.harvest(c.x, c.y);
  }));
  el.querySelectorAll('[data-expand]').forEach(b => b.addEventListener('click', () => h.expand(sel.id)));
  el.querySelector('#next').addEventListener('click', h.nextUnit);
  el.querySelector('#end').addEventListener('click', h.endTurn);
  el.querySelector('#new').addEventListener('click', h.newGame);
  el.querySelector('#export').addEventListener('click', h.exportSave);
  el.querySelector('#import').addEventListener('click', h.importSave);
}
