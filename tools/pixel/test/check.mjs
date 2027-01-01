// 노드 검사: node tools/pixel/test/check.mjs
// 저장 인코딩 왕복, 그리기·채우기, GIF 만들기·읽기 (파이썬 PIL이 있으면 PIL로도 읽어 봄)
import * as M from '../js/model.js';
import * as O from '../js/ops.js';
import { encode, decode, LIMIT } from '../js/codec.js';
import { encodeGif, decodeGif, lzwEncode, lzwDecode } from '../js/gif.js';
import { SAMPLES, sampleDoc } from '../js/samples.js';
import { Editor } from '../js/editor.js';
import { fitImage, sheet, docFromGif, gif as gifOf } from '../js/io.js';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let fails = 0, oks = 0;
const ok = (c, msg) => { if (c) oks++; else { fails++; console.log('✗ ' + msg); } };
let seed = 12345;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) % n; };

function sameDoc(a, b) {
  if (a.w !== b.w || a.h !== b.h || a.fps !== b.fps || a.name !== b.name) return 'head';
  if (JSON.stringify(a.layers) !== JSON.stringify(b.layers)) return 'layers';
  if (JSON.stringify(a.frames) !== JSON.stringify(b.frames)) return 'frames';
  if (a.palette.join() !== b.palette.join()) return 'palette';
  for (let f = 0; f < a.frames.length; f++) for (let l = 0; l < a.layers.length; l++) {
    if (!O.sameCel(a.cels[f][l], b.cels[f][l])) return `cel ${f}/${l}`;
  }
  return '';
}

// ── 1. 인코딩 왕복 ──
for (let t = 0; t < 300; t++) {
  const w = 8 + rnd(121), h = 8 + rnd(121);
  const d = M.newDoc(w, h, ['그림', 'Pixel 🐱', '', '케모미미 ' + t][t % 4]);
  d.fps = 1 + rnd(30);
  const L = 1 + rnd(4), F = 1 + rnd(5);
  for (let i = 1; i < L; i++) M.addLayer(d, i);
  for (let i = 1; i < F; i++) M.addFrame(d, i, rnd(2) ? i - 1 : -1);
  d.layers.forEach((l) => { l.hidden = !!rnd(2); l.opacity = rnd(101); l.name = '층 ' + rnd(99); });
  d.frames.forEach((f) => { f.k = 1 + rnd(8); });
  const ncol = [1, 3, 16, 300, 5000][rnd(5)];
  const cols = Array.from({ length: ncol }, () => M.OPAQUE | rnd(0x1000000));
  for (let f = 0; f < F; f++) for (let l = 0; l < L; l++) {
    const kind = rnd(5);
    if (kind === 0) { d.cels[f][l] = null; continue; }
    if (kind === 1 && f) { d.cels[f][l] = d.cels[f - 1][l]; continue; }
    const base = kind === 2 && f && d.cels[f - 1][l] ? d.cels[f - 1][l].slice() : new Uint32Array(w * h);
    const strokes = kind === 4 ? w * h : 1 + rnd(20);
    for (let s = 0; s < strokes; s++) {
      if (kind === 4) { base[s] = rnd(3) ? cols[rnd(ncol)] : 0; continue; }
      const pts = O.rectPts(rnd(w), rnd(h), rnd(w), rnd(h), !!rnd(2));
      const v = rnd(5) ? cols[rnd(ncol)] : 0;
      for (const [x, y] of pts) base[y * w + x] = v;
    }
    d.cels[f][l] = base;
  }
  if (rnd(3) === 0) d.palette = cols.slice(0, 40);
  const s = encode(d);
  const back = decode(s);
  const diff = sameDoc(d, back);
  ok(!diff, `왕복 ${t} (${w}x${h}, L${L} F${F}, 색${ncol}): ${diff}`);
  ok(encode(back) === s, `다시 인코딩 같음 ${t}`);
}
// 최악(128×128 노이즈)의 크기
{
  const d = M.newDoc(128, 128);
  const c = new Uint32Array(128 * 128);
  for (let i = 0; i < c.length; i++) c[i] = M.OPAQUE | rnd(0x1000000);
  d.cels[0][0] = c;
  const n = encode(d).length;
  console.log(`  128×128 노이즈 한 장: ${n}자 (한도 ${LIMIT}자의 ${(n / LIMIT * 100).toFixed(1)}%)`);
  ok(sameDoc(d, decode(encode(d))) === '', '노이즈 왕복');
}
// 빈 그림은 짧다
ok(encode(M.newDoc(128, 128)).length < 300, '빈 그림 짧음: ' + encode(M.newDoc(128, 128)).length);
// 깨진 문자열은 오류
for (const bad of ['', 'abc', 'PX1:', 'PX1:AAAA', 'PX1:' + encode(M.newDoc()).slice(4, 20)]) {
  let threw = false; try { decode(bad); } catch (e) { threw = true; }
  ok(threw, '깨진 데이터 거부: ' + bad.slice(0, 20));
}

