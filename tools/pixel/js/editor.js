// 편집기 상태와 도구 동작 (화면 없이 노드에서도 돌아감)
import * as M from './model.js';
import * as O from './ops.js';

export const TOOLS = ['pen', 'eraser', 'fill', 'line', 'rect', 'ellipse', 'picker', 'select', 'hand'];
const HIST_MAX = 400;

export class Editor {
  constructor(doc) {
    this.tool = 'pen';
    this.color = M.DEFAULT_PALETTE[0];
    this.size = 1;
    this.shapeFill = false;
    this.fillMode = 'c4';
    this.sym = { x: false, y: false };
    this.recent = [];
    this.clip = null;
    this.onChange = () => {};     // 그림이 바뀌면 (기록이 쌓이면)
    this.onColor = () => {};      // 스포이드로 색을 골랐을 때
    this.load(doc);
  }

  load(doc) {
    this.doc = doc; this.f = 0; this.l = doc.layers.length - 1;
    this.hist = []; this.redoStack = [];
    this.sel = null; this.float = null; this.stroke = null; this.preview = null;
    this.dirty = 0;
  }

  get cel() { return this.doc.cels[this.f][this.l]; }
  get layer() { return this.doc.layers[this.l]; }

  // ── 기록 ──
  push(e) {
    e.f = e.f ?? this.f; e.l = e.l ?? this.l;
    this.hist.push(e);
    if (this.hist.length > HIST_MAX) this.hist.shift();
    this.redoStack = [];
    this.dirty++;
    this.onChange(e);
  }
  // 구조를 바꾸는 일: fn 안에서 문서를 고치면 전후 사진으로 기록
  structural(fn, label) {
    this.commitFloat();
    const a = M.snapshot(this.doc), f0 = this.f, l0 = this.l;
    const ok = fn();
    if (ok === false) return false;
    this.clamp();
    this.push({ t: 'doc', a, b: M.snapshot(this.doc), label, f0, l0, f1: this.f, l1: this.l, f: this.f, l: this.l });
    return true;
  }
  setCel(f, l, c) { this.doc.cels[f][l] = c && O.isEmpty(c) ? null : c; }
  apply(e, undo) {
    if (e.t === 'cel') { this.setCel(e.f, e.l, undo ? e.a : e.b); this.f = e.f; this.l = e.l; }
    else { M.restore(this.doc, undo ? e.a : e.b); this.f = undo ? e.f0 : e.f1; this.l = undo ? e.l0 : e.l1; }
    this.clamp();
  }
  undo() {
    this.cancelStroke();
    if (this.float) { this.commitFloat(); }
    const e = this.hist.pop(); if (!e) return false;
    this.apply(e, true); this.redoStack.push(e); this.sel = null;
    this.dirty++; this.onChange(e);
    return true;
  }
  redo() {
    this.cancelStroke(); this.commitFloat();
    const e = this.redoStack.pop(); if (!e) return false;
    this.apply(e, false); this.hist.push(e); this.sel = null;
    this.dirty++; this.onChange(e);
    return true;
  }
  clamp() {
    const d = this.doc;
    this.f = Math.max(0, Math.min(d.frames.length - 1, this.f));
    this.l = Math.max(0, Math.min(d.layers.length - 1, this.l));
    if (this.sel) this.sel = O.clipRect(this.sel, d.w, d.h);
  }

  useColor(v) {
    if (!v) return;
    this.recent = [v, ...this.recent.filter((c) => c !== v)].slice(0, 12);
  }

