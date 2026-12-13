// 存檔：自動存在瀏覽器的 localStorage（只在這台電腦、這個瀏覽器有效）；
// 也可以匯出成 .json 檔帶著走，再匯入讀回來。
// 匯入的檔案可能來自別人，所以讀入前做完整驗證：版本、結構、座標、id、顏色、名稱都檢查，
// 不合法一律回傳 null，避免壞存檔讓遊戲當掉或把惡意內容塞進畫面。
const KEY = 'polytopia-web-save', VERSION = 1;

const TERRAINS = new Set(['grass', 'forest', 'mountain', 'water']);
const RESOURCES = new Set([null, 'fruit', 'animal', 'ore', 'mine']);
const UNIT_TYPES = new Set(['warrior', 'archer', 'rider', 'shield']); // 新增單位時記得同步這裡
const DIFFICULTIES = new Set(['easy', 'normal', 'hard']);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

// 檢查讀進來的資料是不是合法的遊戲狀態；不合法回傳 null
function parse(text) {
  const raw = JSON.parse(text);
  if (!isObj(raw) || raw.v !== VERSION) return null; // 版本不符（太舊或太新）不讀
  const s = raw.state;
  if (!isObj(s) || !isInt(s.size, 4, 40)) return null;
  if (!isInt(s.turn, 1, 100000) || !DIFFICULTIES.has(s.difficulty)) return null;
  if (!Array.isArray(s.players) || s.players.length < 2 || s.players.length > 4) return null;
  if (!isInt(s.currentPlayer, 0, s.players.length - 1)) return null;
  if (!(s.winner === null || isInt(s.winner, 0, s.players.length - 1))) return null;
  if (!Array.isArray(s.map) || !Array.isArray(s.cities) || !Array.isArray(s.units)) return null;
  if (s.cities.length > s.size * s.size || s.units.length > s.size * s.size) return null;

  // 玩家：id 唯一、名稱是有限長度字串、顏色是合法 hex、星星是非負整數
  const playerIds = new Set();
  for (const p of s.players) {
    if (!isObj(p) || !isInt(p.id, 0, 99) || playerIds.has(p.id)) return null;
    if (typeof p.name !== 'string' || p.name.length < 1 || p.name.length > 30) return null;
    if (typeof p.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(p.color)) return null;
    if (!isInt(p.stars, 0, 1000000) || typeof p.isAI !== 'boolean') return null;
    playerIds.add(p.id);
  }
  if (s.winner !== null && !playerIds.has(s.winner)) return null;
  const isPlayer = id => playerIds.has(id);
  const inMap = (x, y) => isInt(x, 0, s.size - 1) && isInt(y, 0, s.size - 1);

  // 地圖：尺寸正確、每格地形/資源在白名單內、礦坑擁有者合法
  if (s.map.length !== s.size) return null;
  for (const row of s.map) {
    if (!Array.isArray(row) || row.length !== s.size) return null;
    for (const t of row) {
      if (!isObj(t) || !TERRAINS.has(t.terrain) || !RESOURCES.has(t.resource ?? null)) return null;
      if (t.resource === 'mine' ? !isPlayer(t.owner)
        : t.owner !== undefined && !isPlayer(t.owner)) return null;
    }
  }

  // 城市與單位共用 id 空間（nextId 發號）：全部唯一，且 nextId 要大於現有 id
  const ids = new Set(), cityTiles = new Set(), unitTiles = new Set();
  let maxId = 0;
  const takeId = id => {
    if (!isInt(id, 1, 1000000000) || ids.has(id)) return false;
    ids.add(id); maxId = Math.max(maxId, id); return true;
  };
  for (const c of s.cities) {
    if (!isObj(c) || !takeId(c.id) || !inMap(c.x, c.y)) return null;
    if (!(c.owner === null || isPlayer(c.owner))) return null;
    if (!isInt(c.level, 1, 5) || !isInt(c.pop, 0, 100) || !isInt(c.range, 1, 3)) return null;
    if (typeof c.capital !== 'boolean' || cityTiles.has(c.x + ',' + c.y)) return null;
    cityTiles.add(c.x + ',' + c.y);
  }
  for (const u of s.units) {
    if (!isObj(u) || !takeId(u.id) || !inMap(u.x, u.y)) return null;
    if (!UNIT_TYPES.has(u.type) || !isPlayer(u.owner)) return null;
    if (!isInt(u.hp, 1, 999) || typeof u.moved !== 'boolean' || typeof u.attacked !== 'boolean') return null;
    if (unitTiles.has(u.x + ',' + u.y)) return null;
    unitTiles.add(u.x + ',' + u.y);
  }
  if (!isInt(s.nextId, maxId + 1, 1000000001)) return null;
  return s;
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
