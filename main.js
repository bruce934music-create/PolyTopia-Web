// 主程式：只負責串接各模組。新功能請新增模組，再在這裡呼叫。
import { createState, PALETTE } from './modules/state.js';
import { generateMap } from './modules/mapgen.js';
import { applyAction } from './modules/rules.js';
import { aiPlay } from './modules/ai.js';
import { render } from './modules/render.js';
import { bindInput, refreshSelection } from './modules/input.js';
import { updateUI, renderStart } from './modules/ui.js?v=20261214-help';
import { bindCheat, giveUnit } from './modules/cheat.js';
import { saveGame, loadGame, clearSave, exportGame, importGame } from './modules/save.js';

const canvas = document.getElementById('board');
const startEl = document.getElementById('start');
const load = async f => {
  const r = await fetch(f);
  if (!r.ok) throw new Error(`${f} 載入失敗（HTTP ${r.status}）`);
  return r.json();
};
let data;
try {
  data = { units: await load('data/units.json'), difficulty: await load('data/difficulty.json') };
} catch (e) { // 資料讀不到就顯示錯誤，不要整頁空白（常見原因：直接雙擊 index.html）
  console.error(e);
  startEl.innerHTML = '<div class="card"><h2>遊戲資料載入失敗</h2>' +
    '<p>讀不到 data/ 裡的設定檔。請透過網頁伺服器開啟（例如在專案資料夾執行 ' +
    '<code>python -m http.server 8000</code> 後開 http://localhost:8000），' +
    '不要直接雙擊 index.html。</p><p><button class="go" onclick="location.reload()">重新載入</button></p></div>';
  throw e;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ui = { selected: null, moves: [], targets: [], harvestable: [], msg: '' };
const pick = { color: PALETTE[0], level: 'normal' };   // 開始畫面的選擇
let state, session = 0;

function newGame() {
  const saved = loadGame();
  renderStart(startEl, pick, data.difficulty, {
    start: startGame,
    resume: saved && (() => loadState(saved)),
    import: importFile,
  });
}

function startGame() {
  session++;
  state = createState({ size: 12, players: 2, color: pick.color, difficulty: pick.level });
  generateMap(state, data);
  begin();
}

// 讀入存檔（自動存檔或匯入的檔案）
function loadState(s) {
  session++;
  state = s;
  pick.color = s.players[0].color; pick.level = s.difficulty;
  startEl.hidden = true;
  begin();
  runAI();   // 萬一存檔時剛好輪到電腦，就讓電腦接著下
}

async function importFile() {
  const s = await importGame();
  if (s) loadState(s); else alert('無法讀取這個存檔檔案');
}

function begin() {
  ui.selected = null; ui.msg = '';
  persist();
  redraw();
}

// 自動存檔：只在輪到玩家時存；遊戲結束就清掉
function persist() {
  if (state.winner !== null) clearSave();
  else if (!state.players[state.currentPlayer].isAI) saveGame(state);
}

function nextUnit() { // 跳到下一個還沒行動完的單位（AI 回合不動作）
  if (state.players[state.currentPlayer].isAI) return;
  const list = state.units.filter(u => u.owner === state.currentPlayer && !(u.moved && u.attacked));
  if (!list.length) { ui.msg = '所有單位都已行動'; return redraw(); }
  const i = list.findIndex(u => ui.selected && ui.selected.type === 'unit' && u.id === ui.selected.id);
  ui.selected = { type: 'unit', id: list[(i + 1) % list.length].id };
  redraw();
}

function redraw() {
  refreshSelection(state, ui, data);
  render(canvas, state, ui, data);
  updateUI(state, ui, data, {
    build: (cityId, item) => dispatch({ type: 'build', cityId, item }),
    harvest: (x, y) => dispatch({ type: 'harvest', x, y }),
    expand: cityId => dispatch({ type: 'expand', cityId }),
    exportSave: () => exportGame(state),
    importSave: importFile,
    endTurn, newGame, nextUnit,
  });
}

function dispatch(action) {
  const r = applyAction(state, action, data);
  if (r.error) ui.msg = r.error; else { state = r.state; ui.msg = ''; persist(); }
  redraw();
}

async function endTurn() {
  if (state.units.some(u => u.owner === state.currentPlayer && !u.moved) &&
      !confirm('還有單位尚未移動，確定結束回合？')) return;
  ui.selected = null;
  dispatch({ type: 'endTurn' });
  runAI();
}

// 電腦連續行動，直到輪回玩家或分出勝負
async function runAI() {
  const sid = session;
  while (sid === session && state.winner === null && state.players[state.currentPlayer].isAI) {
    for (const a of aiPlay(state, state.currentPlayer, data)) {
      await sleep(250);
      if (sid !== session || state.winner !== null) return;
      dispatch(a);
    }
    await sleep(300);
    if (sid !== session || state.winner !== null) return;
    dispatch({ type: 'endTurn' });
  }
}

bindInput(canvas, () => state, ui, dispatch, redraw);
bindCheat(type => {   // 工程師測試碼：SHOW ME RIDER / SWORD / ARCHER / SHIELD（開發測試用，保留）
  if (!state || state.winner !== null || state.players[state.currentPlayer].isAI) return;
  const s = giveUnit(state, type, data);
  if (s) { state = s; ui.msg = `工程師測試碼：+1 ${data.units[type].name}`; persist(); redraw(); }
});
newGame();