  // ── 그리기 ──
  inside(x, y) { return x >= 0 && y >= 0 && x < this.doc.w && y < this.doc.h; }
  work() {
    // 지금 그림의 복사본을 문서에 끼워 넣고 그리기 시작
    const base = this.cel;
    const w = base ? base.slice() : M.blank(this.doc);
    this.doc.cels[this.f][this.l] = w;
    return { base, w };
  }
  dot(w, x, y, v) {
    const { w: W, h: H } = this.doc;
    let ch = false;
    for (const [a, b] of O.mirrorPt(x, y, W, H, this.sym, this.size)) ch = O.brush(w, W, H, a, b, v, this.size) || ch;
    return ch;
  }
  paintValue(btn) {
    if (this.tool === 'eraser' || btn === 2) return 0;
    return this.color;
  }

  // btn: 0 왼쪽(손가락), 2 오른쪽 = 지우기. mods: { shift, alt }
  down(x, y, btn = 0, mods = {}) {
    const t = mods.alt && (this.tool === 'pen' || this.tool === 'fill') ? 'picker' : this.tool;
    if (t !== 'select' && t !== 'hand' && t !== 'picker') this.commitFloat();
    if (t === 'hand') return;
    if (t === 'picker') { this.pick(x, y); return; }
    if (t === 'pen' || t === 'eraser') {
      const s = this.work(); s.v = this.paintValue(btn); s.lx = x; s.ly = y; s.ch = false; s.t = t;
      s.ch = this.dot(s.w, x, y, s.v);
      this.stroke = s;
      return;
    }
    if (t === 'fill') {
      if (!this.inside(x, y)) return;
      const { base, w } = this.work();
      const v = this.paintValue(btn);
      let n = 0;
      for (const [a, b] of O.mirrorPt(x, y, this.doc.w, this.doc.h, this.sym)) n += O.fill(w, this.doc.w, this.doc.h, a, b, v, this.fillMode);
      if (n) { this.useColor(v); this.push({ t: 'cel', a: base, b: w }); } else this.doc.cels[this.f][this.l] = base;
      return;
    }
    if (t === 'line' || t === 'rect' || t === 'ellipse') {
      this.stroke = { t, x0: x, y0: y, x1: x, y1: y, v: this.paintValue(btn), mods };
      this.preview = this.shapePts();
      return;
    }
    if (t === 'select') {
      const inSel = (r) => r && x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
      if (this.float && inSel(this.float)) { this.stroke = { t: 'move', sx: x, sy: y, ox: this.float.x, oy: this.float.y }; return; }
      if (!this.float && inSel(this.sel)) {
        this.lift(mods.alt);
        this.stroke = { t: 'move', sx: x, sy: y, ox: this.float.x, oy: this.float.y };
        return;
      }
      this.commitFloat();
      this.stroke = { t: 'sel', x0: x, y0: y };
      this.sel = null;
    }
  }
  move(x, y, mods = {}) {
    const s = this.stroke; if (!s) return;
    if (s.t === 'pen' || s.t === 'eraser') {
      if (x === s.lx && y === s.ly) return;
      for (const [a, b] of O.linePts(s.lx, s.ly, x, y).slice(1)) s.ch = this.dot(s.w, a, b, s.v) || s.ch;
      s.lx = x; s.ly = y;
      return;
    }
    if (s.t === 'line' || s.t === 'rect' || s.t === 'ellipse') {
      s.x1 = x; s.y1 = y; s.mods = mods; this.preview = this.shapePts(); return;
    }
    if (s.t === 'move') { this.float.x = s.ox + x - s.sx; this.float.y = s.oy + y - s.sy; return; }
    if (s.t === 'sel') {
      const cx = Math.max(0, Math.min(this.doc.w - 1, x)), cy = Math.max(0, Math.min(this.doc.h - 1, y));
      const x0 = Math.max(0, Math.min(this.doc.w - 1, s.x0)), y0 = Math.max(0, Math.min(this.doc.h - 1, s.y0));
      this.sel = { x: Math.min(x0, cx), y: Math.min(y0, cy), w: Math.abs(cx - x0) + 1, h: Math.abs(cy - y0) + 1 };
      s.moved = s.moved || x !== s.x0 || y !== s.y0;
    }
  }
  up() {
    const s = this.stroke; if (!s) return;
    this.stroke = null;
    if (s.t === 'pen' || s.t === 'eraser') {
      if (s.ch) { this.useColor(s.v); this.push({ t: 'cel', a: s.base, b: s.w }); } else this.doc.cels[this.f][this.l] = s.base;
      return;
    }
    if (s.t === 'line' || s.t === 'rect' || s.t === 'ellipse') {
      const pts = this.preview || []; this.preview = null;
      const { base, w } = this.work();
      let ch = false;
      for (const [a, b] of pts) ch = O.brush(w, this.doc.w, this.doc.h, a, b, s.v, s.t === 'line' ? this.size : 1) || ch;
      if (ch) { this.useColor(s.v); this.push({ t: 'cel', a: base, b: w }); } else this.doc.cels[this.f][this.l] = base;
      return;
    }
    if (s.t === 'sel' && !s.moved) this.sel = null;
  }
  cancelStroke() {
    const s = this.stroke; if (!s) return;
    this.stroke = null; this.preview = null;
    if (s.t === 'pen' || s.t === 'eraser') this.doc.cels[this.f][this.l] = s.base;
    if (s.t === 'move') { this.float.x = s.ox; this.float.y = s.oy; }
  }

