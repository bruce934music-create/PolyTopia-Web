// 存檔：自動存在瀏覽器的 localStorage（只在這台電腦、這個瀏覽器有效）；
// 也可以匯出成 .json 檔帶著走，再匯入讀回來。
const KEY = 'polytopia-web-save', VERSION = 1;

// 檢查讀進來的資料是不是合法的遊戲狀態；不合法回傳 null
function parse(text) {
  const s = JSON.parse(text)?.state;
  const ok = s && Array.isArray(s.map) && Array.isArray(s.units) && Array.isArray(s.cities) &&
    Array.isArray(s.players) && s.players[s.currentPlayer] && Number.isInteger(s.size);
  return ok ? s : null;
}

export function saveGame(state) {
  try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, state })); } catch { /* 無痕模式等情況存不了，略過 */ }
}
export function loadGame() {
  try { return parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* 略過 */ }
}

// 匯出：下載一個 .json 檔
export function exportGame(state) {
  const blob = new Blob([JSON.stringify({ v: VERSION, state })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `小多邊形戰記-第${state.turn}回合.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 匯入：讓使用者選檔案，回傳 Promise<state | null>
export function importGame() {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = async () => {
      try { resolve(parse(await input.files[0].text())); } catch { resolve(null); }
    };
    input.click();
  });
}
