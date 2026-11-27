// 工程模式（測試用）：在遊戲畫面直接打字，不用點輸入框。不要時刪掉這個檔案和 main.js 裡的 bindCheat 即可。
import { makeUnit, unitAt } from './state.js';

const CODES = { SHOWMERIDER: 'rider', SHOWMESWORD: 'warrior', SHOWMEARCHER: 'archer' };

export function bindCheat(onCode) {
  let buf = '';
  addEventListener('keydown', e => {
    if (e.key.length !== 1 || !/[a-z]/i.test(e.key)) return;   // 只記字母，空格忽略
    buf = (buf + e.key.toUpperCase()).slice(-12);
    for (const [code, type] of Object.entries(CODES)) if (buf.endsWith(code)) { buf = ''; onCode(type); }
  });
}

// 在玩家首都（被佔就找附近空格）多一隻可立即行動的單位；回傳新 state
export function giveUnit(state, type, data) {
  const s = structuredClone(state);
  const cap = s.cities.find(c => c.owner === 0 && c.capital) || s.cities.find(c => c.owner === 0);
  if (!cap) return null;
  for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cap.x + dx, y = cap.y + dy, t = s.map[y]?.[x];
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !t || t.terrain === 'water' || t.terrain === 'mountain' || unitAt(s, x, y)) continue;
    s.units.push(makeUnit(s, type, 0, x, y, data));
    return s;
  }
  return null;
}