  // 도형 미리 보기 점 (대칭 포함)
  shapePts() {
    const s = this.stroke; let { x0, y0, x1, y1 } = s;
    if (s.mods && s.mods.shift) {
      const dx = x1 - x0, dy = y1 - y0;
      if (s.t === 'line') {
        const ax = Math.abs(dx), ay = Math.abs(dy);
        if (ax > 2 * ay) y1 = y0; else if (ay > 2 * ax) x1 = x0; else { const m = Math.max(ax, ay); x1 = x0 + Math.sign(dx) * m; y1 = y0 + Math.sign(dy) * m; }
      } else { const m = Math.max(Math.abs(dx), Math.abs(dy)); x1 = x0 + (Math.sign(dx) || 1) * m; y1 = y0 + (Math.sign(dy) || 1) * m; }
    }
    const { w, h } = this.doc;
    const fn = s.t === 'line' ? () => O.linePts(x0, y0, x1, y1) : s.t === 'rect' ? () => O.rectPts(x0, y0, x1, y1, this.shapeFill) : () => O.ellipsePts(x0, y0, x1, y1, this.shapeFill);
    const base = fn(), out = [], seen = new Set();
    const sz = s.t === 'line' ? this.size : 1;
    for (const [x, y] of base) for (const [a, b] of O.mirrorPt(x, y, w, h, this.sym, sz)) {
      const k = a * 4096 + b; if (seen.has(k)) continue; seen.add(k); out.push([a, b]);
    }
    return out;
  }

  // 스포이드: 보이는 레이어 중 위에서부터 처음 만나는 색 (없으면 투명)
  pick(x, y) {
    if (!this.inside(x, y)) return;
    const i = y * this.doc.w + x;
    let v = 0;
    for (let l = this.doc.layers.length - 1; l >= 0; l--) {
      if (this.doc.layers[l].hidden) continue;
      const c = this.doc.cels[this.f][l];
      if (c && c[i]) { v = c[i]; break; }
    }
    this.color = v;
    this.onColor(v);
  }

