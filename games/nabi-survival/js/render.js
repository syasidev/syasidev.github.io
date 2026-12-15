// 화면 그리기. 그림은 모두 코드로 그린다 (이미지 파일 없음).
import { T, FL } from './mapgen.js';
import { ITEMS } from './data.js';
import { ZR, viewRadius, weapon } from './game.js';

export const TS = 32; // 한 칸 픽셀

const GRASS = ['#253021', '#27321f', '#232e1f', '#293423'];
const FLOORS = {
  [FL.WOOD]: ['#5b4633', '#54412f'],
  [FL.TILE]: ['#5f6366', '#585c5f'],
  [FL.SCHOOL]: ['#4d5847', '#485342'],
  [FL.HOSP]: ['#5b666c', '#556066'],
  [FL.MART]: ['#5e594f', '#58534a'],
  [FL.CONCRETE]: ['#46474a', '#414245'],
  [FL.POLICE]: ['#465063', '#414a5c'],
  [FL.CARPET]: ['#5a3f43', '#553b3f']
};
const CAR_COLORS = ['#6b2f2f', '#2f4a6b', '#5a5a5f', '#7a6a3a', '#2f5a45', '#d8d8d8'];
const Z_CLOTHES = ['#4a5a7a', '#7a4a4a', '#5a6a4a', '#6a5a7a', '#7a6a4a', '#3a4a4a'];

