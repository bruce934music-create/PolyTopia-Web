// 向量圖形庫：只負責「怎麼畫」，不碰遊戲規則。要換風格只改這個檔案。
// 圖示用 24×24 的 SVG 路徑，同時給 Canvas 與側邊欄使用。
export const ICON = {
  star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  warrior: 'M12 2L14.2 4.4V15H9.8V4.4Z M6 15H18V17.4H6Z M10.8 17.4H13.2V21H10.8Z M10.2 21H13.8V22.6H10.2Z',
  archer: 'M7 3C18 6 18 18 7 21C13 17 13 7 7 3Z M6.6 3H7.6V21H6.6Z M7 11.4H20V12.6H7Z M20 9.5L23.5 12L20 14.5Z',
  rider: 'M6 22L8.5 13.5C6.5 11.5 7 8 10 5.5L12.5 2L14 5C18.5 5.5 21 9 20.5 13L17 13.5L15.5 11.5L13 14L14.5 22Z',
};
const PATHS = Object.fromEntries(Object.entries(ICON).map(([k, d]) => [k, new Path2D(d)]));

export const svgIcon = (name, size = 18, color = 'currentColor') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" style="vertical-align:middle"><path d="${ICON[name]}"/></svg>`;

export function drawIcon(ctx, name, cx, cy, size, color) {
  ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color; ctx.fill(PATHS[name]); ctx.restore();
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

// 城市：房子加旗子，等級越高房子越高，上方圓點表示人口
export function drawCity(ctx, x, y, T, { color, level, pop, capital }) {
  const cx = (x + .5) * T, base = (y + .88) * T, w = T * .56, h = T * (.26 + level * .05), top = base - h;
  ctx.fillStyle = color; ctx.fillRect(cx - w / 2, top, w, h);
  tri(ctx, cx - w * .62, top, cx + w * .62, top, cx, top - T * .22, shade(color, .7));
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - 1, top - T * .36, 2, T * .16);
  tri(ctx, cx + 1, top - T * .36, cx + T * .14, top - T * .3, cx + 1, top - T * .24, '#fff');
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(cx - w * .32, top + h * .25, w * .2, h * .22); ctx.fillRect(cx + w * .12, top + h * .25, w * .2, h * .22);
  const need = level + 1, r = T * .04, x0 = cx - (need - 1) * r * 1.4;
  for (let i = 0; i < need; i++) {
    ctx.beginPath(); ctx.arc(x0 + i * r * 2.8, (y + .06) * T, r, 0, Math.PI * 2);
    ctx.fillStyle = i < pop ? '#ffd23f' : 'rgba(0,0,0,.3)'; ctx.fill();
  }
  if (capital) drawIcon(ctx, 'star', (x + .16) * T, (y + .84) * T, T * .22, '#ffd23f');
}
