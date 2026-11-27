import { newId, makeUnit, cityAt, dist } from './state.js';

export function generateMap(state, data) {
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