let dark = null; // 어둠 텍스처 (한 칸 = 한 픽셀, 부드럽게 늘려서 그림)

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function draw(ctx, S, cw, ch, dpr) {
  const m = S.m, p = S.player;
  const zoom = Math.max(0.62, Math.min(1.5, Math.min(cw, ch) / (19 * TS)));
  const sc = zoom * dpr;
  let camX = p.x * TS - cw / zoom / 2;
  let camY = (p.y - 0.3) * TS - ch / zoom / 2;
  if (S.shake > 0) { camX += (Math.random() - 0.5) * 8 * S.shake; camY += (Math.random() - 0.5) * 8 * S.shake; }
  S.cam = { x: camX, y: camY, zoom };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#050607';
  ctx.fillRect(0, 0, cw * dpr, ch * dpr);
  ctx.setTransform(sc, 0, 0, sc, -camX * sc, -camY * sc);

  const x0 = Math.max(0, Math.floor(camX / TS) - 1), y0 = Math.max(0, Math.floor(camY / TS) - 1);
  const x1 = Math.min(m.W - 1, Math.ceil((camX + cw / zoom) / TS) + 1), y1 = Math.min(m.H - 1, Math.ceil((camY + ch / zoom) / TS) + 1);

  // 바닥
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * m.W + x;
    if (!m.seen[i]) continue;
    drawFloor(ctx, m, x, y, i);
  }
  // 핏자국
  for (const d of S.decals) {
    if (!m.seen[Math.floor(d.y) * m.W + Math.floor(d.x)]) continue;
    ctx.fillStyle = 'rgba(70,12,14,.75)';
    ctx.beginPath();
    ctx.ellipse(d.x * TS, d.y * TS, d.r * TS, d.r * TS * 0.6, d.a, 0, Math.PI * 2);
    ctx.fill();
  }
  // 출구 표시
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * m.W + x;
    if (!m.exit[i] || !m.seen[i]) continue;
    ctx.fillStyle = 'rgba(120,220,150,' + (0.1 + 0.06 * Math.sin(S.time * 3)) + ')';
    ctx.fillRect(x * TS, y * TS, TS, TS);
  }

  // 가구 (위에서 아래 순서로)
  for (const dc of m.decor) {
    if (dc.x > x1 + 1 || dc.y > y1 + 1 || dc.x + dc.w < x0 - 1 || dc.y + dc.h < y0 - 1) continue;
    if (!m.seen[dc.y * m.W + dc.x]) continue;
    drawDecor(ctx, dc);
  }
  for (const c of m.conts) {
    if (c.x > x1 + 1 || c.y > y1 + 1 || c.x + c.w < x0 - 1 || c.y + c.h < y0 - 1) continue;
    if (!m.seen[Math.floor(c.y) * m.W + Math.floor(c.x)]) continue;
    drawCont(ctx, c, S.target && S.target.c === c);
  }

  // 벽과 나무 (앞면이 보이는 3/4 시점)
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * m.W + x;
    if (!m.seen[i]) continue;
    const t = m.tile[i];
    if (t === T.WALL) drawWall(ctx, m, x, y);
  }

  // 사람들 (y 순서)
  const ents = [];
  for (const z of S.zombies) if (S.vis[Math.floor(z.y) * m.W + Math.floor(z.x)]) ents.push(z);
  ents.push(p);
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) {
    if (e === p) drawPlayer(ctx, S);
    else drawZombie(ctx, S, e);
  }

  // 나무는 사람 위로
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * m.W + x;
    if (m.seen[i] && m.tile[i] === T.TREE) drawTree(ctx, x, y);
  }

  // 던진 물건
  for (const pr of S.projectiles) {
    const k = pr.t / pr.dur;
    const x = pr.x0 + (pr.x - pr.x0) * k, y = pr.y0 + (pr.y - pr.y0) * k - Math.sin(k * Math.PI) * 1.2;
    ctx.fillStyle = pr.id === 'alarm' ? '#d9d26a' : '#7fbf9a';
    ctx.beginPath(); ctx.arc(x * TS, y * TS, 4, 0, Math.PI * 2); ctx.fill();
  }

  // 효과
  for (const f of S.fx) drawFx(ctx, S, f);

  // 어둠
  drawDarkness(ctx, S);

  // 고양이 귀: 안 보이는 좀비의 소리
  const R = Math.max(11, viewRadius(S) + 3);
  for (const z of S.zombies) {
    const i = Math.floor(z.y) * m.W + Math.floor(z.x);
    if (S.vis[i]) continue;
    const d = Math.hypot(z.x - p.x, z.y - p.y);
    if (d > R) continue;
    if (!z.moving && z.state === 'idle') continue;
    const ph = (S.time * 1.6 + z.look * 0.37) % 1;
    const a = (1 - d / R) * 0.85;
    ctx.strokeStyle = z.state === 'chase' ? 'rgba(255,110,120,' + a * (1 - ph) + ')' : 'rgba(255,170,190,' + a * (1 - ph) * 0.8 + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(z.x * TS, (z.y - 0.3) * TS, 4 + ph * 12, 0, Math.PI * 2); ctx.stroke();
  }
  // 알람 장치 소리
  for (const a of S.alarms) {
    const ph = (S.time * 2) % 1;
    ctx.strokeStyle = 'rgba(240,220,120,' + (0.7 * (1 - ph)) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(a.x * TS, a.y * TS, 6 + ph * 26, 0, Math.PI * 2); ctx.stroke();
  }

  // 뒤지는 중
  if (p.searching) {
    const k = Math.min(1, p.searching.t / p.searching.need);
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x * TS, (p.y - 1.25) * TS, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x * TS, (p.y - 1.25) * TS, 9, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
  }
  if (p.reloadT > 0) {
    const d = weapon(S.run);
    const k = 1 - p.reloadT / d.reload;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(p.x * TS - 14, (p.y - 1.3) * TS, 28, 5);
    ctx.fillStyle = '#e6edf3'; ctx.fillRect(p.x * TS - 14, (p.y - 1.3) * TS, 28 * k, 5);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ───────────── 바닥, 벽 ─────────────

function drawFloor(ctx, m, x, y, i) {
  const t = m.tile[i], px = x * TS, py = y * TS;
  if (t === T.GRASS || t === T.TREE) {
    ctx.fillStyle = GRASS[m.floor[i] & 3];
    ctx.fillRect(px, py, TS, TS);
    if (hash(x, y) < 0.18) {
      ctx.fillStyle = 'rgba(90,110,70,.35)';
      ctx.fillRect(px + hash(y, x) * 26, py + hash(x + 7, y) * 26, 2, 4);
    }
  } else if (t === T.ROAD) {
    ctx.fillStyle = '#26282c';
    ctx.fillRect(px, py, TS, TS);
    if (hash(x, y) < 0.08) { ctx.fillStyle = '#1f2124'; ctx.fillRect(px + 6, py + 10, 14, 3); }
  } else if (t === T.WALK) {
    ctx.fillStyle = '#3c3d41';
    ctx.fillRect(px, py, TS, TS);
    ctx.fillStyle = '#35363a';
    ctx.fillRect(px, py, TS, 1); ctx.fillRect(px, py, 1, TS);
  } else if (t === T.LOT) {
    ctx.fillStyle = '#2e3034';
    ctx.fillRect(px, py, TS, TS);
  } else if (t === T.FLOOR || t === T.DOOR) {
    const f = FLOORS[m.floor[i]] || FLOORS[FL.CONCRETE];
    if (t === T.DOOR) {
      ctx.fillStyle = '#4a3a2a';
      ctx.fillRect(px, py, TS, TS);
      return;
    }
    ctx.fillStyle = f[(x + y) & 1 && m.floor[i] !== FL.WOOD ? 1 : 0];
    ctx.fillRect(px, py, TS, TS);
    if (m.floor[i] === FL.WOOD) {
      ctx.fillStyle = f[1];
      ctx.fillRect(px, py + 10, TS, 1); ctx.fillRect(px, py + 21, TS, 1);
    }
  } else if (t === T.WALL) {
    ctx.fillStyle = '#2a2b30';
    ctx.fillRect(px, py, TS, TS);
  }
  // 차선 (3칸 길의 가운데 줄)
  if (t === T.ROAD) {
    const R = (xx, yy) => xx >= 0 && yy >= 0 && xx < m.W && yy < m.H && m.tile[yy * m.W + xx] === T.ROAD;
    ctx.fillStyle = '#6b6540';
    if (R(x, y - 1) && R(x, y + 1) && !R(x, y - 2) && !R(x, y + 2) && x % 2 === 0) ctx.fillRect(px + 6, py + 15, 18, 2);
    if (R(x - 1, y) && R(x + 1, y) && !R(x - 2, y) && !R(x + 2, y) && y % 2 === 0) ctx.fillRect(px + 15, py + 6, 2, 18);
  }
}

function drawWall(ctx, m, x, y) {
  const px = x * TS, py = y * TS;
  const below = y < m.H - 1 ? m.tile[(y + 1) * m.W + x] : T.WALL;
  ctx.fillStyle = '#34363e';
  ctx.fillRect(px, py - 10, TS, TS);
  ctx.fillStyle = '#41444d';
  ctx.fillRect(px, py - 10, TS, 2);
  if (below !== T.WALL) {
    ctx.fillStyle = '#5a5c66';
    ctx.fillRect(px, py + TS - 10, TS, 10);
    ctx.fillStyle = '#474952';
    ctx.fillRect(px, py + TS - 2, TS, 2);
  }
}

function drawTree(ctx, x, y) {
  const px = x * TS + TS / 2, py = y * TS + TS / 2;
  const h = hash(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(px, py + 9, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(px - 2, py, 4, 9);
  ctx.fillStyle = h < 0.5 ? '#1f3b25' : '#243a22';
  ctx.beginPath(); ctx.arc(px, py - 6, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = h < 0.5 ? '#2a4a30' : '#2e4a2a';
  ctx.beginPath(); ctx.arc(px - 4, py - 10, 9, 0, Math.PI * 2); ctx.fill();
}

// ───────────── 가구 ─────────────

function box(ctx, x, y, w, h, top, face, faceH = 6) {
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.fillRect(x + 2, y + 3, w, h);
  ctx.fillStyle = face;
  ctx.fillRect(x, y + h - faceH, w, faceH);
  ctx.fillStyle = top;
  ctx.fillRect(x, y - 4, w, h - faceH + 4);
}

function drawDecor(ctx, d) {
  const x = d.x * TS, y = d.y * TS, w = d.w * TS, h = d.h * TS;
  switch (d.kind) {
    case 'bed':
      box(ctx, x + 3, y + 2, w - 6, h - 4, '#c9c3b8', '#8d877d');
      ctx.fillStyle = '#e8e3da';
      if (d.h > d.w) ctx.fillRect(x + 6, y + 2, w - 12, 9); else ctx.fillRect(x + 4, y + 4, 9, h - 14);
      ctx.fillStyle = '#6d7f9a';
      if (d.h > d.w) ctx.fillRect(x + 3, y + h * 0.45, w - 6, h * 0.45 - 8); else ctx.fillRect(x + w * 0.4, y - 2, w * 0.55, h - 10);
      break;
    case 'sofa':
      box(ctx, x + 2, y + 4, w - 4, h - 6, '#6a4f5a', '#4f3a43');
      break;
    case 'table':
      box(ctx, x + 3, y + 5, w - 6, h - 8, '#7a6248', '#5a4734', 5);
      break;
    case 'sdesk':
      box(ctx, x + 5, y + 8, w - 10, h - 12, '#8a7458', '#66553f', 4);
      break;
    case 'pump':
      box(ctx, x + 7, y + 4, w - 14, h - 6, '#b84a3a', '#8a3328', 8);
      ctx.fillStyle = '#e8e3c0'; ctx.fillRect(x + 11, y + 2, w - 22, 6);
      break;
    default:
      box(ctx, x + 3, y + 3, w - 6, h - 6, '#5a5a5a', '#444');
  }
}

function drawCont(ctx, c, hi) {
  const x = c.x * TS, y = c.y * TS, w = c.w * TS, h = c.h * TS;
  switch (c.kind) {
    case 'fridge':
      box(ctx, x + 3, y + 2, w - 6, h - 4, '#c7ccd1', '#9aa0a6', 10);
      ctx.fillStyle = '#7d8389'; ctx.fillRect(x + w - 9, y + 4, 2, 10);
      break;
    case 'shelf': {
      box(ctx, x + 1, y + 4, w - 2, h - 8, '#6e5c48', '#54463a', 8);
      for (let k = 0; k < c.w * 3; k++) {
        const hh = hash(c.x * 7 + k, c.y);
        ctx.fillStyle = ['#c0574a', '#d4b04a', '#5a8ac0', '#6ab07a', '#d08a4a', '#b07ac0'][Math.floor(hh * 6)];
        ctx.fillRect(x + 4 + k * 10, y + 2, 7, 6 + Math.floor(hh * 4));
      }
      break;
    }
    case 'cabinet':
      box(ctx, x + 3, y + 4, w - 6, h - 7, '#6f5a45', '#54442f', 9);
      ctx.fillStyle = '#3e3022'; ctx.fillRect(x + w / 2 - 4, y + h - 9, 8, 2);
      break;
    case 'wardrobe':
      box(ctx, x + 2, y + 1, w - 4, h - 3, '#5e4936', '#463627', 12);
      ctx.fillStyle = '#35281c'; ctx.fillRect(x + w / 2 - 1, y + h - 15, 2, 12);
      break;
    case 'desk':
      box(ctx, x + 2, y + 5, w - 4, h - 9, '#7e6a52', '#5c4d3b', 6);
      ctx.fillStyle = '#d9d4c5'; ctx.fillRect(x + 7, y + 4, 8, 6);
      break;
    case 'locker':
      box(ctx, x + 3, y + 1, w - 6, h - 3, '#506b80', '#3d5263', 12);
      ctx.fillStyle = '#2f404d';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 8, y + h - 13 + k * 3, w - 16, 1);
      break;
    case 'medcab':
      box(ctx, x + 3, y + 2, w - 6, h - 4, '#d7dcdf', '#aab0b4', 10);
      ctx.fillStyle = '#c94a4a'; ctx.fillRect(x + w / 2 - 1.5, y + 3, 3, 9); ctx.fillRect(x + w / 2 - 4.5, y + 6, 9, 3);
      break;
    case 'toolbox':
      box(ctx, x + 6, y + 10, w - 12, h - 14, '#b5483a', '#8a3328', 6);
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x + w / 2 - 5, y + 6, 10, 3);
      break;
    case 'gunlocker':
      box(ctx, x + 2, y + 1, w - 4, h - 3, '#3e4a3c', '#2c362b', 12);
      ctx.fillStyle = '#c9b458'; ctx.fillRect(x + 6, y + 2, w - 12, 2);
      break;
    case 'car': {
      const col = CAR_COLORS[Math.floor(hash(c.x, c.y) * CAR_COLORS.length)];
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 3, y + 5, w - 4, h - 4);
      ctx.fillStyle = col;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 5);
      ctx.fillStyle = 'rgba(20,30,40,.85)';
      if (c.w > c.h) ctx.fillRect(x + w * 0.3, y + 5, w * 0.35, h - 11);
      else ctx.fillRect(x + 5, y + h * 0.3, w - 11, h * 0.35);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + h - 7, w - 4, 4);
      break;
    }
    case 'trash':
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 17, y + 26, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f4d40'; ctx.fillRect(x + 8, y + 8, 16, 18);
      ctx.fillStyle = '#566857'; ctx.fillRect(x + 7, y + 6, 18, 4);
      break;
    case 'counter':
      box(ctx, x + 1, y + 5, w - 2, h - 8, '#8a7a68', '#66594b', 8);
      ctx.fillStyle = '#2f3236'; ctx.fillRect(x + 8, y + 1, 12, 8);
      break;
    case 'pile':
      ctx.fillStyle = '#9b7f5a';
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a6244'; ctx.fillRect(x + w / 2 - 2, y + h / 2 - 9, 4, 5);
      break;
  }
  if (c.searched && c.kind !== 'pile') {
    ctx.fillStyle = 'rgba(10,10,14,.38)';
    ctx.fillRect(x, y - 4, w, h + 4);
    if (c.items.length === 0) {
      ctx.strokeStyle = 'rgba(200,200,200,.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + w / 2 - 4, y + h / 2); ctx.lineTo(x + w / 2 + 4, y + h / 2); ctx.stroke();
    }
  }
  if (hi) {
    ctx.strokeStyle = 'rgba(255,214,130,.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y - 3, w - 2, h + 2);
  }
}

