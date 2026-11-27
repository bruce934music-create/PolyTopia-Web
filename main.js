// 主程式：只負責串接各模組。新功能請新增模組，再在這裡呼叫。
import { createState, assignColors, PALETTE } from './modules/state.js';
import { generateMap } from './modules/mapgen.js';
import { applyAction } from './modules/rules.js';
import { aiPlay } from './modules/ai.js';
import { render } from './modules/render.js';
import { bindInput, refreshSelection } from './modules/input.js';
import { updateUI } from './modules/ui.js';

const data = { units: await (await fetch('data/units.json')).json() };
const canvas = document.getElementById('board');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ui = { selected: null, moves: [], targets: [], harvestable: [], msg: '' };
let state, myColor = PALETTE[0];

function newGame() {
  state = createState({ size: 12, players: 2, color: myColor });
  generateMap(state, data);
  ui.selected = null; ui.msg = '';
  redraw();
}

function setColor(c) { myColor = c; assignColors(state, c); redraw(); }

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
    endTurn, newGame, setColor, nextUnit,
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
  ui.selected = null;
  dispatch({ type: 'endTurn' });
  while (state.winner === null && state.players[state.currentPlayer].isAI) {
    for (const a of aiPlay(state, state.currentPlayer, data)) { await sleep(250); dispatch(a); }
    await sleep(300);
    dispatch({ type: 'endTurn' });
  }
}

bindInput(canvas, () => state, ui, dispatch, redraw);
newGame();
