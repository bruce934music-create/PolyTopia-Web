// 主程式：只負責串接各模組。新功能請新增模組，再在這裡呼叫。
import { createState, PALETTE } from './modules/state.js';
import { generateMap } from './modules/mapgen.js';
import { applyAction } from './modules/rules.js';
import { aiPlay } from './modules/ai.js';
import { render } from './modules/render.js';
import { bindInput, refreshSelection } from './modules/input.js';
import { updateUI, renderStart } from './modules/ui.js';
import { bindCheat, giveUnit } from './modules/cheat.js';

const load = async f => (await fetch(f)).json();
const data = { units: await load('data/units.json'), difficulty: await load('data/difficulty.json') };
const canvas = document.getElementById('board');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ui = { selected: null, moves: [], targets: [], harvestable: [], msg: '' };
const pick = { color: PALETTE[0], level: 'normal' };   // 開始畫面的選擇
let state, session = 0;

function newGame() { renderStart(document.getElementById('start'), pick, data.difficulty, startGame); }

function startGame() {
  session++;
  state = createState({ size: 12, players: 2, color: pick.color, difficulty: pick.level });
  generateMap(state, data);
  ui.selected = null; ui.msg = '';
  redraw();
}

function nextUnit() { // 跳到下一個還沒行動完的單位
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
    endTurn, newGame, nextUnit,
  });
}

function dispatch(action) {
  const r = applyAction(state, action, data);
  if (r.error) ui.msg = r.error; else { state = r.state; ui.msg = ''; }
  redraw();
}

async function endTurn() {
  if (state.units.some(u => u.owner === state.currentPlayer && !u.moved) &&
      !confirm('還有單位尚未移動，確定結束回合？')) return;
  const sid = session;
  ui.selected = null;
  dispatch({ type: 'endTurn' });
  while (sid === session && state.winner === null && state.players[state.currentPlayer].isAI) {
    for (const a of aiPlay(state, state.currentPlayer, data)) { await sleep(250); if (sid !== session) return; dispatch(a); }
    await sleep(300);
    if (sid !== session) return;
    dispatch({ type: 'endTurn' });
  }
}

bindInput(canvas, () => state, ui, dispatch, redraw);
bindCheat(type => {   // 工程模式：SHOW ME RIDER / SWORD / ARCHER
  if (!state || state.winner !== null || state.players[state.currentPlayer].isAI) return;
  const s = giveUnit(state, type, data);
  if (s) { state = s; ui.msg = `工程模式：+1 ${data.units[type].name}`; redraw(); }
});
newGame();