// ── 2. 그리기·채우기 ──
{
  const w = 10, h = 10, cel = new Uint32Array(w * h), R = M.col('#ff0000'), B = M.col('#0000ff');
  // 테두리 네모 안을 채우면 안쪽만
  for (const [x, y] of O.rectPts(1, 1, 8, 8, false)) cel[y * w + x] = R;
  ok(O.rectPts(1, 1, 8, 8, false).length === 28, '네모 테두리 28칸');
  ok(O.rectPts(8, 8, 1, 1, true).length === 64, '거꾸로 그려도 채운 네모 64칸');
  let n = O.fill(cel, w, h, 4, 4, B);
  ok(n === 36, '안쪽 채우기 36칸: ' + n);
  n = O.fill(cel, w, h, 0, 0, B);
  ok(n === 36, '바깥 채우기 36칸: ' + n);
  ok(O.fill(cel, w, h, 0, 0, B) === 0, '같은 색이면 0칸');
  // 대각선 벽: 4방향은 못 넘고 8방향은 넘음
  const c2 = new Uint32Array(w * h);
  for (const [x, y] of O.linePts(0, 9, 9, 0)) c2[y * w + x] = R;
  ok(O.linePts(0, 9, 9, 0).length === 10, '대각선 10칸');
  const a = c2.slice(), b = c2.slice();
  ok(O.fill(a, w, h, 0, 0, B, 'c4') === 45, '4방향 채우기는 대각선 벽에 막힘');
  ok(O.fill(b, w, h, 0, 0, B, 'c8') === 90, '8방향 채우기는 대각선 벽을 넘음');
  const c3 = c2.slice();
  ok(O.fill(c3, w, h, 4, 5, B, 'all') === 10, '같은 색 전부 바꾸기 10칸');
  // 직선 양 끝 포함, 가로·세로
  ok(O.linePts(2, 3, 7, 3).length === 6 && O.linePts(3, 7, 3, 2).length === 6, '가로·세로 선');
  // 원: 대칭이고 안쪽이 비어 있음
  const e = O.ellipsePts(0, 0, 9, 9, false), ef = O.ellipsePts(0, 0, 9, 9, true);
  const set = new Set(e.map(([x, y]) => x + ',' + y));
  ok(e.every(([x, y]) => set.has((9 - x) + ',' + y) && set.has(x + ',' + (9 - y))), '원 테두리 대칭');
  ok(!set.has('4,4') && ef.some(([x, y]) => x === 4 && y === 4), '원 안쪽');
  ok(ef.length > e.length && ef.length < 100, '채운 원 칸 수 ' + ef.length);
  ok(O.ellipsePts(3, 3, 3, 3, false).length === 1 && O.ellipsePts(0, 0, 1, 0, true).length === 2, '작은 원');
  // 붓 크기
  const c4 = new Uint32Array(w * h);
  O.brush(c4, w, h, 5, 5, R, 3);
  ok(c4.filter((v) => v).length === 9 && c4[4 * w + 4] && c4[6 * w + 6], '붓 3');
  const c5 = new Uint32Array(w * h);
  O.brush(c5, w, h, 0, 0, R, 4);
  ok(c5.filter((v) => v).length === 9, '붓 4 모서리에서 잘림');
  // 대칭: 좌우·상하·붓 크기 보정
  ok(JSON.stringify(O.mirrorPt(1, 2, 10, 10, { x: true, y: true })) === '[[1,2],[8,2],[1,7],[8,7]]', '대칭 점');
  ok(O.mirrorPt(4, 4, 10, 10, { x: true }, 2).length === 1, '짝수 붓 가운데는 하나로');
  // 뒤집기·돌리기
  const fl = { w: 3, h: 2, px: Uint32Array.from([1, 2, 3, 4, 5, 6]) };
  ok(O.flipH(fl).px.join() === '3,2,1,6,5,4', '좌우 뒤집기');
  ok(O.flipV(fl).px.join() === '4,5,6,1,2,3', '상하 뒤집기');
  const r = O.rotCW(fl);
  ok(r.w === 2 && r.h === 3 && r.px.join() === '4,1,5,2,6,3', '시계 방향 돌리기');
  ok(O.rotCCW(O.rotCW(fl)).px.join() === fl.px.join(), '돌리고 되돌리기');
  ok(O.shift(Uint32Array.from([1, 2, 3, 4]), 2, 2, 1, 0).join() === '2,1,4,3', '밀기');
}

