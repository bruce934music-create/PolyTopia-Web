// 向量圖形庫：只負責「怎麼畫」，不碰遊戲規則。要換風格只改這個檔案。
// 單位圖示是 Q 版大頭粗輪廓向量圖（100×100 座標），同時給 Canvas 與側邊欄 SVG 使用。
// 每個圖示由一串形狀組成：[path, fill, strokeWidth?, strokeColor?]，
// fill 用 '__COLOR__' 的部位（披風/羽飾/圍巾/盾徽章/馬鞍）會換成玩家顏色。
const OUTLINE = '#1b2452', SKIN = '#ffe3c2', STEEL = '#c7d2dc', DARK_STEEL = '#46536b',
  GOLD = '#f2c230', GREEN = '#43a047', BROWN = '#9b6a3c', HORSE = '#c98a4b', MANE = '#8a5a2b',
  CREAM = '#f3e5c3', CHEEK = '#f6a08c';

// 星形 path（中心 cx,cy、外半徑 r）
function starD(cx, cy, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * .45 : r, a = -Math.PI / 2 + i * Math.PI / 5;
    d += (i ? 'L' : 'M') + (cx + rad * Math.cos(a)).toFixed(1) + ' ' + (cy + rad * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}
const eye = (cx, cy) => [`M${cx - 3} ${cy}a3 4 0 1 0 6 0a3 4 0 1 0-6 0Z`, OUTLINE, 0];
const cheek = (cx, cy) => [`M${cx - 5} ${cy}a5 3 0 1 0 10 0a5 3 0 1 0-10 0Z`, CHEEK, 0];
const smile = (cx, cy) => [`M${cx - 5} ${cy}Q${cx} ${cy + 5} ${cx + 5} ${cy}`, 'none', 3.5];

export const ICON = {
  star: [[starD(50, 50, 42), GOLD]],
  // 劍士：尖頂稜角頭盔、黃上衣、披風在左後、劍斜放右下不擋臉
  warrior: [
    ['M30 60L10 90L36 85L38 62Z', '__COLOR__'],
    ['M36 62Q50 56 64 62L67 89H33Z', '#f6c945'],
    ['M38 89h10v8H35Z', DARK_STEEL], ['M54 89h10l3 8H54Z', DARK_STEEL],
    ['M29 32h42v14Q71 60 50 61Q29 60 29 46Z', SKIN],
    ['M22 40Q23 13 50 11Q77 13 78 40L64 47L50 38L36 47Z', STEEL],
    ['M50 1L59 25L50 37L41 25Z', '#e8eef3'],
    ['M22 40h11v22l-11-5Z', '#aebfcc'], ['M78 40H67v22l11-5Z', '#aebfcc'],
    eye(41, 50), eye(59, 50), cheek(34, 56), cheek(66, 56), smile(50, 54),
    ['M63 65L94 85L88 94L57 76Z', '#e8eef3'],
    ['M53 61L66 74L60 81L47 68Z', GOLD],
    ['M53 68a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z', SKIN],
  ],
  // 弓箭手：綠兜帽、背箭袋（箭羽露出）、圍巾隨玩家色、弓在右側
  archer: [
    ['M18 50L10 34M24 48L19 31M30 47L28 30', 'none', 4, BROWN],
    ['M6 36L14 28L16 40Z', GOLD], ['M15 33L24 26L24 38Z', GOLD], ['M24 32L33 27L30 39Z', GOLD],
    ['M12 56L31 50L37 80L19 86Z', BROWN],
    ['M50 3Q79 16 77 47Q75 65 62 68H38Q23 64 23 43Q23 15 50 3Z', GREEN],
    ['M35 65h30l5 27H30Z', GREEN],
    ['M31 41Q50 29 69 41Q69 62 50 64Q31 62 31 41Z', SKIN],
    eye(42, 49), eye(58, 49), cheek(36, 55), cheek(64, 55), smile(50, 53),
    ['M33 61Q50 70 67 61L65 72Q50 79 35 72Z', '__COLOR__'],
    ['M44 72l-3 13 9-3 1-9Z', '__COLOR__'], ['M56 72l3 13-9-3-1-9Z', '__COLOR__'],
    ['M79 32Q97 58 79 92', 'none', 6, BROWN],
    ['M79 32L72 62L79 92', 'none', 2, OUTLINE],
  ],
  // 盾牌兵：兩側翼狀稜角頭盔、盾在左側（徽章隨玩家色）、短矛在右
  shield: [
    ['M29 31L5 11L13 46L29 50Z', DARK_STEEL], ['M71 31L95 11L87 46L71 50Z', DARK_STEEL],
    ['M88 48V94', 'none', 5, DARK_STEEL], ['M88 32L95 50H81Z', STEEL],
    ['M37 60h26l4 29H33Z', '#b9c9d6'],
    ['M39 89h9v8H36Z', DARK_STEEL], ['M54 89h9l3 8H54Z', DARK_STEEL],
    ['M33 42h34v9Q67 60 50 60Q33 60 33 51Z', SKIN],
    ['M27 45L31 19L50 11L69 19L73 45L50 56Z', '#5b6d8c'],
    ['M50 3L57 17L50 26L43 17Z', STEEL],
    ['M34 32H66M36 40H64', 'none', 3.5],
    eye(43, 50), eye(57, 50), ['M46 56h8', 'none', 3],
    ['M7 51h27v27Q34 92 20 97Q7 92 7 78Z', '#33415e'],
    [starD(20, 70, 10), '__COLOR__', 2.5],
  ],
  // 騎士（騎兵）：人佔比大、馬小隻修長朝右、羽飾與披風隨玩家色、長槍在前
  rider: [
    ['M44 47Q20 40 7 51Q21 57 16 67Q33 67 45 59Z', '__COLOR__'],
    ['M49 15Q31 1 7 7Q23 13 11 22Q31 24 43 31Q40 22 49 15Z', '__COLOR__'],
    ['M21 73Q5 70 3 84Q14 87 23 81Z', MANE],
    ['M27 85L13 94L17 99L33 90Z', HORSE], ['M72 85L88 91L86 97L68 91Z', HORSE],
    ['M17 79Q29 68 52 69Q74 69 83 78L78 89Q49 95 23 89Z', HORSE],
    ['M71 73L87 57L96 63L84 79Z', HORSE],
    ['M85 57L89 47L94 57Z', HORSE],
    ['M68 71Q77 53 88 54Q79 63 77 77Z', MANE],
    eye(88, 66),
    ['M39 69h22l-2 11H41Z', '__COLOR__'],
    ['M49 67L61 80L55 85L43 74Z', DARK_STEEL],
    ['M39 45Q51 40 61 47L63 71H41Z', DARK_STEEL],
    ['M35 27h31v12Q66 48 50 49Q35 48 35 39Z', SKIN],
    ['M31 30Q33 11 51 10Q69 11 69 30L59 35L50 28L41 35Z', DARK_STEEL],
    ['M40 20v8M48 18v9M56 19v8', 'none', 3.5],
    eye(44, 39), eye(57, 39), smile(50, 43),
    ['M79 18V74', 'none', 4.5, DARK_STEEL], ['M79 3L85 19H73Z', STEEL],
    ['M58 54L79 60', 'none', 6, DARK_STEEL],
  ],
};
let PATHS = null; // 延遲建立，Node 環境（測試）沒有 Path2D 也能 import 本模組
const paths = () => PATHS ??= Object.fromEntries(Object.entries(ICON).map(([k, shapes]) =>
  [k, shapes.map(([d]) => new Path2D(d))]));

// 側邊欄用 SVG；color 是玩家顏色（星星則是星星顏色）
export function svgIcon(name, size = 18, color = 'currentColor') {
  const faction = color === 'currentColor' ? '#d9482b' : color;
  const body = ICON[name].map(([d, fill, w = 5, stroke = OUTLINE]) => {
    const f = name === 'star' && color !== 'currentColor' ? color
      : fill === '__COLOR__' ? faction : fill;
    return `<path d="${d}" fill="${f}" stroke="${w ? stroke : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="vertical-align:middle">${body}</svg>`;
}

// Canvas 用；color 是玩家顏色（星星則是星星顏色）
export function drawIcon(ctx, name, cx, cy, size, color) {
  ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ICON[name].forEach(([d, fill, w = 5, stroke = OUTLINE], i) => {
    ctx.fillStyle = name === 'star' ? color : fill === '__COLOR__' ? color : fill;
    if (fill !== 'none') ctx.fill(paths()[name][i]);
    if (w) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(paths()[name][i]); }
  });
  ctx.restore();
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), c = k => Math.max(0, Math.min(255, Math.round(((n >> k) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};
const hash = (x, y, k = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const tri = (ctx, a, b, c, d, e, f, fill) => {
  ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
};

const BASE = { grass: '#8fd16a', forest: '#76bd5a', mountain: '#a9b8ad', water: '#59b4e8' };

// 低多邊形地形：每格切成兩個三角形，明暗略有不同
export function drawTerrain(ctx, x, y, T, kind) {
  const px = x * T, py = y * T, b = BASE[kind];
  tri(ctx, px, py, px + T, py, px, py + T, shade(b, .96 + hash(x, y) * .1));
  tri(ctx, px + T, py, px + T, py + T, px, py + T, shade(b, .92 + hash(x, y, 1) * .1));
  if (kind === 'water') {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath(); ctx.arc(px + T * (.3 + hash(x, y, k + 2) * .4), py + T * (.35 + k * .3), T * .1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  } else if (kind === 'forest') {
    for (const [ox, oy, sz] of [[.3, .85, .7], [.68, .78, .6]]) {
      const cx = px + ox * T, by = py + oy * T, s = T * sz;
      ctx.fillStyle = '#7a5230'; ctx.fillRect(cx - s * .06, by - s * .2, s * .12, s * .2);
      tri(ctx, cx - s * .3, by - s * .15, cx + s * .3, by - s * .15, cx, by - s * .6, '#2f7d3a');
      tri(ctx, cx - s * .24, by - s * .4, cx + s * .24, by - s * .4, cx, by - s * .85, '#3d9a49');
    }
  } else if (kind === 'mountain') {
    tri(ctx, px + T * .05, py + T * .88, px + T * .58, py + T * .88, px + T * .31, py + T * .22, '#8a979e');
    tri(ctx, px + T * .31, py + T * .22, px + T * .58, py + T * .88, px + T * .31, py + T * .88, '#6e7b82');
    tri(ctx, px + T * .4, py + T * .88, px + T * .95, py + T * .88, px + T * .68, py + T * .42, '#9aa6ac');
    tri(ctx, px + T * .31, py + T * .22, px + T * .23, py + T * .38, px + T * .39, py + T * .38, '#fff');
  }
}

// 資源：自己畫的圖形（不用 emoji，各裝置長得一樣）
export function drawResource(ctx, type, cx, cy, s) {
  if (type === 'fruit') {
    ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(cx, cy, s * .3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(cx - s * .1, cy - s * .1, s * .07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f9e44'; ctx.beginPath(); ctx.ellipse(cx + s * .12, cy - s * .32, s * .14, s * .07, -.6, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'animal') {
    ctx.fillStyle = '#9b6a3c';
    ctx.beginPath(); ctx.ellipse(cx - s * .05, cy + s * .05, s * .3, s * .16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * .28, cy - s * .12, s * .12, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - s * .22, cy + s * .1, s * .06, s * .25); ctx.fillRect(cx + s * .06, cy + s * .1, s * .06, s * .25);
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(cx + s * .26, cy - s * .22); ctx.lineTo(cx + s * .2, cy - s * .42); ctx.moveTo(cx + s * .32, cy - s * .22); ctx.lineTo(cx + s * .4, cy - s * .4); ctx.stroke();
  } else if (type === 'ore') {
    tri(ctx, cx, cy - s * .4, cx - s * .26, cy + s * .08, cx + s * .26, cy + s * .08, '#5ee3f2');
    tri(ctx, cx - s * .26, cy + s * .08, cx + s * .26, cy + s * .08, cx, cy + s * .36, '#2bb0cc');
  } else if (type === 'mine') {
    tri(ctx, cx - s * .38, cy + s * .32, cx + s * .38, cy + s * .32, cx, cy - s * .2, '#6c757a');
    tri(ctx, cx - s * .13, cy + s * .32, cx + s * .13, cy + s * .32, cx, cy + s * .05, '#22282b');
    ctx.strokeStyle = '#d9b36c'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(cx + s * .1, cy - s * .38); ctx.lineTo(cx + s * .38, cy - s * .1); ctx.stroke();
  }
}

// Q 版城堡：等級越高塔越多、越高（Lv1 單塔、Lv2 主塔+小塔、Lv3 雙塔、Lv4 雙塔加高、
// Lv5 三塔主塔最高）。屋頂/旗幟用擁有者顏色（中立城市由 render 傳灰色）；
// 上方圓點表示人口進度，左下金星星表示首都。
const TOWERS = {
  1: [[0, .34, .52]],
  2: [[-.17, .32, .60], [.22, .24, .38]],
  3: [[-.27, .30, .56], [.27, .30, .56]],
  4: [[-.27, .30, .66], [.27, .30, .66]],
  5: [[-.33, .25, .46], [.33, .25, .46], [0, .34, .72]],
};
export function drawCity(ctx, x, y, T, { color, level, pop, capital }) {
  const cx = (x + .5) * T, base = (y + .94) * T, lw = Math.max(2, T * .045);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const box = (bx, by, bw, bh, fill) => {
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, T * .04);
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw; ctx.stroke();
  };
  // 塔（先畫，城牆蓋住塔腳）
  for (const [dx, w, h] of TOWERS[level] || TOWERS[1]) {
    const tx = cx + dx * T, tw = w * T, top = base - h * T;
    box(tx - tw / 2, top + T * .16, tw, h * T - T * .16, CREAM);
    tri(ctx, tx - tw * .62, top + T * .18, tx + tw * .62, top + T * .18, tx, top - T * .04, color);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(tx - tw * .62, top + T * .18); ctx.lineTo(tx, top - T * .04);
    ctx.lineTo(tx + tw * .62, top + T * .18); ctx.stroke();
    // 旗桿與旗幟
    ctx.beginPath(); ctx.moveTo(tx, top - T * .04); ctx.lineTo(tx, top - T * .17); ctx.stroke();
    tri(ctx, tx, top - T * .17, tx + T * .13, top - T * .135, tx, top - T * .10, color);
    // 圓窗
    ctx.beginPath(); ctx.arc(tx, top + T * .30, T * .035, 0, Math.PI * 2);
    ctx.fillStyle = OUTLINE; ctx.fill();
  }
  // 城牆與城門
  const ww = T * (.66 + level * .06), wh = T * .34;
  box(cx - ww / 2, base - wh, ww, wh, CREAM);
  ctx.beginPath();
  ctx.moveTo(cx - T * .09, base); ctx.lineTo(cx - T * .09, base - T * .16);
  ctx.arc(cx, base - T * .16, T * .09, Math.PI, 0); ctx.lineTo(cx + T * .09, base);
  ctx.closePath(); ctx.fillStyle = OUTLINE; ctx.fill();
  drawIcon(ctx, 'star', cx, base - wh + T * .09, T * .15, GOLD);
  // 人口進度圓點（格子上緣）
  const need = level + 1, r = T * .038, x0 = cx - (need - 1) * r * 1.5;
  for (let i = 0; i < need; i++) {
    ctx.beginPath(); ctx.arc(x0 + i * r * 3, (y + .055) * T, r, 0, Math.PI * 2);
    ctx.fillStyle = i < pop ? GOLD : 'rgba(255,255,255,.75)'; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (capital) drawIcon(ctx, 'star', (x + .17) * T, (y + .86) * T, T * .20, GOLD);
}
