import { calcIncome, cityIncome, HARVEST, canHarvest, EXPAND_COST, MAX_RANGE, unitCap, unitCount } from './economy.js';
import { PALETTE } from './state.js';
import { svgIcon } from './sprites.js';

// 玩家名稱/訊息可能來自匯入的存檔，塞進 innerHTML 前先跳脫，避免注入
const esc = v => String(v).replace(/[&<>"']/g,
  ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// 開始畫面：選顏色與電腦難度，按開始後鎖定；h = { start, resume(有自動存檔才有), import }
export function renderStart(el, pick, difficulty, h) {
  el.hidden = false;
  el.innerHTML = `<div class="card"><h2>小多邊形戰記</h2><p>選擇你的顏色</p>
    <div>${PALETTE.map(c => `<button class="sw${c === pick.color ? ' on' : ''}" data-color="${c}" style="background:${c}" aria-label="顏色"></button>`).join('')}</div>
    <p>電腦難度</p>
    <div>${Object.entries(difficulty).map(([k, d]) =>
      `<button class="lv${k === pick.level ? ' on' : ''}" data-level="${k}">${svgIcon('star', 14).repeat(d.stars)} ${esc(d.name)}</button>`).join('')}</div>
    <p><button id="go" class="go">開始新遊戲</button></p>
    <p>${h.resume ? '<button id="resume">繼續上次遊戲</button>' : ''}<button id="import-start">匯入存檔</button></p>
    <p><small>V305</small></p></div>`;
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
  const units = unitCount(s, me.id), cap = unitCap(s, me.id), atCap = units >= cap;
  let html = `<h2>第 ${s.turn} 回合</h2>
    <p><span class="dot" style="background:${cur.color}"></span> <b>${esc(cur.name)}</b></p>
    <p>${svgIcon('star', 20, '#e0a419')} <b>${me.stars}</b>　<small>每回合 +${calcIncome(s, 0)}</small></p>
    <p><small>單位 ${units}/${cap}${atCap ? '（已達上限）' : ''}</small></p><hr>`;

  if (s.winner !== null) html += `<h2>${esc(s.players[s.winner].name)}獲勝</h2>`;
  else if (sel && sel.type === 'city') {
    const c = s.cities.find(c => c.id === sel.id);
    if (c.owner !== me.id) { // 中立/敵方城市：只顯示基本資訊，不能操作
      const owner = c.owner === null ? '中立' : esc(s.players[c.owner].name);
      html += `<p><b>${c.owner === null ? '中立城市' : '敵方城市'} Lv${c.level}</b></p>
        <p><small>擁有者：${owner}　範圍 ${c.range}　收入 +${cityIncome(c)}</small></p>
        <p><small>移動單位到城市上即可佔領</small></p>`;
    } else {
      const hv = canHarvest(s, c.x, c.y, me.id) && HARVEST[s.map[c.y][c.x].resource];
      const ex = c.range < MAX_RANGE ? EXPAND_COST[c.range] : null;
      const pips = Array.from({ length: c.level + 1 }, (_, i) => `<span class="pip${i < c.pop ? ' on' : ''}"></span>`).join('');
      html += `<p><b>城市 Lv${c.level}</b>　範圍 ${c.range}　<small>收入 +${cityIncome(c)}</small></p><p>${pips}</p>` +
        (hv ? `<button data-harvest-city ${me.stars < hv.cost ? 'disabled' : ''}>${hv.label} ${cost(hv.cost)}</button>` : '') +
        (ex ? `<button data-expand ${me.stars < ex ? 'disabled' : ''}>擴張 ${cost(ex)}</button>` : '') +
        '<p>' + Object.entries(data.units).map(([k, d]) =>
          `<button data-build="${k}" title="${esc(d.name)}${atCap ? '（已達單位上限）' : ''}" ${me.stars < d.cost || atCap ? 'disabled' : ''}>${svgIcon(k, 26, me.color)} ${cost(d.cost)}</button>`).join('') +
        '</p><p><small>綠框＝可採集（含奪回敵方礦坑）</small></p>';
    }
  } else if (sel && sel.type === 'tile') {
    const hv = HARVEST[s.map[sel.y][sel.x].resource];
    html += `<button data-harvest ${me.stars < hv.cost ? 'disabled' : ''}>${hv.label} ${cost(hv.cost)}</button>`;
  } else if (sel) {
    const u = s.units.find(u => u.id === sel.id), d = data.units[u.type];
    const st = u.moved && u.attacked ? '已行動' : u.moved ? '可攻擊' : '可行動';
    html += `<p>${svgIcon(u.type, 30, s.players[u.owner].color)} <b>${esc(d.name)}</b>　<small>${st}</small></p>
      <div class="bar"><i style="width:${Math.round(u.hp / d.hp * 100)}%"></i></div>
      <p><small>生命 ${u.hp}/${d.hp}　攻 ${d.atk}　防 ${d.def}　移 ${d.move}　射 ${d.range}</small></p>`;
  } else html += '<p><small>點選你的單位或城市</small></p>';

  html += `<p class="msg">${esc(ui.msg)}</p><hr>
    <button id="next" ${cur.isAI || s.winner !== null ? 'disabled' : ''}>下一個單位</button>
    <button id="end" ${cur.isAI || s.winner !== null ? 'disabled' : ''}>結束回合</button>
    <button id="new">新遊戲</button>
    <p><button id="export">匯出存檔</button><button id="import">匯入存檔</button></p>
    <details><summary>規則說明</summary><p>
    水果、鹿：在自己城市範圍內可採集，花 2 星，最近的未滿級城市人口 +1，人口滿就升級。城市所在格的資源，從城市面板採集。<br>
    每座城市每回合 +（等級+1）星，Lv1 是 2 星，升級越多收入越高；第一輪雙方都不領收入，第二輪起才領。水晶：花 5 星蓋礦坑，每回合 +2 星（要有自己的城市範圍覆蓋才領得到）。<br>
    佔領城市時，城市範圍內的礦坑會一併歸你；敵方礦坑落在你的城市範圍內時，花 5 星可以奪回。<br>
    單位上限 = 4 + 你所有城市（等級+2）之和，升級或佔領城市可提高上限。盾牌兵血厚防高但攻擊低，適合守城。<br>
    佔領最後一座敵方城市就立刻獲勝。<br>
    森林和城市內防禦 +50%，進入森林後本回合不能再走。山和水不能通行。<br>
    亮白框＝可行動，黃框＝已移動可攻擊，灰色＝已行動完。沒行動的單位下回合回血。按 Esc 取消選取。<br>
    遊戲會自動存在這個瀏覽器裡，重新整理後按「繼續上次遊戲」。要換電腦或備份，請用「匯出存檔」下載 .json 檔。<br><br>
    <b>工程師測試碼</b>（開發測試用）：在遊戲畫面直接用鍵盤輸入，不用點輸入框，空格可以省略。單位會生成在首都附近，可立即行動，不受單位上限限制。<br>
    <code>SHOW ME SWORD</code>：劍士<br>
    <code>SHOW ME ARCHER</code>：弓箭手<br>
    <code>SHOW ME RIDER</code>：騎士<br>
    <code>SHOW ME SHIELD</code>：盾牌兵</p></details>`;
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