// ── 3. 모델: 레이어·프레임·크기 ──
{
  const d = M.newDoc(8, 8);
  const c = new Uint32Array(64); c[0] = M.col('#ff0000'); c[63] = M.col('#00ff00');
  d.cels[0][0] = c;
  M.addLayer(d, 1); M.addFrame(d, 1, 0);
  ok(d.cels[1][0] === c && d.cels[1][1] === null, '프레임 복제는 참조 공유');
  const snap = M.snapshot(d);
  M.resizeCanvas(d, 16, 12, 0, 0);
  ok(d.w === 16 && d.cels[0][0][0] === c[0] && d.cels[0][0][7 * 16 + 7] === c[63], '크기 늘리기 (왼쪽 위 고정)');
  ok(d.cels[1][0] === d.cels[0][0], '크기 바꿔도 공유 유지');
  M.restore(d, snap);
  ok(d.w === 8 && d.cels[0][0] === c, '되돌리기 사진');
  M.resizeCanvas(d, 8, 8, 1, 1); ok(d.cels[0][0] === c || O.sameCel(d.cels[0][0], c), '같은 크기');
  M.resizeCanvas(d, 10, 10, 1, 1); ok(d.cels[0][0][2 * 10 + 2] === c[0], '오른쪽 아래 고정');
  M.restore(d, snap);
  const top = new Uint32Array(64); top[0] = M.col('#0000ff'); top[1] = M.col('#0000ff');
  d.cels[0][1] = top; d.layers[1].opacity = 50;
  M.mergeDown(d, 1);
  ok(d.layers.length === 1 && M.rgb(d.cels[0][0][0]) === 0x800080 && d.cels[0][0][1] === top[1], '아래로 합치기 (반투명 섞기)');
  const rgba = M.composite(d, 0);
  ok(rgba[0] === 128 && rgba[3] === 255 && rgba[4 * 2 + 3] === 0, '합성');
  M.addLayer(d, 1); M.moveLayer(d, 1, 0);
  ok(d.cels[0][0] === null && d.cels[0][1] !== null, '레이어 순서');
  ok(!M.removeLayer(M.newDoc(), 0), '마지막 레이어는 못 지움');
}

