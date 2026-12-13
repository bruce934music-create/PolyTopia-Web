import { newId, makeUnit, cityAt, dist } from './state.js';

const passable = t => t !== 'water' && t !== 'mountain';

// 產生地圖；如果有城市走不到（被山或水圍住）就重新產生。
// 試 100 次仍不行時不默默用壞地圖，改為開鑿路徑保證每座城市可達。
export function generateMap(state, data) {
  for (let tries = 0; tries < 100; tries++) {
    state.map = []; state.cities = []; state.units = []; state.nextId = 1;
    build(state, data);
    if (allReachable(state)) return;
  }
  ensureReachable(state);
}

function build(state, data) {
  const n = state.size, r = Math.random;
  state.map = Array.from({ length: n }, () => Array.from({ length: n }, () => {
    const v = r();
    const terrain = v < .12 ? 'water' : v < .22 ? 'mountain' : v < .45 ? 'forest' : 'grass';
    const resource = terrain === 'grass' && r() < .15 ? 'fruit'
      : terrain === 'forest' && r() < .2 ? 'animal'
      : terrain === 'mountain' && r() < .3 ? 'ore' : null;
    return { terrain, resource };
  }));

  const addCity = (x, y, owner) => state.cities.push({ id: newId(state), owner, x, y, level: 1, pop: 0, range: 1, capital: owner !== null });
  const starts = [[1, 1], [n - 2, n - 2], [n - 2, 1], [1, n - 2]];
  state.players.forEach((p, i) => {
    const [x, y] = starts[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      state.map[y + dy][x + dx] = { terrain: 'grass', resource: null };
    addCity(x, y, p.id);
    state.units.push(makeUnit(state, 'warrior', p.id, x, y, data));
  });

  for (let k = 0, placed = 0; k < 80 && placed < 4; k++) {
    const x = 1 + Math.floor(r() * (n - 2)), y = 1 + Math.floor(r() * (n - 2));
    if (state.map[y][x].terrain !== 'grass' || cityAt(state, x, y)) continue;
    if (state.cities.some(c => dist(c, { x, y }) < 3)) continue;
    addCity(x, y, null); placed++;
  }
}

// 從第一座首都出發做 BFS（8 方向，跟單位移動規則一樣），回傳走得到的格子集合
function reachableFrom(s) {
  const start = s.cities[0], key = p => p.x + ',' + p.y;
  const seen = new Set([key(start)]), queue = [start];
  while (queue.length) {
    const c = queue.pop();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (x < 0 || y < 0 || x >= s.size || y >= s.size || seen.has(k) || !passable(s.map[y][x].terrain)) continue;
      seen.add(k); queue.push({ x, y });
    }
  }
  return seen;
}

function allReachable(s) {
  const seen = reachableFrom(s);
  return s.cities.every(c => seen.has(c.x + ',' + c.y));
}

// 保底修復：對每座走不到的城市，沿 L 形路徑（先橫後直）把山/水開鑿成草地，
// 直到連回首都的連通區。開鑿會清掉該格資源；城市本身的格子不動。
export function ensureReachable(s) {
  const home = s.cities[0];
  for (const c of s.cities) {
    if (reachableFrom(s).has(c.x + ',' + c.y)) continue;
    let { x, y } = c;
    const carve = (cx, cy) => {
      if (!passable(s.map[cy][cx].terrain)) s.map[cy][cx] = { terrain: 'grass', resource: null };
    };
    while (x !== home.x) { x += Math.sign(home.x - x); carve(x, y); }
    while (y !== home.y) { y += Math.sign(home.y - y); carve(x, y); }
  }
  return s;
}