// ───────────── 캐릭터 ─────────────

const HAIR = '#e8964a', HAIR_D = '#c4733a', SKIN = '#ffe3cc', EAR_IN = '#ffb3c1', HOOD = '#79c7b6', HOOD_D = '#5aa797';

function drawPlayer(ctx, S) {
  const p = S.player, run = S.run;
  const x = p.x * TS, y = p.y * TS;
  const bob = p.moving ? Math.abs(Math.sin(p.walkT)) * 2 : Math.sin(S.time * 2) * 0.6;
  const hurt = p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0;
  const f = p.face;

  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(f, 1);

  // 꼬리
  const sw = Math.sin(S.time * 3 + (p.moving ? p.walkT * 0.5 : 0)) * 0.35;
  ctx.strokeStyle = HAIR; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -8);
  ctx.quadraticCurveTo(-16, -10 + sw * 10, -15 + sw * 6, -24);
  ctx.stroke();
  ctx.strokeStyle = '#fff1e0'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-15.5 + sw * 6, -22); ctx.lineTo(-15 + sw * 6, -24.5); ctx.stroke();

  // 다리
  const lg = p.moving ? Math.sin(p.walkT) * 2.5 : 0;
  ctx.fillStyle = '#3b3550';
  ctx.fillRect(-5, -6 + lg * 0.3, 4, 6 + lg * 0.5);
  ctx.fillRect(1, -6 - lg * 0.3, 4, 6 - lg * 0.5);

  // 몸 (후드티)
  ctx.fillStyle = hurt ? '#ff6b6b' : HOOD;
  roundRect(ctx, -8, -18, 16, 13, 5); ctx.fill();
  ctx.fillStyle = hurt ? '#d94a4a' : HOOD_D;
  ctx.fillRect(-8, -9, 16, 3);

  // 머리
  const hy = -26;
  ctx.fillStyle = hurt ? '#ff8a7a' : HAIR;
  ctx.beginPath(); ctx.arc(0, hy, 10.5, 0, Math.PI * 2); ctx.fill();
  // 귀
  for (const s of [-1, 1]) {
    ctx.fillStyle = hurt ? '#ff8a7a' : HAIR;
    ctx.beginPath(); ctx.moveTo(s * 3, hy - 8); ctx.lineTo(s * 10, hy - 17); ctx.lineTo(s * 10.5, hy - 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = EAR_IN;
    ctx.beginPath(); ctx.moveTo(s * 5, hy - 8); ctx.lineTo(s * 9.3, hy - 14); ctx.lineTo(s * 9.5, hy - 7); ctx.closePath(); ctx.fill();
  }
  // 얼굴
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.ellipse(2, hy + 2.5, 8, 6.8, 0, 0, Math.PI * 2); ctx.fill();
  // 앞머리
  ctx.fillStyle = hurt ? '#ff8a7a' : HAIR;
  ctx.beginPath(); ctx.moveTo(-8, hy - 2); ctx.quadraticCurveTo(2, hy - 7, 11, hy - 1); ctx.lineTo(10, hy - 6); ctx.quadraticCurveTo(0, hy - 13, -9, hy - 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = HAIR_D;
  ctx.fillRect(1, hy - 4, 2, 3);
  // 눈
  ctx.fillStyle = '#2a1d1a';
  const blink = (S.time % 3.7) < 0.12;
  if (blink) { ctx.fillRect(-1.5, hy + 2, 3.5, 1.2); ctx.fillRect(5.5, hy + 2, 3.5, 1.2); }
  else {
    ctx.beginPath(); ctx.ellipse(0, hy + 2, 1.7, 2.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, hy + 2, 1.7, 2.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, hy + 0.5, 1, 1); ctx.fillRect(7, hy + 0.5, 1, 1);
  }
  ctx.fillStyle = 'rgba(255,140,150,.45)';
  ctx.beginPath(); ctx.ellipse(-3, hy + 5.5, 2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9.5, hy + 5.5, 1.6, 1.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  drawWeapon(ctx, S, x, y - bob - 12);
}

function drawWeapon(ctx, S, x, y) {
  const p = S.player, w = S.run.equip.hand;
  if (!w) {
    if (p.swingT > 0) {
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(x + Math.cos(p.ang) * 13, y + Math.sin(p.ang) * 13, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const d = ITEMS[w.id];
  let a = p.ang;
  if (d.cat === 'melee' && p.swingT > 0) a = p.swingAng - 1.1 + (1 - p.swingT / 0.18) * 2.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  if (d.cat === 'gun') {
    ctx.fillStyle = '#1d1f22';
    const L = w.id === 'shotgun' ? 22 : 13;
    ctx.fillRect(4, -2.5, L, 5);
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(4, 1, 5, 5);
    if (p.flashT > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(L + 7, 0, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const L = 8 + d.reach * 12;
    const col = { stick: '#8a6a45', bat: '#b38a5a', nailbat: '#b38a5a', knife: '#c9ced3', machete: '#c9ced3', katana: '#dfe4e8', axe: '#b5483a', spear: '#8a6a45' }[w.id] || '#8d949b';
    ctx.strokeStyle = col; ctx.lineWidth = w.id === 'bat' || w.id === 'nailbat' ? 4 : 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(L, 0); ctx.stroke();
    if (w.id === 'axe') { ctx.fillStyle = '#c9ced3'; ctx.fillRect(L - 4, -6, 6, 8); }
    if (w.id === 'spear') { ctx.fillStyle = '#c9ced3'; ctx.beginPath(); ctx.moveTo(L, -3); ctx.lineTo(L + 8, 0); ctx.lineTo(L, 3); ctx.fill(); }
    if (w.id === 'nailbat') { ctx.fillStyle = '#ddd'; for (let k = 0; k < 4; k++) ctx.fillRect(L - 10 + k * 3, -4, 1, 8); }
  }
  ctx.restore();
  if (d.cat === 'melee' && p.swingT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,' + (p.swingT / 0.18) * 0.5 + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, (8 + d.reach * 12) * 0.9, p.swingAng - 1.1, p.swingAng - 1.1 + (1 - p.swingT / 0.18) * 2.2); ctx.stroke();
  }
}

function drawZombie(ctx, S, z) {
  const x = z.x * TS, y = z.y * TS;
  const bob = z.moving ? Math.abs(Math.sin(z.walkT)) * 1.6 : 0;
  const sway = Math.sin(S.time * 1.3 + z.look) * 1.2;
  const flash = z.hitT > 0;
  const f = Math.cos(z.face) >= 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x + sway, y - bob);
  ctx.scale(f, 1);
  const skin = flash ? '#ffffff' : '#87a27a';
  const cloth = flash ? '#ffffff' : Z_CLOTHES[z.look % Z_CLOTHES.length];
  // 다리
  const lg = z.moving ? Math.sin(z.walkT) * 2.5 : 0;
  ctx.fillStyle = '#2f3330';
  ctx.fillRect(-5, -6 + lg * 0.3, 4, 6 + lg * 0.5);
  ctx.fillRect(1, -6 - lg * 0.3, 4, 6 - lg * 0.5);
  // 몸
  ctx.fillStyle = cloth;
  roundRect(ctx, -8, -19, 16, 14, 4); ctx.fill();
  ctx.fillStyle = 'rgba(80,20,20,.45)'; ctx.fillRect(-4, -14, 5, 4);
  // 팔 (앞으로 뻗음)
  const reach = z.state === 'chase' ? 1 : 0.6;
  ctx.strokeStyle = skin; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(4, -16); ctx.lineTo(4 + 11 * reach, -15 + Math.sin(S.time * 4 + z.look) * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(4 + 10 * reach, -11 + Math.cos(S.time * 4 + z.look) * 1.5); ctx.stroke();
  // 머리
  const hy = -26;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(1, hy, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#fff' : '#3a3530';
  ctx.beginPath(); ctx.arc(-1, hy - 3, 8, Math.PI * 0.95, Math.PI * 1.9); ctx.fill();
  ctx.fillStyle = z.state === 'chase' ? '#ff5a5a' : '#2a2020';
  ctx.fillRect(2, hy, 2.5, 2.5); ctx.fillRect(7, hy, 2.5, 2.5);
  ctx.fillStyle = '#3a2525'; ctx.fillRect(3, hy + 5, 5, 1.5);
  ctx.restore();
  // 체력바
  if (z.hp < z.maxhp) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 11, y - 42, 22, 3);
    ctx.fillStyle = '#d65a5a'; ctx.fillRect(x - 11, y - 42, 22 * Math.max(0, z.hp / z.maxhp), 3);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ───────────── 효과, 어둠 ─────────────

function drawFx(ctx, S, f) {
  const k = f.t / f.life;
  if (f.type === 'blood') {
    ctx.fillStyle = 'rgba(140,20,25,' + (1 - k) + ')';
    ctx.fillRect(f.x * TS - 2, f.y * TS - 2, f.s * TS * 1.5, f.s * TS * 1.5);
  } else if (f.type === 'glass') {
    ctx.fillStyle = 'rgba(160,220,190,' + (1 - k) + ')';
    ctx.fillRect(f.x * TS, f.y * TS, 2, 2);
  } else if (f.type === 'ring') {
    ctx.strokeStyle = 'rgba(230,237,243,' + (0.28 * (1 - k)) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(f.x * TS, f.y * TS, f.r * TS * (0.3 + 0.7 * k), 0, Math.PI * 2); ctx.stroke();
  } else if (f.type === 'tracer') {
    ctx.strokeStyle = 'rgba(255,230,150,' + (1 - k) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(f.x1 * TS, f.y1 * TS); ctx.lineTo(f.x2 * TS, f.y2 * TS); ctx.stroke();
  } else if (f.type === 'alert') {
    const z = f.z;
    if (!S.zombies.includes(z) || !S.vis[Math.floor(z.y) * S.m.W + Math.floor(z.x)]) return;
    ctx.fillStyle = 'rgba(255,90,90,' + (1 - k * k) + ')';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', z.x * TS, z.y * TS - 44 - k * 6);
  }
}

function drawDarkness(ctx, S) {
  const m = S.m;
  if (!dark || dark.width !== m.W || dark.height !== m.H) {
    dark = document.createElement('canvas');
    dark.width = m.W; dark.height = m.H;
    dark._img = dark.getContext('2d').createImageData(m.W, m.H);
    S.visChanged = true;
  }
  if (S.visChanged) {
    const d = dark._img.data;
    for (let i = 0; i < m.W * m.H; i++) {
      d[i * 4] = 4; d[i * 4 + 1] = 5; d[i * 4 + 2] = 9;
      d[i * 4 + 3] = Math.round(S.light[i] * 255);
    }
    dark.getContext('2d').putImageData(dark._img, 0, 0);
    S.visChanged = false;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(dark, 0, 0, m.W, m.H, 0, 0, m.W * TS, m.H * TS);
}