// ── 4. GIF ──
{
  // LZW 자체 왕복 (긴 데이터로 4096 사전 초기화까지)
  for (const [min, n] of [[2, 10], [2, 50000], [8, 100000], [4, 1], [3, 9000]]) {
    const idx = new Uint8Array(n);
    for (let i = 0; i < n; i++) idx[i] = (i % 97 < 40 ? (i >> 5) : rnd(1 << min)) % (1 << min);
    const out = lzwDecode(lzwEncode(idx, min), min, n);
    ok(out.join() === idx.join(), `LZW 왕복 min${min} n${n}`);
  }
  const dir = mkdtempSync(join(tmpdir(), 'pxgif-'));
  const cases = [];
  // (가) 색 적은 애니메이션 + 투명
  {
    const w = 17, h = 11, frames = [];
    for (let f = 0; f < 4; f++) {
      const a = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        if ((i + f) % 5 === 0) continue;
        const c = [[255, 0, 0], [0, 200, 80], [30, 20, 60], [255, 159, 192]][(i + f) % 4];
        a.set([...c, 255], i * 4);
      }
      frames.push({ rgba: a, delay: 100 + f * 50 });
    }
    cases.push(['small', w, h, frames, true]);
  }
  // (나) 색이 많은 그림 (프레임마다 색표, 줄임)
  {
    const w = 64, h = 48, frames = [];
    for (let f = 0; f < 2; f++) {
      const a = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a.set([x * 4, y * 5, (x + y + f * 40) % 256, 255], (y * w + x) * 4);
      frames.push({ rgba: a, delay: 80 });
    }
    cases.push(['many', w, h, frames, false]);
  }
  // (다) 한 장, 큰 그림 (LZW 사전 초기화가 일어나게)
  {
    const w = 256, h = 256, a = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { const v = rnd(200); a.set([v, (v * 7) & 255, (v * 13) & 255, 255], i * 4); }
    cases.push(['big', w, h, [{ rgba: a, delay: 0 }], true]);
  }
  // (라) 예시 그림 확대
  {
    const d = sampleDoc(SAMPLES.findIndex((s) => s.frames > 1));
    const sc = 4, w = d.w * sc, h = d.h * sc, frames = [];
    for (let f = 0; f < d.frames.length; f++) {
      const src = M.composite(d, f), a = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = ((y / sc | 0) * d.w + (x / sc | 0)) * 4; a.set(src.subarray(j, j + 4), (y * w + x) * 4); }
      frames.push({ rgba: a, delay: M.frameMs(d, f) });
    }
    cases.push(['sample', w, h, frames, true]);
  }
  for (const [name, w, h, frames, exact] of cases) {
    const g = encodeGif({ w, h, frames });
    // 구조: 머리, 논리 화면, 끝 표시
    ok(String.fromCharCode(...g.subarray(0, 6)) === 'GIF89a', name + ' 머리');
    ok((g[6] | (g[7] << 8)) === w && (g[8] | (g[9] << 8)) === h, name + ' 크기');
    ok(g[g.length - 1] === 0x3b, name + ' 끝 표시');
    const back = decodeGif(g);
    ok(back.frames.length === frames.length && back.w === w && back.h === h, name + ' 프레임 수');
    let maxErr = 0, alphaOk = true;
    back.frames.forEach((fr, f) => {
      const a = frames[f].rgba;
      for (let i = 0; i < w * h * 4; i += 4) {
        const ta = a[i + 3] >= 128;
        if (ta !== (fr.rgba[i + 3] === 255)) alphaOk = false;
        if (ta) for (let k = 0; k < 3; k++) maxErr = Math.max(maxErr, Math.abs(a[i + k] - fr.rgba[i + k]));
      }
      ok(Math.abs(fr.delay - Math.max(20, Math.round((frames[f].delay || 100) / 10) * 10)) < 1, `${name} 지연 ${f}`);
    });
    ok(alphaOk, name + ' 투명 칸');
    ok(exact ? maxErr === 0 : maxErr < 40, `${name} 색 오차 ${maxErr}`);
    const file = join(dir, name + '.gif');
    writeFileSync(file, g);
    // PIL로 읽어 보기
    try {
      const py = `
import sys
from PIL import Image, ImageSequence
im = Image.open(sys.argv[1])
fr = [f.convert('RGBA') for f in ImageSequence.Iterator(im)]
print(len(fr), im.size[0], im.size[1], im.info.get('loop'))
for f in fr:
    print(' '.join('%d,%d,%d,%d' % p for p in list(f.getdata())[:: max(1, (im.size[0]*im.size[1])//97)]))
`;
      const out = execFileSync('python3', ['-W', 'ignore', '-c', py, file]).toString().trim().split('\n');
      const [cnt, pw, ph, loop] = out[0].split(' ');
      ok(+cnt === frames.length && +pw === w && +ph === h, `${name} PIL 프레임·크기 (${out[0]})`);
      if (frames.length > 1) ok(loop === '0', name + ' PIL 무한 반복');
      const step = Math.max(1, (w * h) / 97 | 0);
      let bad = 0;
      out.slice(1).forEach((line, f) => line.split(' ').forEach((p, k) => {
        const [r, gg, b, a] = p.split(',').map(Number), i = k * step * 4, src = back.frames[f].rgba;
        if ((a > 127) !== (src[i + 3] === 255)) bad++;
        else if (a > 127 && (r !== src[i] || gg !== src[i + 1] || b !== src[i + 2])) bad++;
      }));
      ok(bad === 0, `${name} PIL과 내 디코더가 같은 칸 (${bad}곳 다름)`);
    } catch (e) { console.log('  (PIL 검사 건너뜀: ' + e.message.split('\n')[0] + ')'); }
  }
  console.log('  GIF 파일: ' + dir);
}

