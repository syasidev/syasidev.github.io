// 루의 달그림자 성: 그림 (캔버스). 좌표는 모두 타일 단위로, 화면 코드가 ctx를 TS배로 늘려서 부른다.
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { TL, tileAt } from './world.js';
import { AREA_LOOK, FRIENDS, HERO, FOES } from './data.js';

const TAU = Math.PI * 2;
function circ(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(c, x, y, rx, ry, f, rot = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ───── 배경 (화면 좌표) ─────
export function drawBack(c, g, cam, TS, W, H, t) {
  const r = g.room, L = AREA_LOOK[r.area];
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, L.sky[0]); gr.addColorStop(1, L.sky[1]);
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  if (r.sky || r.area === 'F' || r.area === 'G') {
    for (let i = 0; i < 70; i++) { const x = (hash(i, 7) * W * 1.3 - cam.x * TS * 0.05) % W, y = hash(i, 3) * H * 0.8; c.globalAlpha = 0.35 + 0.4 * Math.sin(t * 2 + i); c.fillStyle = '#fff'; c.fillRect((x + W) % W, y, 2, 2); }
    c.globalAlpha = 1;
    const mx = W * 0.78 - cam.x * TS * 0.03 % (W * 0.3), my = H * 0.2, mr = Math.min(W, H) * 0.09;
    c.fillStyle = 'rgba(255,240,200,.12)'; c.beginPath(); c.arc(mx, my, mr * 1.6, 0, TAU); c.fill();
    circ(c, mx, my, mr, '#fff4d6'); circ(c, mx - mr * 0.27, my - mr * 0.15, mr * 0.2, '#f0e2bc'); circ(c, mx + mr * 0.3, my + mr * 0.23, mr * 0.14, '#f0e2bc');
    if (r.area === 'G') { c.fillStyle = 'rgba(60,20,90,.45)'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); }
  }
  // 먼 기둥과 창문 (느리게 움직임)
  const k = 0.45, sw = TS * 7, off = -(cam.x * TS * k) % sw, oy = -(cam.y * TS * k) % (TS * 9);
  c.fillStyle = L.bg;
  for (let x = off - sw; x < W + sw; x += sw) {
    c.globalAlpha = 0.7;
    c.fillRect(x, 0, TS * 1.4, H);
    for (let y = oy - TS * 9; y < H + TS * 9; y += TS * 9) {
      c.beginPath(); c.moveTo(x + TS * 2.6, y + TS * 6); c.lineTo(x + TS * 2.6, y + TS * 3); c.arc(x + TS * 3.6, y + TS * 3, TS, Math.PI, 0); c.lineTo(x + TS * 4.6, y + TS * 6); c.closePath();
      c.fillStyle = r.sky ? 'rgba(0,0,0,.18)' : 'rgba(255,220,150,.06)'; c.fill(); c.fillStyle = L.bg;
    }
  }
  c.globalAlpha = 1;
  if (r.area === 'E') { c.fillStyle = 'rgba(120,220,200,.05)'; for (let i = 0; i < 6; i++) c.fillRect(0, (H * (i / 6) + t * 6) % H, W, 2); }
  if (r.area === 'D') { c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 40; i++) { const x = (hash(i, 9) * W + t * 12 * (0.5 + hash(i, 2))) % W, y = (hash(i, 4) * H + t * 30 * (0.5 + hash(i, 5))) % H; c.fillRect(x, y, 2, 2); } }
}
// ───── 타일 (타일 좌표) ─────
export function drawTiles(c, g, x0, y0, x1, y1, t) {
  const w = g.world, L = AREA_LOOK[g.room.area];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = tileAt(w, x, y);
    if (v === TL.AIR) continue;
    const look = lookAt(g, x, y) || L;
    switch (v) {
      case TL.SOLID: case TL.VOID: case TL.CRACK: case TL.BREAK: {
        const deep = v === TL.VOID || isWall(tileAt(w, x, y - 1)) && isWall(tileAt(w, x, y + 1)) && isWall(tileAt(w, x - 1, y)) && isWall(tileAt(w, x + 1, y));
        c.fillStyle = deep ? shade(look.wall, -0.35) : ((x + y) & 1 ? look.wall : look.wall2);
        c.fillRect(x, y, 1.02, 1.02);
        if (!deep) {
          c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y + 0.48, 1.02, 0.05); c.fillRect(x + ((y & 1) ? 0.3 : 0.75), y, 0.05, 0.5); c.fillRect(x + ((y & 1) ? 0.8 : 0.25), y + 0.5, 0.05, 0.5);
          if (!isWall(tileAt(w, x, y - 1))) { c.fillStyle = look.edge; c.fillRect(x, y, 1.02, 0.12); if (hash(x, y) < 0.35) { c.fillStyle = look.moss; c.fillRect(x + hash(x, 1) * 0.6, y + 0.1, 0.35, 0.1); } }
        }
        if (v === TL.CRACK) { c.strokeStyle = 'rgba(20,10,30,.85)'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(x + 0.15, y + 0.2); c.lineTo(x + 0.45, y + 0.5); c.lineTo(x + 0.35, y + 0.85); c.moveTo(x + 0.45, y + 0.5); c.lineTo(x + 0.85, y + 0.4); c.stroke(); }
        if (v === TL.BREAK) { c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x + 0.2, y + 0.7); c.lineTo(x + 0.5, y + 0.55); c.lineTo(x + 0.75, y + 0.75); c.stroke(); }
        break;
      }
      case TL.ONE:
        c.fillStyle = shade(look.edge, -0.25); c.fillRect(x, y, 1.02, 0.22);
        c.fillStyle = look.edge; c.fillRect(x, y, 1.02, 0.08);
        if (tileAt(w, x - 1, y) !== TL.ONE || (x & 3) === 0) { c.fillStyle = shade(look.wall, -0.2); c.fillRect(x + 0.4, y + 0.22, 0.2, 0.35); }
        break;
      case TL.SPIKE: {
        const down = isWall(tileAt(w, x, y - 1)) && !isWall(tileAt(w, x, y + 1));
        c.fillStyle = '#d8d0ec';
        c.beginPath();
        for (let i = 0; i < 3; i++) { const a = x + i / 3; if (down) { c.moveTo(a, y); c.lineTo(a + 1 / 6, y + 0.8); c.lineTo(a + 1 / 3, y); } else { c.moveTo(a, y + 1); c.lineTo(a + 1 / 6, y + 0.2); c.lineTo(a + 1 / 3, y + 1); } }
        c.fill(); c.fillStyle = '#8a7ab0'; c.fillRect(x, down ? y : y + 0.88, 1.02, 0.12);
        break;
      }
      case TL.WATER: {
        const top = tileAt(w, x, y - 1) !== TL.WATER && !isWall(tileAt(w, x, y - 1));
        c.fillStyle = g.room.area === 'E' ? 'rgba(60,170,150,.55)' : 'rgba(80,140,230,.5)';
        if (top) { const h = 0.12 + Math.sin(t * 3 + x * 0.9) * 0.06; c.fillRect(x, y + h, 1.02, 1.02 - h); c.fillStyle = 'rgba(220,255,250,.55)'; c.fillRect(x, y + h, 1.02, 0.07); }
        else c.fillRect(x, y, 1.02, 1.02);
        break;
      }
      case TL.ICE:
        c.fillStyle = 'rgba(170,225,255,.85)'; c.fillRect(x, y, 1.02, 1.02);
        c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 0.15, y + 0.12, 0.12, 0.5); c.fillRect(x + 0.35, y + 0.12, 0.08, 0.25);
        c.strokeStyle = 'rgba(100,170,220,.8)'; c.lineWidth = 0.04; c.strokeRect(x + 0.02, y + 0.02, 0.96, 0.96);
        break;
      case TL.CURTAIN: {
        const a = 0.55 + Math.sin(t * 2 + y) * 0.12;
        c.fillStyle = `rgba(40,10,70,${a})`; c.fillRect(x, y, 1.02, 1.02);
        c.strokeStyle = 'rgba(180,120,255,.5)'; c.lineWidth = 0.06; c.beginPath();
        for (let i = 0; i < 2; i++) { const xx = x + 0.25 + i * 0.5 + Math.sin(t * 3 + y + i) * 0.1; c.moveTo(xx, y); c.quadraticCurveTo(xx + 0.15, y + 0.5, xx, y + 1); }
        c.stroke(); break;
      }
      case TL.SLICK:
        c.fillStyle = '#9a8fc4'; c.fillRect(x, y, 1.02, 1.02);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 0.1, y, 0.1, 1.02); c.fillRect(x + 0.7, y, 0.05, 1.02);
        break;
      case TL.DOOR:
        c.fillStyle = '#7a4a2a'; c.fillRect(x, y, 1.02, 1.02); c.fillStyle = '#5a3418'; c.fillRect(x + 0.45, y, 0.1, 1.02);
        c.fillStyle = '#ffd27a'; if ((y + x) % 3 === 0) { c.fillRect(x + 0.3, y + 0.35, 0.4, 0.32); c.fillStyle = '#5a3418'; c.fillRect(x + 0.46, y + 0.45, 0.08, 0.15); }
        break;
      case TL.GATE:
        c.fillStyle = 'rgba(30,20,40,.4)'; c.fillRect(x, y, 1.02, 1.02);
        c.fillStyle = '#9a9ab8'; for (let i = 0; i < 3; i++) c.fillRect(x + 0.12 + i * 0.32, y, 0.1, 1.02); c.fillRect(x, y + 0.45, 1.02, 0.08);
        break;
      case TL.BDOOR:
        if (g.world.lock) { c.fillStyle = 'rgba(40,0,30,.6)'; c.fillRect(x, y, 1.02, 1.02); c.fillStyle = `rgba(255,90,140,${0.6 + Math.sin(t * 8) * 0.2})`; for (let i = 0; i < 3; i++) c.fillRect(x + 0.12 + i * 0.32, y, 0.1, 1.02); }
        break;
    }
  }
}
function lookAt(g, x, y) { const r = g.world.rooms[g.world.roomOf[Math.floor(y / 12) * g.world.MX + Math.floor(x / 20)]]; return r ? AREA_LOOK[r.area] : null; }
const isWall = (v) => v === TL.SOLID || v === TL.VOID || v === TL.CRACK || v === TL.BREAK || v === TL.SLICK;
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(r)},${f(gg)},${f(b)})`;
}
// ───── 물건 ─────
export function drawEnts(c, g, t) {
  const s = g.sv;
  for (const e of g.room.ents) {
    const x = e.x + 0.5, y = e.y + 1;
    switch (e.t) {
      case 'lantern': {
        const lit = s.lit.includes(e.id);
        c.fillStyle = '#3a2e52'; c.fillRect(x - 0.08, y - 1.7, 0.16, 1.7); c.fillRect(x - 0.35, y - 0.12, 0.7, 0.12);
        if (lit) { const gl = c.createRadialGradient(x, y - 1.9, 0.1, x, y - 1.9, 2.4); gl.addColorStop(0, 'rgba(255,210,122,.55)'); gl.addColorStop(1, 'rgba(255,210,122,0)'); c.fillStyle = gl; c.fillRect(x - 2.5, y - 4.4, 5, 5); }
        c.fillStyle = '#5a4a7a'; rr(c, x - 0.3, y - 2.25, 0.6, 0.7, 0.12); c.fill();
        c.fillStyle = lit ? '#ffd27a' : '#2a2147'; rr(c, x - 0.2, y - 2.12, 0.4, 0.45, 0.08); c.fill();
        if (lit) circ(c, x, y - 1.9 + Math.sin(t * 6) * 0.02, 0.11, '#fff6d8');
        c.fillStyle = '#5a4a7a'; c.beginPath(); c.moveTo(x - 0.36, y - 2.22); c.lineTo(x, y - 2.5); c.lineTo(x + 0.36, y - 2.22); c.fill();
        break;
      }
      case 'heart': if (!s.got.includes(e.id)) { const b = Math.sin(t * 3) * 0.08; glow(c, x, y - 0.5 + b, 0.8, 'rgba(255,159,192,.5)'); heart(c, x, y - 0.5 + b, 0.32, '#ff9fc0', true); } break;
      case 'mana': if (!s.got.includes(e.id)) { const b = Math.sin(t * 3 + 1) * 0.08; glow(c, x, y - 0.5 + b, 0.8, 'rgba(143,196,240,.5)'); gem(c, x, y - 0.5 + b, 0.3, '#8fc4f0'); } break;
      case 'chest': {
        const open = s.got.includes(e.id);
        c.fillStyle = '#7a4a2a'; rr(c, x - 0.45, y - 0.65, 0.9, 0.65, 0.08); c.fill();
        c.fillStyle = '#ffd27a'; c.fillRect(x - 0.45, y - 0.42, 0.9, 0.07);
        if (open) { c.fillStyle = '#5a3418'; c.fillRect(x - 0.45, y - 0.95, 0.9, 0.22); }
        else { c.fillStyle = '#9a5a32'; rr(c, x - 0.48, y - 0.85, 0.96, 0.32, 0.1); c.fill(); c.fillStyle = '#ffd27a'; c.fillRect(x - 0.08, y - 0.6, 0.16, 0.2); if (Math.sin(t * 2.5) > 0.7) circ(c, x + 0.3, y - 0.8, 0.06, '#fff'); }
        break;
      }
      case 'key': if (!s.got.includes(e.id)) { const b = Math.sin(t * 3) * 0.08; glow(c, x, y - 0.5 + b, 0.8, 'rgba(255,210,122,.5)'); key(c, x, y - 0.5 + b, 0.4); } break;
      case 'lever': {
        const on = s.opened.includes(g.room.id + '|gate');
        c.fillStyle = '#5a5070'; c.fillRect(x - 0.3, y - 0.25, 0.6, 0.25);
        c.save(); c.translate(x, y - 0.2); c.rotate(on ? 0.7 : -0.7); c.fillStyle = '#c8c0e0'; c.fillRect(-0.05, -0.7, 0.1, 0.7); circ(c, 0, -0.7, 0.13, on ? '#6fdc8c' : '#ff7b8a'); c.restore();
        break;
      }
      case 'sign':
        c.fillStyle = '#6a4a2a'; c.fillRect(x - 0.06, y - 1, 0.12, 1); c.fillStyle = '#9a6e40'; rr(c, x - 0.5, y - 1.3, 1, 0.6, 0.08); c.fill();
        c.fillStyle = '#5a3a20'; c.fillRect(x - 0.32, y - 1.13, 0.64, 0.06); c.fillRect(x - 0.32, y - 0.95, 0.46, 0.06);
        break;
      case 'npc': {
        const id = e.npc, ok = s.friends.includes(id) || (id === 'ari' && s.ending >= 2);
        if (!ok) break;
        const near = g.p.near && g.p.near.e === e;
        drawChibi(c, FRIENDS[id].ch, x, y, 1.45, { t: t + e.n, happy: near, flip: g.p.x < x - 0.5 ? false : true });
        if (near) bubble(c, x, y - 1.95, t);
        break;
      }
      case 'friend': {
        if (s.friends.includes(e.friend)) break;
        const f = FRIENDS[e.friend];
        // 달그림자 수정 속에 갇힘
        glow(c, x, y - 0.8, 1.5, 'rgba(150,90,220,.35)');
        drawChibi(c, f.ch, x, y - 0.05, 1.4, { t: t * 0.3, lose: true });
        c.fillStyle = 'rgba(120,70,200,.35)'; c.strokeStyle = 'rgba(220,190,255,.8)'; c.lineWidth = 0.06;
        c.beginPath(); c.moveTo(x, y - 2.1); c.lineTo(x + 0.85, y - 1.2); c.lineTo(x + 0.7, y); c.lineTo(x - 0.7, y); c.lineTo(x - 0.85, y - 1.2); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x - 0.5, y - 1.3); c.lineTo(x - 0.25, y - 1.75); c.lineTo(x - 0.15, y - 1.2); c.fill();
        break;
      }
      case 'start': break;
    }
  }
  // 달거울 (g4)
  if (g.room.mirror) {
    const e = g.room.ents.find((q) => q.t === 'sign');
    if (e) { const x = e.x + 3.5, y = e.y - 2.2; c.fillStyle = '#ffd27a'; ell(c, x, y, 1.4, 1.9, '#ffd27a'); ell(c, x, y, 1.2, 1.7, g.sv.ending >= 2 ? '#cfe8ff' : '#2a1a48'); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x - 0.4, y - 1); c.lineTo(x + 0.1, y); c.lineTo(x - 0.2, y + 0.9); c.stroke(); }
  }
}
function bubble(c, x, y, t) { c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, x - 0.32, y - 0.32 + Math.sin(t * 4) * 0.04, 0.64, 0.5, 0.15); c.fill(); c.fillStyle = '#5a4a7a'; for (let i = -1; i <= 1; i++) circ(c, x + i * 0.15, y - 0.07 + Math.sin(t * 4) * 0.04, 0.045, '#5a4a7a'); }
export function glow(c, x, y, r, col) { const gl = c.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(x - r, y - r, r * 2, r * 2); }
export function heart(c, x, y, r, col, piece) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill();
  if (piece) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(x, y - r * 0.45); c.lineTo(x - r * 0.15, y + r * 0.1); c.lineTo(x + r * 0.1, y + r * 0.4); c.stroke(); }
}
export function gem(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 0.8, y - r * 0.2); c.lineTo(x, y + r * 1.1); c.lineTo(x - r * 0.8, y - r * 0.2); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x, y - r * 1.2); c.lineTo(x - r * 0.35, y - r * 0.2); c.lineTo(x, y + r * 0.2); c.fill(); }
export function key(c, x, y, r) { c.strokeStyle = '#ffd27a'; c.lineWidth = r * 0.25; c.beginPath(); c.arc(x - r * 0.4, y, r * 0.35, 0, TAU); c.moveTo(x - r * 0.05, y); c.lineTo(x + r * 0.9, y); c.moveTo(x + r * 0.6, y); c.lineTo(x + r * 0.6, y + r * 0.35); c.moveTo(x + r * 0.85, y); c.lineTo(x + r * 0.85, y + r * 0.3); c.stroke(); }
export function coin(c, x, y, r, t) { const sx = Math.abs(Math.cos(t * 4)) * 0.8 + 0.2; ell(c, x, y, r * sx, r, '#ffd27a'); ell(c, x, y, r * sx * 0.55, r * 0.55, '#e8a840'); }
// ───── 몬스터 ─────
export function drawFoe(c, f, t) {
  const d = f.d, x = f.x + f.w / 2, y = f.y + f.h, col = f.flash > 0 ? '#ffffff' : d.col, k = f.kind, dir = f.dir || 1;
  c.save();
  if (f.hurt > 0) c.translate((Math.random() - 0.5) * 0.08, 0);
  switch (k) {
    case 'slime': { const sq = Math.sin(f.t * 6) * 0.06; ell(c, x, y - 0.35 + sq / 2, 0.5 + sq, 0.38 - sq, col); eyes(c, x + dir * 0.1, y - 0.42, 0.13, 0.06); break; }
    case 'bat': case 'cogbat': case 'icebat': case 'crow': {
      const fl = Math.sin(f.t * 16) * 0.35, cy = y - f.h / 2;
      c.fillStyle = col;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, cy); c.quadraticCurveTo(x + s * 0.5, cy - 0.4 - fl, x + s * 0.75, cy + fl * 0.5); c.quadraticCurveTo(x + s * 0.4, cy + 0.05, x, cy + 0.1); c.fill(); }
      circ(c, x, cy, 0.26, col);
      if (k === 'crow') { c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(x + dir * 0.2, cy - 0.04); c.lineTo(x + dir * 0.45, cy + 0.04); c.lineTo(x + dir * 0.2, cy + 0.1); c.fill(); }
      if (k === 'cogbat') { c.strokeStyle = '#7a6020'; c.lineWidth = 0.05; c.beginPath(); c.arc(x, cy, 0.18, 0, TAU); c.stroke(); }
      eyes(c, x + dir * 0.05, cy - 0.04, 0.09, 0.045, k === 'crow' ? '#ff7b8a' : '#fff');
      break;
    }
    case 'armor': case 'knight': {
      const st = Math.sin(f.t * 5) * 0.06;
      c.fillStyle = shade(col, -0.25); c.fillRect(x - 0.3, y - 0.5, 0.22, 0.5 + st); c.fillRect(x + 0.08, y - 0.5, 0.22, 0.5 - st);
      c.fillStyle = col; rr(c, x - 0.45, y - 1.35, 0.9, 0.9, 0.12); c.fill();
      rr(c, x - 0.32, y - 1.8, 0.64, 0.5, 0.15); c.fill();
      c.fillStyle = k === 'knight' ? '#ff9fc0' : '#2a2147'; c.fillRect(x - 0.2 + dir * 0.05, y - 1.6, 0.4, 0.08);
      c.fillStyle = k === 'knight' ? '#2a1a48' : '#b8b0d0'; rr(c, x + dir * 0.38 - 0.18, y - 1.3, 0.36, 0.75, 0.08); c.fill();
      if (k === 'knight') { c.fillStyle = '#8a5ac0'; c.fillRect(x - dir * 0.5 - 0.05, y - 1.6, 0.1, 1.1); }
      break;
    }
    case 'book': {
      const fl = Math.sin(f.t * 10) * 0.3, cy = y - f.h / 2;
      c.fillStyle = col; c.save(); c.translate(x, cy);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(-0.3 - fl); c.fillRect(0, -0.3, 0.5, 0.55); c.fillStyle = '#f8f0e0'; c.fillRect(0.04, -0.26, 0.42, 0.47); c.fillStyle = col; c.restore(); }
      c.restore(); eyes(c, x, cy - 0.02, 0.08, 0.04, '#2a1a20');
      break;
    }
    case 'ink': case 'wisp': case 'eye': {
      const cy = y - f.h / 2;
      if (k === 'eye') { glow(c, x, cy, 0.9, 'rgba(140,80,220,.4)'); circ(c, x, cy, 0.45, col); circ(c, x, cy, 0.3, '#f8f0ff'); const a = Math.atan2(0, dir); circ(c, x + Math.cos(a) * 0.12, cy, 0.16, '#c23a6a'); circ(c, x + Math.cos(a) * 0.12, cy, 0.07, '#100818'); break; }
      if (k === 'wisp') { glow(c, x, cy, 0.8, 'rgba(143,224,255,.5)'); c.fillStyle = col; c.beginPath(); c.moveTo(x - 0.3, cy + 0.2); c.quadraticCurveTo(x, cy - 0.9 + Math.sin(f.t * 8) * 0.1, x + 0.3, cy + 0.2); c.arc(x, cy + 0.15, 0.3, 0, Math.PI); c.fill(); eyes(c, x, cy + 0.08, 0.1, 0.05, '#1a3050'); break; }
      c.fillStyle = col; c.beginPath(); c.arc(x, cy - 0.1, 0.42, Math.PI, 0); c.lineTo(x + 0.42, cy + 0.45);
      for (let i = 0; i < 4; i++) c.lineTo(x + 0.42 - (i + 0.5) * 0.21, cy + 0.45 - (i % 2 ? 0 : 0.18) + Math.sin(f.t * 6 + i) * 0.05);
      c.lineTo(x - 0.42, cy + 0.45); c.fill(); eyes(c, x + dir * 0.05, cy - 0.1, 0.11, 0.06);
      break;
    }
    case 'candle': {
      c.fillStyle = '#f8ecd0'; rr(c, x - 0.3, y - 0.85, 0.6, 0.85, 0.1); c.fill();
      c.fillStyle = '#e8d8b0'; c.fillRect(x - 0.3, y - 0.6, 0.6, 0.08);
      glow(c, x, y - 1.1, 0.6, 'rgba(255,200,100,.5)'); ell(c, x, y - 1.05, 0.12, 0.22 + Math.sin(f.t * 12) * 0.04, '#ffb040');
      eyes(c, x + dir * 0.05, y - 0.55, 0.1, 0.05, '#3a2418');
      break;
    }
    case 'mouse': case 'rat': {
      const b = Math.abs(Math.sin(f.t * 12)) * 0.05;
      ell(c, x, y - 0.32 - b, 0.48, 0.3, col); circ(c, x + dir * 0.38, y - 0.4 - b, 0.2, col);
      circ(c, x + dir * 0.25, y - 0.62 - b, 0.12, shade(col, 0.3)); circ(c, x + dir * 0.48, y - 0.47 - b, 0.04, '#1a1010');
      c.strokeStyle = col; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x - dir * 0.45, y - 0.3); c.quadraticCurveTo(x - dir * 0.8, y - 0.6, x - dir * 0.7, y - 0.15); c.stroke();
      if (k === 'mouse') { c.strokeStyle = '#ffd27a'; c.lineWidth = 0.06; c.beginPath(); c.arc(x - dir * 0.05, y - 0.72, 0.12, 0, TAU); c.stroke(); }
      if (f.st === 'run') { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - dir * 0.9, y - 0.4, 0.25 * -dir, 0.04); }
      break;
    }
    case 'spring': {
      const sq = Math.sin(f.t * 8) * 0.1;
      c.strokeStyle = '#c0c0d0'; c.lineWidth = 0.07; c.beginPath(); for (let i = 0; i < 5; i++) { const yy = y - 0.08 - i * (0.11 + sq * 0.2); c.moveTo(x - 0.22, yy); c.lineTo(x + 0.22, yy - 0.05); } c.stroke();
      circ(c, x, y - 0.95 - sq, 0.36, col); eyes(c, x + dir * 0.06, y - 0.95 - sq, 0.1, 0.05);
      c.fillStyle = '#ffd27a'; c.fillRect(x - 0.18, y - 1.4 - sq, 0.36, 0.12);
      break;
    }
    case 'snowman':
      circ(c, x, y - 0.42, 0.46, col); circ(c, x, y - 1.05, 0.33, col);
      c.fillStyle = '#4a3a6a'; c.fillRect(x - 0.25, y - 1.4, 0.5, 0.08); c.fillRect(x - 0.17, y - 1.62, 0.34, 0.22);
      circ(c, x + dir * 0.1 - 0.06, y - 1.1, 0.04, '#2a2147'); circ(c, x + dir * 0.1 + 0.08, y - 1.1, 0.04, '#2a2147');
      c.fillStyle = '#ff9a4a'; c.beginPath(); c.moveTo(x + dir * 0.15, y - 1.03); c.lineTo(x + dir * 0.4, y - 0.99); c.lineTo(x + dir * 0.15, y - 0.95); c.fill();
      break;
    case 'icicle': {
      const sh = f.st === 'shake' ? Math.sin(f.t * 60) * 0.05 : 0;
      c.fillStyle = col; c.beginPath(); c.moveTo(f.x + sh, f.y); c.lineTo(f.x + f.w + sh, f.y); c.lineTo(x + sh, f.y + f.h); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(f.x + 0.15 + sh, f.y + 0.05, 0.08, 0.5);
      break;
    }
    case 'frog': {
      const air = f.body && !f.body.ground;
      ell(c, x, y - 0.35, 0.48, air ? 0.4 : 0.32, col);
      circ(c, x - 0.2, y - 0.66, 0.15, col); circ(c, x + 0.2, y - 0.66, 0.15, col);
      circ(c, x - 0.2, y - 0.68, 0.08, '#fff'); circ(c, x + 0.2, y - 0.68, 0.08, '#fff'); circ(c, x - 0.2 + dir * 0.03, y - 0.68, 0.04, '#111'); circ(c, x + 0.2 + dir * 0.03, y - 0.68, 0.04, '#111');
      ell(c, x, y - 0.25, 0.3, 0.12, '#cfe8b0');
      break;
    }
    case 'fish': case 'eel': {
      const cy = y - f.h / 2, sw = Math.sin(f.t * 10) * 0.12;
      if (k === 'eel') { c.strokeStyle = col; c.lineWidth = 0.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - dir * 0.75, cy + sw); c.quadraticCurveTo(x, cy - sw, x + dir * 0.7, cy); c.stroke(); c.lineCap = 'butt'; circ(c, x + dir * 0.65, cy - 0.06, 0.05, '#111'); if (Math.sin(f.t * 7) > 0.6) { c.strokeStyle = '#fff8a0'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x - 0.3, cy - 0.4); c.lineTo(x - 0.1, cy - 0.2); c.lineTo(x - 0.25, cy - 0.1); c.lineTo(x, cy + 0.1); c.stroke(); } break; }
      ell(c, x, cy, 0.48, 0.3, col); c.fillStyle = col; c.beginPath(); c.moveTo(x - dir * 0.4, cy); c.lineTo(x - dir * 0.75, cy - 0.3 + sw); c.lineTo(x - dir * 0.75, cy + 0.3 + sw); c.fill();
      c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 0.2 + i * 0.2, cy - 0.28); c.lineTo(x - 0.1 + i * 0.2, cy - 0.5); c.lineTo(x + i * 0.2, cy - 0.28); c.fill(); }
      circ(c, x + dir * 0.25, cy - 0.06, 0.07, '#fff'); circ(c, x + dir * 0.27, cy - 0.06, 0.035, '#111');
      break;
    }
    case 'imp': {
      const b = f.body && !f.body.ground ? 0.1 : 0;
      ell(c, x, y - 0.45 - b, 0.42, 0.45, col); c.fillStyle = '#2a2020'; c.beginPath(); c.moveTo(x - 0.3, y - 0.8 - b); c.lineTo(x - 0.2, y - 1.12 - b); c.lineTo(x - 0.08, y - 0.86 - b); c.moveTo(x + 0.3, y - 0.8 - b); c.lineTo(x + 0.2, y - 1.12 - b); c.lineTo(x + 0.08, y - 0.86 - b); c.fill();
      eyes(c, x + dir * 0.08, y - 0.55 - b, 0.1, 0.05, '#ffb040');
      c.fillStyle = 'rgba(120,110,110,.5)'; circ(c, x - dir * 0.2, y - 1.2 - (f.t % 1) * 0.6, 0.12 + (f.t % 1) * 0.1, 'rgba(120,110,110,.4)');
      break;
    }
    default: circ(c, x, y - f.h / 2, Math.min(f.w, f.h) / 2, col);
  }
  c.restore();
}
function eyes(c, x, y, gap, r, col = '#fff') { circ(c, x - gap, y, r, col); circ(c, x + gap, y, r, col); if (col === '#fff') { circ(c, x - gap, y + r * 0.2, r * 0.55, '#1a1030'); circ(c, x + gap, y + r * 0.2, r * 0.55, '#1a1030'); } }
// ───── 보스 ─────
export function drawBoss(c, b, t, g) {
  const x = b.x + b.w / 2, y = b.y + b.h, f = b.face || 1, fl = b.flash > 0, an = b.anim || 'idle';
  c.save();
  if (b.dying) { c.globalAlpha = Math.max(0, b.dying / 1.6); c.translate((Math.random() - 0.5) * 0.2, 0); }
  else c.globalAlpha = b.alpha ?? 1;
  const W = (col) => fl ? '#ffffff' : col;
  switch (b.id) {
    case 'gate': {
      const bob = an === 'walk' ? Math.abs(Math.sin(b.t * 8)) * 0.08 : 0;
      c.fillStyle = W('#6a6a84'); c.fillRect(x - 0.75, y - 0.9, 0.55, 0.9); c.fillRect(x + 0.2, y - 0.9, 0.55, 0.9);
      c.fillStyle = W('#8a8aa8'); rr(c, x - 1.1, y - 2.4 - bob, 2.2, 1.6, 0.25); c.fill();
      c.fillStyle = W('#b8a070'); c.fillRect(x - 1.1, y - 1.2 - bob, 2.2, 0.15);
      c.fillStyle = W('#9a9ab8'); rr(c, x - 0.6, y - 3.1 - bob, 1.2, 0.85, 0.3); c.fill();
      c.fillStyle = '#ff9a5a'; c.fillRect(x - 0.4 + f * 0.1, y - 2.75 - bob, 0.8, 0.12);
      c.fillStyle = W('#c06a4a'); c.fillRect(x - 0.08, y - 3.4 - bob, 0.16, 0.35);
      // 검
      c.save(); c.translate(x + f * 1.1, y - 1.8 - bob); const a = an === 'raise' ? -2.2 : an === 'swing' ? 0.9 : -0.6; c.rotate(f > 0 ? a : Math.PI - a);
      c.fillStyle = W('#d8d8e8'); c.fillRect(0, -0.12, 2.6, 0.24); c.fillStyle = '#7a5a3a'; c.fillRect(-0.4, -0.08, 0.45, 0.16); c.fillStyle = '#ffd27a'; c.fillRect(0, -0.28, 0.1, 0.56); c.restore();
      // 녹슨 얼룩
      c.fillStyle = 'rgba(160,90,50,.5)'; circ(c, x - 0.5, y - 1.9, 0.18, 'rgba(160,90,50,.5)'); circ(c, x + 0.6, y - 1.5, 0.12, 'rgba(160,90,50,.5)');
      break;
    }
    case 'owl': {
      const fl2 = Math.sin(b.t * (an === 'dive' ? 4 : 10)) * 0.5, cy = y - b.h / 2;
      c.fillStyle = W('#8a6a4a');
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 0.4, cy - 0.2); c.quadraticCurveTo(x + s * 1.6, cy - 0.8 - fl2, x + s * 1.8, cy + 0.3 + fl2 * 0.4); c.quadraticCurveTo(x + s * 1, cy + 0.4, x + s * 0.4, cy + 0.4); c.fill(); }
      ell(c, x, cy + 0.1, 0.8, 0.9, W('#a07a50')); ell(c, x, cy + 0.3, 0.5, 0.6, W('#e8d8b8'));
      c.fillStyle = W('#a07a50'); c.beginPath(); c.moveTo(x - 0.6, cy - 0.5); c.lineTo(x - 0.5, cy - 1.05); c.lineTo(x - 0.2, cy - 0.65); c.moveTo(x + 0.6, cy - 0.5); c.lineTo(x + 0.5, cy - 1.05); c.lineTo(x + 0.2, cy - 0.65); c.fill();
      circ(c, x - 0.3, cy - 0.3, 0.26, '#fff'); circ(c, x + 0.3, cy - 0.3, 0.26, '#fff');
      const ey = an === 'warn' ? '#ff5a7a' : '#2a1a10'; circ(c, x - 0.3 + f * 0.05, cy - 0.3, 0.13, ey); circ(c, x + 0.3 + f * 0.05, cy - 0.3, 0.13, ey);
      c.strokeStyle = '#ffd27a'; c.lineWidth = 0.05; c.beginPath(); c.arc(x - 0.3, cy - 0.3, 0.3, 0, TAU); c.moveTo(x + 0.6, cy - 0.3); c.arc(x + 0.3, cy - 0.3, 0.3, 0, TAU); c.stroke();
      c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(x - 0.1, cy - 0.1); c.lineTo(x + 0.1, cy - 0.1); c.lineTo(x, cy + 0.12); c.fill();
      c.fillStyle = '#3a2a5a'; c.fillRect(x - 0.45, cy - 1.0, 0.9, 0.12); c.fillRect(x - 0.3, cy - 1.25, 0.6, 0.25);
      break;
    }
    case 'clock': {
      c.fillStyle = W('#b08a40'); c.fillRect(x - 0.45, y - 0.9, 0.3, 0.9); c.fillRect(x + 0.15, y - 0.9, 0.3, 0.9);
      c.fillStyle = W('#d8b860'); rr(c, x - 0.8, y - 2.1, 1.6, 1.3, 0.2); c.fill();
      circ(c, x, y - 1.45, 0.45, '#f8f0d8'); c.strokeStyle = '#3a2a10'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x, y - 1.45); c.lineTo(x + Math.cos(b.t * 2) * 0.32, y - 1.45 + Math.sin(b.t * 2) * 0.32); c.moveTo(x, y - 1.45); c.lineTo(x + Math.cos(b.t / 6) * 0.22, y - 1.45 + Math.sin(b.t / 6) * 0.22); c.stroke();
      c.fillStyle = W('#c0a050'); rr(c, x - 0.5, y - 2.75, 1, 0.7, 0.25); c.fill(); c.fillStyle = an === 'wind' ? '#ff5a7a' : '#2a1a10'; c.fillRect(x - 0.3 + f * 0.08, y - 2.5, 0.6, 0.1);
      // 태엽 열쇠
      c.save(); c.translate(x - f * 0.85, y - 1.5); c.rotate(b.t * (an === 'wind' ? 14 : 3)); c.fillStyle = W('#e8d080'); c.fillRect(-0.06, -0.06, 0.4, 0.12); ell(c, 0.4, -0.12, 0.12, 0.2, W('#e8d080')); ell(c, 0.4, 0.12, 0.12, 0.2, W('#e8d080')); c.restore();
      // 창
      c.fillStyle = W('#d8d8e8'); c.save(); c.translate(x + f * 0.8, y - 1.5); c.rotate(an === 'rush' ? 0 : -0.5 * f); c.fillRect(f > 0 ? 0 : -1.6, -0.06, 1.6, 0.12); c.restore();
      break;
    }
    case 'spider': {
      const cy = y - b.h / 2;
      if (b.y > b.A.C + 0.2) { c.strokeStyle = 'rgba(220,240,255,.7)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(x, b.A.C); c.lineTo(x, b.y); c.stroke(); }
      c.strokeStyle = W('#7ab0d0'); c.lineWidth = 0.1;
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const ph = Math.sin(b.t * 10 + i) * 0.1; c.beginPath(); c.moveTo(x + s * 0.4, cy); c.lineTo(x + s * (0.9 + i * 0.15), cy - 0.6 + i * 0.1 + ph); c.lineTo(x + s * (1.1 + i * 0.2), cy + 0.7); c.stroke(); }
      ell(c, x, cy - 0.1, 0.8, 0.6, W('#a8d8f0')); ell(c, x, cy + 0.1, 0.5, 0.4, W('#cfefff'));
      for (let i = 0; i < 3; i++) { circ(c, x - 0.25 + i * 0.25, cy - 0.15, 0.09, '#c23a6a'); }
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(x - 0.3, cy - 0.55); c.lineTo(x, cy - 1); c.lineTo(x + 0.3, cy - 0.55); c.fill();
      break;
    }
    case 'catfish': {
      const cy = y - b.h / 2, sw = Math.sin(b.t * 5) * 0.15;
      ell(c, x, cy, 1.6, 0.75, W('#5a7a5a')); ell(c, x, cy + 0.3, 1.2, 0.4, W('#a8c090'));
      c.fillStyle = W('#4a6a4a'); c.beginPath(); c.moveTo(x - f * 1.4, cy); c.lineTo(x - f * 2.1, cy - 0.6 + sw); c.lineTo(x - f * 2.1, cy + 0.6 + sw); c.fill();
      c.beginPath(); c.moveTo(x - 0.3, cy - 0.7); c.lineTo(x + 0.2, cy - 1.2); c.lineTo(x + 0.5, cy - 0.65); c.fill();
      circ(c, x + f * 1.0, cy - 0.25, 0.14, '#fff'); circ(c, x + f * 1.03, cy - 0.25, 0.07, '#111');
      c.strokeStyle = W('#3a4a3a'); c.lineWidth = 0.07; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + f * 1.45, cy + 0.05); c.quadraticCurveTo(x + f * 1.9, cy + s * 0.2, x + f * 2.1, cy + s * 0.5 + sw); } c.stroke();
      c.fillStyle = '#ffd27a'; c.fillRect(x - 0.3, cy - 0.95, 0.6, 0.15); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 0.3 + i * 0.3, cy - 0.95); c.lineTo(x - 0.15 + i * 0.3, cy - 1.2); c.lineTo(x + i * 0.3, cy - 0.95); c.fill(); }
      break;
    }
    case 'crab': {
      const cy = y - 0.9;
      c.strokeStyle = W('#c0503a'); c.lineWidth = 0.12;
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ph = an === 'walk' ? Math.sin(b.t * 14 + i * 2) * 0.12 : 0; c.beginPath(); c.moveTo(x + s * 0.8, cy + 0.2); c.lineTo(x + s * (1.3 + i * 0.12), cy - 0.1 + ph); c.lineTo(x + s * (1.45 + i * 0.12), y); c.stroke(); }
      ell(c, x, cy, 1.3, 0.75, W('#e0604a')); ell(c, x, cy + 0.2, 0.9, 0.4, W('#f0907a'));
      c.strokeStyle = W('#e0604a'); c.lineWidth = 0.08; c.beginPath(); c.moveTo(x - 0.3, cy - 0.6); c.lineTo(x - 0.35, cy - 1.05); c.moveTo(x + 0.3, cy - 0.6); c.lineTo(x + 0.35, cy - 1.05); c.stroke();
      circ(c, x - 0.35, cy - 1.1, 0.12, '#fff'); circ(c, x + 0.35, cy - 1.1, 0.12, '#fff'); circ(c, x - 0.35 + f * 0.04, cy - 1.1, 0.06, '#111'); circ(c, x + 0.35 + f * 0.04, cy - 1.1, 0.06, '#111');
      for (const s of [-1, 1]) {
        const front = s === f, up = an === 'guard' || an === 'raise' || an === 'slam';
        const cx2 = x + s * (front && an === 'snap' ? 2.2 : 1.5), cy2 = up ? cy - 1.2 : cy - 0.2;
        c.strokeStyle = W('#e0604a'); c.lineWidth = 0.18; c.beginPath(); c.moveTo(x + s * 0.9, cy - 0.2); c.lineTo(cx2, cy2); c.stroke();
        ell(c, cx2 + s * 0.2, cy2, 0.5, 0.35, W('#f0705a'), s * 0.3); c.fillStyle = '#1a1030'; c.beginPath(); c.moveTo(cx2 + s * 0.3, cy2); c.lineTo(cx2 + s * 0.75, cy2 - 0.12); c.lineTo(cx2 + s * 0.75, cy2 + 0.12); c.fill();
      }
      if (b.guard) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.08; c.beginPath(); c.arc(x + f * 1.2, cy - 0.6, 0.9, -1, 1); c.stroke(); }
      break;
    }
    case 'duke': {
      const cy = y - b.h / 2, fl2 = Math.sin(b.t * 7) * 0.3;
      c.fillStyle = W('#2a1a48');
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, cy - 0.5); c.quadraticCurveTo(x + s * 1.5, cy - 1 - fl2, x + s * 2, cy + fl2); c.lineTo(x + s * 1.5, cy + 0.4); c.lineTo(x + s * 1.1, cy + 0.1); c.lineTo(x + s * 0.7, cy + 0.6); c.lineTo(x, cy + 0.3); c.fill(); }
      c.fillStyle = W('#8a2a4a'); c.beginPath(); c.moveTo(x - 0.7, cy - 0.6); c.lineTo(x + 0.7, cy - 0.6); c.lineTo(x + 0.55, cy + 1); c.lineTo(x - 0.55, cy + 1); c.fill();
      circ(c, x, cy - 0.7, 0.45, W('#5a4a7a')); c.fillStyle = W('#5a4a7a'); c.beginPath(); c.moveTo(x - 0.35, cy - 0.95); c.lineTo(x - 0.5, cy - 1.45); c.lineTo(x - 0.1, cy - 1.05); c.moveTo(x + 0.35, cy - 0.95); c.lineTo(x + 0.5, cy - 1.45); c.lineTo(x + 0.1, cy - 1.05); c.fill();
      circ(c, x - 0.15, cy - 0.72, 0.07, '#ffd27a'); circ(c, x + 0.15, cy - 0.72, 0.07, '#ffd27a');
      c.fillStyle = '#ffd27a'; c.fillRect(x - 0.3, cy - 1.18, 0.6, 0.1);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 0.12, cy - 0.52); c.lineTo(x - 0.06, cy - 0.4); c.lineTo(x, cy - 0.52); c.moveTo(x + 0.12, cy - 0.52); c.lineTo(x + 0.06, cy - 0.4); c.lineTo(x, cy - 0.52); c.fill();
      break;
    }
    case 'shadow': {
      const cy = y - b.h / 2;
      glow(c, x, cy, 3.4, 'rgba(120,40,180,.4)');
      c.fillStyle = W('#1a0a2a'); c.beginPath(); c.moveTo(x - 1.3, cy + 1.7);
      for (let i = 0; i <= 8; i++) c.lineTo(x - 1.3 + i * 2.6 / 8, cy + 1.7 + (i % 2 ? 0.3 : 0) + Math.sin(b.t * 4 + i) * 0.15);
      c.quadraticCurveTo(x + 1.5, cy - 1, x, cy - 1.8); c.quadraticCurveTo(x - 1.5, cy - 1, x - 1.3, cy + 1.7); c.fill();
      c.fillStyle = W('#1a0a2a'); c.beginPath(); c.moveTo(x - 0.8, cy - 1.2); c.lineTo(x - 1.0, cy - 2.2); c.lineTo(x - 0.3, cy - 1.6); c.moveTo(x + 0.8, cy - 1.2); c.lineTo(x + 1.0, cy - 2.2); c.lineTo(x + 0.3, cy - 1.6); c.fill();
      ell(c, x - 0.4, cy - 0.7, 0.22, 0.12, '#ff9fc0', -0.3); ell(c, x + 0.4, cy - 0.7, 0.22, 0.12, '#ff9fc0', 0.3);
      for (let i = 0; i < 6; i++) { const a = b.t * 1.5 + i / 6 * TAU; circ(c, x + Math.cos(a) * 1.9, cy + Math.sin(a) * 1.2, 0.14, 'rgba(255,159,192,.7)'); }
      break;
    }
    case 'ari': {
      glow(c, x, y - 1, 2.2, 'rgba(255,120,180,.35)');
      drawChibi(c, FRIENDS.ari.ch, x, y, 2.1, { t: b.t, flip: f < 0, arms: an === 'cast' || an === 'tails' ? 'up' : an === 'slash' ? 'front' : 'down', hurt: fl });
      c.fillStyle = 'rgba(30,0,50,.35)'; c.fillRect(x - 1.2, y - 2.3, 2.4, 2.3 * (1 - (b.hp / b.max)) * 0.0);
      break;
    }
  }
  c.restore();
}
// ───── 탄·위험 구역 ─────
export function drawShots(c, g, t) {
  for (const s of g.shots) {
    if (s.delay > 0) continue;
    const r = s.r;
    switch (s.kind) {
      case 'fox': glow(c, s.x, s.y, r * 3, s.from === 'p' ? 'rgba(255,180,80,.6)' : 'rgba(255,120,190,.6)'); circ(c, s.x, s.y, r, s.from === 'p' ? '#ffd27a' : '#ff9fc0'); circ(c, s.x, s.y, r * 0.5, '#fff'); break;
      case 'book': c.save(); c.translate(s.x, s.y); c.rotate(t * 6); c.fillStyle = '#c0504a'; c.fillRect(-r, -r * 0.7, r * 2, r * 1.4); c.fillStyle = '#f8f0e0'; c.fillRect(-r * 0.8, -r * 0.55, r * 1.6, r * 1.1); c.restore(); break;
      case 'feather': c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.vy, s.vx)); ell(c, 0, 0, r * 1.6, r * 0.5, '#e8d8b8'); c.restore(); break;
      case 'gear': case 'hand': c.save(); c.translate(s.x, s.y); c.rotate((s.a || 0) + t * 4); c.fillStyle = '#d8b860'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillRect(-r * 0.2, -r * 1.1, r * 0.4, r * 0.4); } circ(c, 0, 0, r * 0.85, '#d8b860'); circ(c, 0, 0, r * 0.35, '#6a5020'); c.restore(); break;
      case 'wave': c.fillStyle = 'rgba(255,200,150,.8)'; c.beginPath(); c.moveTo(s.x - r * 1.2, s.y + r); c.quadraticCurveTo(s.x, s.y - r * 2, s.x + r * 1.2, s.y + r); c.fill(); break;
      case 'icicle': c.fillStyle = '#cfefff'; c.beginPath(); c.moveTo(s.x - r, s.y - r * 2); c.lineTo(s.x + r, s.y - r * 2); c.lineTo(s.x, s.y + r * 1.5); c.fill(); break;
      case 'rock': circ(c, s.x, s.y, r, '#7a6a6a'); circ(c, s.x - r * 0.3, s.y - r * 0.3, r * 0.35, '#9a8a8a'); break;
      case 'bat': drawFoe(c, { d: FOES.bat, kind: 'bat', x: s.x - 0.4, y: s.y - 0.3, w: 0.8, h: 0.6, t: t * 1.5 + s.x, dir: Math.sign(s.vx) || 1 }, t); break;
      case 'bubble': c.strokeStyle = 'rgba(200,255,250,.9)'; c.lineWidth = 0.05; c.beginPath(); c.arc(s.x, s.y, r, 0, TAU); c.stroke(); circ(c, s.x - r * 0.3, s.y - r * 0.3, r * 0.2, 'rgba(255,255,255,.8)'); break;
      case 'shade': case 'shard': glow(c, s.x, s.y, r * 2.6, 'rgba(160,80,255,.55)'); circ(c, s.x, s.y, r, '#2a0a40'); circ(c, s.x, s.y, r * 0.5, '#ff9fc0'); break;
      case 'snow': circ(c, s.x, s.y, r, '#f4f8ff'); break;
      case 'fire': glow(c, s.x, s.y, r * 2.5, 'rgba(255,150,60,.6)'); circ(c, s.x, s.y, r, '#ffb040'); break;
      case 'frost': glow(c, s.x, s.y, r * 2.2, 'rgba(150,220,255,.6)'); gem(c, s.x, s.y, r * 0.9, '#cfefff'); break;
      case 'drop': ell(c, s.x, s.y, r * 0.8, r, 'rgba(120,200,240,.9)'); break;
      case 'wisp': glow(c, s.x, s.y, r * 2.6, 'rgba(143,224,255,.6)'); circ(c, s.x, s.y, r, '#cff4ff'); break;
      case 'ink': circ(c, s.x, s.y, r, '#2a2a5a'); circ(c, s.x - r * 0.3, s.y - r * 0.3, r * 0.3, '#6a6aa8'); break;
      case 'eye': glow(c, s.x, s.y, r * 2.4, 'rgba(200,80,220,.6)'); circ(c, s.x, s.y, r, '#e8a0ff'); break;
      default: glow(c, s.x, s.y, r * 2.4, 'rgba(255,159,192,.6)'); circ(c, s.x, s.y, r, '#ff9fc0');
    }
  }
}
export function drawZones(c, g, t) {
  for (const z of g.zones) {
    if (z.kind === 'mark' || z.kind === 'web') {
      if (z.kind === 'web') { c.fillStyle = 'rgba(200,240,255,.12)'; c.fillRect(z.x, z.y, z.w, z.h); }
      continue;
    }
    if (z.warn > 0) {
      const k = 1 - z.warn / (z.w0 || 1);
      c.fillStyle = `rgba(255,90,140,${0.12 + 0.18 * k + 0.08 * Math.sin(t * 30)})`; c.fillRect(z.x, z.y, z.w, z.h);
      c.strokeStyle = 'rgba(255,159,192,.7)'; c.lineWidth = 0.05; c.setLineDash([0.25, 0.2]); c.strokeRect(z.x, z.y, z.w, z.h); c.setLineDash([]);
    } else {
      const col = { moon: 'rgba(255,240,200,.85)', beam: 'rgba(220,120,255,.8)', hand: 'rgba(40,0,60,.9)', pendulum: 'rgba(230,200,110,.85)', sword: 'rgba(255,255,255,.7)', claw: 'rgba(255,200,200,.75)' }[z.kind] || 'rgba(255,255,255,.7)';
      c.fillStyle = col;
      if (z.kind === 'hand') { c.beginPath(); c.moveTo(z.x, z.y + z.h); for (let i = 0; i < 5; i++) { c.lineTo(z.x + (i + 0.5) / 5 * z.w, z.y + (i % 2 ? 0.4 : 0)); c.lineTo(z.x + (i + 1) / 5 * z.w, z.y + z.h * 0.5); } c.lineTo(z.x + z.w, z.y + z.h); c.fill(); }
      else if (z.kind === 'pendulum') { c.fillRect(z.x + z.w * 0.4, z.y, z.w * 0.2, z.h); circ(c, z.x + z.w / 2, z.y + z.h - 0.7, 0.75, col); }
      else if (z.kind === 'sword' || z.kind === 'claw') { c.beginPath(); c.ellipse(z.x + z.w / 2, z.y + z.h / 2, z.w / 2, z.h / 2, 0, 0, TAU); c.fill(); }
      else { c.fillRect(z.x, z.y, z.w, z.h); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(z.x + z.w * 0.35, z.y, z.w * 0.3, z.h); }
    }
  }
}
// ───── 루 ─────
export function drawHero(c, g, t, atkBox, wcol) {
  const p = g.p;
  if (p.dead > 0) { c.globalAlpha = Math.max(0, p.dead / 1.6); }
  if (p.inv > 0 && p.dead <= 0 && Math.floor(t * 20) % 2) c.globalAlpha = 0.45;
  const x = p.x + p.w / 2, y = p.y + p.h;
  if (p.dashT > 0) { for (let i = 1; i <= 3; i++) { c.globalAlpha = 0.18 / i; drawChibi(c, HERO.ch, x - p.face * i * 0.45, y, 1.6, { t, flip: p.face < 0 }); } c.globalAlpha = 1; }
  if (p.healT > 0) glow(c, x, y - 0.8, 1.4 + Math.sin(t * 20) * 0.1, 'rgba(111,220,140,.5)');
  const run = p.ground && Math.abs(p.vx) > 1;
  const swim = p.wet;
  c.save();
  if (p.wall) { c.translate(x, y); c.rotate(-p.wall * 0.12); c.translate(-x, -y); }
  drawChibi(c, HERO.ch, x, y + (swim ? 0.1 : 0), 1.6, { t, walk: run || swim, flip: p.face < 0, lean: p.ground ? p.vx / 7.5 * 0.5 : 0, arms: p.atk > 0 ? 'front' : !p.ground && !swim ? 'up' : 'down', hurt: p.hurtT > 0 || p.dead > 0 });
  c.restore();
  // 무기 휘두르기
  if (p.atk > 0 && atkBox) {
    const b = atkBox, k = p.atk / 0.14;
    c.strokeStyle = wcol; c.lineWidth = 0.14; c.lineCap = 'round'; c.globalAlpha = Math.min(1, k + 0.3);
    c.beginPath();
    if (p.atkDir === 0) { const cx = p.face > 0 ? b.x : b.x + b.w; c.ellipse(cx, b.y + b.h / 2, b.w * 0.95, b.h * 0.55, 0, p.face > 0 ? -1.3 : Math.PI - 1.3 + 2.6 * 0, p.face > 0 ? 1.3 : Math.PI + 1.3); }
    else { const cy = p.atkDir < 0 ? b.y + b.h : b.y; c.ellipse(b.x + b.w / 2, cy, b.w * 0.6, b.h * 0.95, 0, p.atkDir < 0 ? Math.PI + 0.3 : 0.3, p.atkDir < 0 ? TAU - 0.3 : Math.PI - 0.3); }
    c.stroke(); c.lineWidth = 0.05; c.strokeStyle = '#fff'; c.stroke(); c.lineCap = 'butt';
  }
  c.globalAlpha = 1;
  if (p.slam) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 0.4, p.y - 1.5, 0.08, 1.4); c.fillRect(x + 0.32, p.y - 1.2, 0.08, 1.1); }
}
export function drawDrops(c, g, t) { for (const d of g.drops) { if (d.life < 2 && Math.floor(t * 10) % 2) continue; coin(c, d.x, d.y, d.v >= 10 ? 0.26 : d.v >= 5 ? 0.2 : 0.15, t + d.x); } }
// ───── 지도 ─────
// 칸(방 조각) 하나 = cs 픽셀. 화면 좌표로 그림
export function drawMap(c, g, ox, oy, cs, o = {}) {
  const w = g.world, s = g.sv, vis = new Set(s.visited), known = new Set(s.maps);
  const showAll = o.all;
  for (const r of w.rooms) {
    const seen = vis.has(r.id), mapped = known.has(r.area) || showAll;
    if (!seen && !mapped) continue;
    const x = ox + r.cx * cs, y = oy + r.cy * cs, ww = r.cw * cs, hh = r.ch * cs;
    const L = AREA_LOOK[r.area];
    c.fillStyle = seen ? L.wall2 : 'rgba(90,80,130,.35)';
    c.fillRect(x + 1, y + 1, ww - 2, hh - 2);
    if (r.id === g.room.id) { c.strokeStyle = '#ffd27a'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, ww - 2, hh - 2); }
    else if (seen) { c.strokeStyle = L.edge; c.lineWidth = 1; c.strokeRect(x + 1.5, y + 1.5, ww - 3, hh - 3); }
    // 문 (옆 방으로 뚫린 곳)
    c.fillStyle = seen ? L.edge : 'rgba(180,170,220,.4)';
    const T = (tx, ty) => tileAt(w, tx, ty);
    for (let k = 0; k < r.cw; k++) {
      for (const [yy, side] of [[r.y0, -1], [r.y0 + r.h - 1, 1]]) { let open = false; for (let i = 0; i < 20; i++) { const tx = r.x0 + k * 20 + i; if (!isWall(T(tx, yy)) && !isWall(T(tx, yy + side)) && T(tx, yy + side) !== TL.VOID) open = true; } if (open && roomAt2(w, r.x0 + k * 20 + 10, yy + side) !== r) c.fillRect(x + k * cs + cs * 0.35, side < 0 ? y - 1 : y + hh - 2, cs * 0.3, 3); }
    }
    for (let k = 0; k < r.ch; k++) {
      for (const [xx, side] of [[r.x0, -1], [r.x0 + r.w - 1, 1]]) { let open = false; for (let i = 0; i < 12; i++) { const ty = r.y0 + k * 12 + i; if (!isWall(T(xx, ty)) && !isWall(T(xx + side, ty)) && T(xx + side, ty) !== TL.VOID) open = true; } if (open) c.fillRect(side < 0 ? x - 1 : x + ww - 2, y + k * cs + cs * 0.35, 3, cs * 0.3); }
    }
    // 표시
    const mk = [];
    for (const e of r.ents) {
      if (e.t === 'lantern' && s.lit.includes(e.id)) mk.push(['#ffd27a', 'L', e]);
      if ((e.t === 'heart' || e.t === 'mana' || e.t === 'chest') && !s.got.includes(e.id) && (o.compass || (seen && o.items))) mk.push([e.t === 'heart' ? '#ff9fc0' : e.t === 'mana' ? '#8fc4f0' : '#ffd27a', 'i', e]);
      if (e.t === 'friend' && !s.friends.includes(e.friend) && seen) mk.push(['#c890ff', 'F', e]);
      if (e.t === 'boss' && !s.bosses.includes(e.boss) && seen) mk.push(['#ff7b8a', 'B', e]);
    }
    for (const [col, kind, e] of mk) {
      const px = ox + (e.x / 20) * cs, py = oy + (e.y / 12) * cs;
      if (kind === 'L') { c.fillStyle = col; c.fillRect(px - 2, py - 3, 4, 5); }
      else if (kind === 'i') { c.fillStyle = col; c.beginPath(); c.arc(px, py, Math.max(1.5, cs * 0.07), 0, TAU); c.fill(); }
      else { c.fillStyle = col; c.beginPath(); c.arc(px, py, Math.max(2.5, cs * 0.12), 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, Math.max(1, cs * 0.05), 0, TAU); c.fill(); }
    }
  }
  // 루
  const p = g.p, px = ox + (p.x / 20) * cs, py = oy + (p.y / 12) * cs;
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, Math.max(2.5, cs * 0.1), 0, TAU); c.fill(); c.strokeStyle = '#e0588a'; c.lineWidth = 1.5; c.stroke();
}
function roomAt2(w, x, y) { const cx = Math.floor(x / 20), cy = Math.floor(y / 12); if (cx < 0 || cy < 0 || cx >= w.MX || cy >= w.MY) return null; const i = w.roomOf[cy * w.MX + cx]; return i < 0 ? null : w.rooms[i]; }