  // ── 선택 영역 ──
  selectAll() { this.commitFloat(); this.sel = { x: 0, y: 0, w: this.doc.w, h: this.doc.h }; }
  deselect() { this.commitFloat(); this.sel = null; }
  // 선택한 곳을 떠 있는 조각으로 (copy면 원래 자리도 남김)
  lift(copy = false) {
    if (this.float) return;
    if (!this.sel) this.selectAll();
    const r = O.clipRect(this.sel, this.doc.w, this.doc.h); if (!r) return;
    const base = this.cel;
    const fl = O.extract(base, this.doc.w, r);
    const w = base ? base.slice() : M.blank(this.doc);
    if (!copy) O.clearRect(w, this.doc.w, r);
    this.doc.cels[this.f][this.l] = w;
    this.float = { ...fl, x: r.x, y: r.y, base, f: this.f, l: this.l };
  }
  commitFloat() {
    const fl = this.float; if (!fl) return;
    this.float = null;
    const d = this.doc, w = (d.cels[fl.f][fl.l] || M.blank(d)).slice();
    O.stamp(w, d.w, d.h, fl, fl.x, fl.y);
    this.sel = O.clipRect({ x: fl.x, y: fl.y, w: fl.w, h: fl.h }, d.w, d.h);
    if (O.sameCel(w, fl.base)) { d.cels[fl.f][fl.l] = fl.base; return; }
    d.cels[fl.f][fl.l] = w;
    this.push({ t: 'cel', f: fl.f, l: fl.l, a: fl.base, b: w });
  }
  cancelFloat() {
    const fl = this.float; if (!fl) return;
    this.float = null;
    this.doc.cels[fl.f][fl.l] = fl.base;
  }
  transform(kind) {
    this.lift();
    const fl = this.float; if (!fl) return;
    const cx = fl.x + fl.w / 2, cy = fl.y + fl.h / 2;
    const n = kind === 'h' ? O.flipH(fl) : kind === 'v' ? O.flipV(fl) : kind === 'cw' ? O.rotCW(fl) : O.rotCCW(fl);
    Object.assign(fl, n);
    fl.x = Math.round(cx - fl.w / 2); fl.y = Math.round(cy - fl.h / 2);
  }
  nudge(dx, dy) { this.lift(); if (this.float) { this.float.x += dx; this.float.y += dy; } }
  copy() {
    if (this.float) { this.clip = { w: this.float.w, h: this.float.h, px: this.float.px.slice() }; return true; }
    if (!this.sel) return false;
    this.clip = O.extract(this.cel, this.doc.w, this.sel);
    return true;
  }
  cut() { if (!this.copy()) return false; this.erase(); return true; }
  erase() {
    if (this.float) { this.float.px = new Uint32Array(this.float.px.length); this.commitFloat(); return; }
    if (!this.sel) return;
    const { base, w } = this.work();
    O.clearRect(w, this.doc.w, this.sel);
    if (O.sameCel(base, w)) this.doc.cels[this.f][this.l] = base; else this.push({ t: 'cel', a: base, b: w });
  }
  paste(clip = this.clip) {
    if (!clip) return false;
    this.commitFloat();
    const base = this.cel;
    this.doc.cels[this.f][this.l] = base ? base.slice() : M.blank(this.doc);
    const x = this.sel ? this.sel.x : 0, y = this.sel ? this.sel.y : 0;
    this.float = { w: clip.w, h: clip.h, px: clip.px.slice(), x, y, base, f: this.f, l: this.l };
    this.sel = null;
    this.tool = 'select';
    return true;
  }

  // 레이어 전체 밀기 (가장자리는 넘어감)
  shiftLayer(dx, dy) {
    this.commitFloat();
    const c = this.cel; if (!c) return;
    const n = O.shift(c, this.doc.w, this.doc.h, dx, dy);
    this.doc.cels[this.f][this.l] = n;
    this.push({ t: 'cel', a: c, b: n });
  }
  // 이 레이어의 한 색을 다른 색으로 (모든 프레임)
  replaceColor(from, to, allFrames = true) {
    return this.structural(() => {
      let n = 0;
      this.doc.cels.forEach((row, f) => {
        if (!allFrames && f !== this.f) return;
        const c = row[this.l]; if (!c) return;
        const w = c.slice(); const k = O.replaceColor(w, from, to);
        if (k) { row[this.l] = O.isEmpty(w) ? null : w; n += k; }
      });
      return n > 0;
    }, '색 바꾸기');
  }
}