// ── 5. 편집기: 되돌리기·선택 조각 ──
{
  const ed = new Editor(M.newDoc(16, 16));
  const R = M.col('#ff0000');
  ed.color = R;
  ed.down(0, 0); ed.move(5, 0); ed.up();
  ok(ed.cel.filter((v) => v).length === 6 && ed.hist.length === 1, '펜 한 번 = 기록 하나');
  const c1 = ed.cel;
  ed.size = 2; ed.down(8, 8); ed.up(); ed.size = 1;
  ok(ed.cel.filter((v) => v).length === 10 && c1.filter((v) => v).length === 6, '기록된 그림은 안 바뀜 (복사해서 그림)');
  ed.undo(); ok(ed.cel === c1, '되돌리기');
  ed.redo(); ok(ed.cel.filter((v) => v).length === 10, '다시 하기');
  ed.undo(); ed.undo(); ok(ed.cel === null && !ed.undo(), '처음까지 되돌리기');
  ed.redo(); ed.redo();
  // 같은 자리에 같은 색이면 기록 안 함
  ed.down(0, 0); ed.up(); ok(ed.hist.length === 2, '바뀐 게 없으면 기록 안 함');
  // 도형 + 대칭
  ed.tool = 'rect'; ed.sym = { x: true, y: false };
  ed.down(1, 10); ed.move(3, 12); ed.up();
  ok(ed.cel[10 * 16 + 14] === R && ed.cel[12 * 16 + 12] === R && ed.cel[11 * 16 + 13] === 0, '대칭 네모 테두리');
  ed.sym = { x: false, y: false };
  // 선택 → 옮기기 → 놓기
  ed.tool = 'select';
  ed.down(0, 0); ed.move(5, 0); ed.up();
  ok(ed.sel && ed.sel.w === 6 && ed.sel.h === 1, '선택');
  ed.down(2, 0); ed.move(2, 4); ed.up();
  ok(ed.float && ed.float.y === 4 && ed.cel[0] === 0, '선택한 곳 끌면 떠서 옮겨짐');
  ed.commitFloat();
  ok(!ed.float && ed.cel[4 * 16] === R && ed.cel[0] === 0, '놓기');
  const n = ed.hist.length;
  ed.undo(); ok(ed.cel[0] === R && ed.cel[4 * 16] === 0 && ed.hist.length === n - 1, '옮기기 되돌리기');
  ed.redo();
  // 돌리기: 6×1 → 1×6
  ed.sel = { x: 0, y: 4, w: 6, h: 1 };
  ed.transform('cw');
  ok(ed.float.w === 1 && ed.float.h === 6, '돌리기');
  ed.cancelFloat(); ok(ed.cel[4 * 16 + 5] === R, '떠 있는 조각 취소');
  // 복사·붙여넣기
  ed.sel = { x: 0, y: 4, w: 6, h: 1 };
  ed.copy(); ed.sel = { x: 0, y: 14, w: 1, h: 1 }; ed.paste(); ed.commitFloat();
  ok(ed.cel[14 * 16 + 5] === R && ed.cel[4 * 16 + 5] === R, '복사·붙여넣기');
  // 구조 바꾸기 되돌리기
  ed.structural(() => { ed.l = M.addLayer(ed.doc, 1); });
  ed.structural(() => { ed.f = M.addFrame(ed.doc, 1, 0); });
  ok(ed.doc.layers.length === 2 && ed.doc.frames.length === 2 && ed.f === 1, '레이어·프레임 추가');
  ed.undo(); ed.undo();
  ok(ed.doc.layers.length === 1 && ed.doc.frames.length === 1 && ed.f === 0 && ed.l === 0, '구조 되돌리기');
  // 스포이드
  ed.tool = 'picker'; ed.down(0, 14); ed.up();
  ok(ed.color === R, '스포이드');
  ed.down(15, 0); ok(ed.color === 0, '빈 곳은 투명');
  // 채우기 + 대칭
  ed.tool = 'fill'; ed.color = M.col('#00ff00');
  const h0 = ed.hist.length; ed.down(15, 0); ok(ed.hist.length === h0 + 1, '채우기 기록');
}

