// 저장: localStorage (노드 검사에서는 흉내 낸 저장소를 넘김)
// syasidev:pixel        = { list: [{ id, name, w, h, fr, at, len }], cur, opt }
// syasidev:pixel-<id>   = 그림 문자열 (codec.js, JSON 문자열로 감쌈)
import { encode, decode, LIMIT } from './codec.js';

const PRE = 'syasidev:';
const IDX = 'pixel';

export class Store {
  constructor(ls) { this.ls = ls || globalThis.localStorage; }
  read(k, fb) { try { const v = this.ls.getItem(PRE + k); return v === null ? fb : JSON.parse(v); } catch (e) { return fb; } }
  write(k, v) { try { this.ls.setItem(PRE + k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  index() {
    const i = this.read(IDX, null) || {};
    return { list: Array.isArray(i.list) ? i.list : [], cur: i.cur || null, opt: i.opt || {} };
  }
  saveIndex(i) { return this.write(IDX, i); }

  // 결과: { ok, len, err: 'big' | 'quota' }
  save(i, id, doc) {
    let s;
    try { s = encode(doc); } catch (e) { return { ok: false, err: 'encode', msg: e.message }; }
    const len = s.length;
    if (len > LIMIT) return { ok: false, err: 'big', len };
    if (!this.write(IDX + '-' + id, s)) return { ok: false, err: 'quota', len };
    const meta = { id, name: doc.name, w: doc.w, h: doc.h, fr: doc.frames.length, ly: doc.layers.length, at: Date.now(), len };
    const k = i.list.findIndex((m) => m.id === id);
    if (k >= 0) i.list[k] = meta; else i.list.unshift(meta);
    this.saveIndex(i);
    return { ok: true, len };
  }
  load(id) {
    const s = this.read(IDX + '-' + id, null);
    if (typeof s !== 'string') return null;
    return decode(s);
  }
  raw(id) { return this.read(IDX + '-' + id, null); }
  remove(i, id) {
    try { this.ls.removeItem(PRE + IDX + '-' + id); } catch (e) { /* 무시 */ }
    i.list = i.list.filter((m) => m.id !== id);
    if (i.cur === id) i.cur = null;
    this.saveIndex(i);
  }
}
