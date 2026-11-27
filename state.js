// 遊戲狀態規格（所有模組共用）：
// { turn, currentPlayer, size, nextId, winner, difficulty('easy|normal|hard'),
//   map[y][x]: { terrain:'grass|forest|mountain|water', resource:null|'fruit'|'animal'|'ore'|'mine', owner?(礦坑擁有者) },
//   players: [{ id, name, color, stars, isAI }],
//   cities:  [{ id, owner|null, x, y, level, pop, range, capital }],
//   units:   [{ id, type, owner, x, y, hp, moved, attacked }] }
export const PALETTE = ['#d9482b', '#2f6fd1', '#e0a419', '#7a3fb0', '#1f9d8a', '#e25aa5'];

// 玩家 0 用自選顏色，其他玩家依序取調色盤中不重複的顏色
export function assignColors(s, mine = PALETTE[0]) {
  const rest = PALETTE.filter(c => c !== mine);
  s.players.forEach((p, i) => { p.color = i === 0 ? mine : rest[i - 1]; });
}

export function createState({ size = 12, players = 2, color, difficulty = 'normal' } = {}) {
  const s = {
    turn: 1, currentPlayer: 0, size, nextId: 1, winner: null, difficulty,
    map: [], cities: [], units: [],
    players: Array.from({ length: players }, (_, i) => ({
      id: i, name: i === 0 ? '玩家' : `電腦${i}`, color: PALETTE[i], stars: 5, isAI: i > 0,
    })),
  };
  assignColors(s, color);
  return s;
}
export const newId = s => s.nextId++;
export const unitAt = (s, x, y) => s.units.find(u => u.x === x && u.y === y);
export const cityAt = (s, x, y) => s.cities.find(c => c.x === x && c.y === y);
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const makeUnit = (s, type, owner, x, y, data) =>
  ({ id: newId(s), type, owner, x, y, hp: data.units[type].hp, moved: false, attacked: false });