// ── 6. 가져오기·내보내기 계산 ──
{
  // 4×4 그림을 2×2로: 칸마다 평균, 반 넘게 투명하면 투명
  const src = new Uint8ClampedArray(4 * 4 * 4);
  const set = (x, y, r, g, b, a) => src.set([r, g, b, a], (y * 4 + x) * 4);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) set(x, y, 255, 0, 0, 255);
  set(2, 0, 0, 0, 255, 255); set(3, 0, 0, 0, 255, 255); set(2, 1, 0, 0, 255, 255);
  set(0, 2, 0, 255, 0, 255);
  for (let y = 2; y < 4; y++) for (let x = 2; x < 4; x++) set(x, y, 100, 100, 100, 255);
  const c = fitImage(src, 4, 4, 8, 8, { fit: 'stretch' });
  ok(c[0] === M.col('#ff0000'), '늘이기 (2배)');
  const s = fitImage(src, 4, 4, 2, 2, { fit: 'stretch' });
  ok(s[0] === M.col('#ff0000') && s[1] === M.col('#0000ff') && s[2] === 0 && s[3] === M.col('#646464'), '줄이기 평균·투명: ' + [...s].map(M.hex));
  const q = fitImage(src, 4, 4, 4, 4, { fit: 'stretch', colors: 2 });
  ok(new Set([...q].filter((v) => v)).size <= 2, '색 줄이기');
  const d = sampleDoc(1);
  const sh = sheet(d, 2, 1);
  ok(sh.w === 32 && sh.h === 64, '시트 세로 배치');
  const back = docFromGif(gifOf(d, 1), 16, 16);
  ok(back.doc.frames.length === 2 && O.sameCel(back.doc.cels[1][0], (() => { const x = new Uint32Array(256); const r = M.composite(d, 1); for (let i = 0; i < 256; i++) if (r[i * 4 + 3]) x[i] = M.OPAQUE | (r[i * 4] << 16) | (r[i * 4 + 1] << 8) | r[i * 4 + 2]; return x; })()), 'GIF 내보내고 다시 가져오기');
  ok(back.doc.frames[0].k === 6 && back.doc.fps === 4, 'GIF 프레임 길이 되살리기 ' + back.doc.fps + ' ' + back.doc.frames.map((f) => f.k));
}

// ── 7. 예시 그림 ──
SAMPLES.forEach((s, i) => {
  const d = sampleDoc(i);
  ok(d.w >= M.MIN && d.h >= M.MIN && d.cels.every((r) => r.every((c) => !c || c.length === d.w * d.h)), '예시 ' + s.name);
  ok(sameDoc(d, decode(encode(d))) === '', '예시 왕복 ' + s.name);
});

console.log(fails ? `\n실패 ${fails}개 / 통과 ${oks}개` : `\n모두 통과 (${oks}개)`);
process.exit(fails ? 1 : 0);
