// 알려진 점수로 계산을 확인: node tools/mahjong-score/test/check.mjs
import { score, tableCell, waits } from '../js/score.js';
import { parseHand, formatHand } from '../js/notation.js';
import { parse } from '../../nanikiru/js/mahjong.js';
import { makePractice } from '../js/practice.js';

let pass = 0, fail = 0;
function H(nota, o = {}, set = {}) {
  const p = parseHand(nota);
  const inp = Object.assign({ round: 0, seat: 1, dora: [], ura: [], honba: 0, kyoutaku: 0 }, p, o);
  if (o.dora) inp.dora = parse(o.dora); if (o.ura) inp.ura = parse(o.ura);
  if (o.aka != null) inp.aka = o.aka;
  return score(inp, set);
}
function ok(name, r, want) {
  const b = r.best || {};
  const got = { han: b.han, fu: b.fu, ym: b.yakuman, pay: b.pay && b.pay.text, total: b.pay && b.pay.total, err: r.ok ? undefined : r.error, form: b.form };
  const bad = Object.keys(want).filter((k) => (k === 'err' ? !String(got.err || '').includes(want.err) : got[k] !== want[k]));
  if (bad.length) { fail++; console.log('✗', name, 'want', want, 'got', got, (b.yaku || []).map((y) => y.name + y.han).join(' '), (b.fuList || []).map((f) => f.name + f.fu).join(' ')); }
  else pass++;
}

// 핑후
ok('핑후 쯔모 20부 2판', H('123m456p55m789s23s+4s', { tsumo: true }), { han: 2, fu: 20, pay: '400/700' });
ok('핑후 론 30부 1판', H('123m456p55m789s23s+4s'), { han: 1, fu: 30, pay: '1000' });
ok('친 핑후 론', H('123m456p55m789s23s+4s', { seat: 0 }), { pay: '1500' });
// 치또이츠
ok('치또이츠 론 25부 2판', H('1133m55779p22s44z+9p'), { han: 2, fu: 25, pay: '1600', form: 'chiitoi' });
ok('치또이츠 친 론', H('1133m55779p22s44z+9p', { seat: 0 }), { pay: '2400' });
ok('치또이츠 쯔모 25부 3판', H('1133m55779p22s44z+9p', { tsumo: true }), { han: 3, fu: 25, pay: '800/1600' });
// 40부 3판
ok('40부 3판 자 5200', H('111m234p57p345s99s+6p', { riichi: true, dora: '8s' }), { han: 3, fu: 40, pay: '5200' });
ok('40부 3판 친 7700', H('111m234p57p345s99s+6p', { riichi: true, dora: '8s', seat: 0 }), { han: 3, fu: 40, pay: '7700' });
// 30부 4판 / 키리아게
ok('30부 4판 자 7700', H('234m567m234p66s45s+3s', { riichi: true, dora: '1m' }), { han: 4, fu: 30, pay: '7700' });
ok('30부 4판 키리아게 8000', H('234m567m234p66s45s+3s', { riichi: true, dora: '1m' }, { kiriage: true }), { pay: '8000' });
ok('30부 4판 친 11600', H('234m567m234p66s45s+3s', { riichi: true, dora: '1m', seat: 0 }), { pay: '11600' });
ok('적도라 2장 → 6판 하네만', H('234m567m234p66s45s+3s', { riichi: true, dora: '1m', aka: 2 }), { han: 6, pay: '12000' });
ok('적도라 0 표기', H('234m067m234p66s45s+3s', { riichi: true }), { han: 4, pay: '7700' });
// 역만
ok('국사무쌍', H('119m19p19s123456z+7z'), { ym: 1, pay: '32000' });
ok('국사무쌍 13면', H('19m19p19s1234567z+1m'), { ym: 2, pay: '64000' });
ok('국사무쌍 13면 (더블 끔)', H('19m19p19s1234567z+1m', {}, { dbl: false }), { ym: 1, pay: '32000' });
ok('사암각 쯔모', H('111m333p555s77s22z+7s', { tsumo: true, seat: 2 }), { ym: 1, pay: '8000/16000' });
ok('사암각 샤보 론 → 산안커 또이또이', H('111m333p555s77s22z+7s', { seat: 2 }), { han: 4, fu: 50, pay: '8000' });
ok('사암각 단기 더블', H('111m333p555s777s2z+2z'), { ym: 2, pay: '64000' });
ok('사암각 단기 (더블 끔)', H('111m333p555s777s2z+2z', {}, { dbl: false }), { ym: 1, pay: '32000' });
ok('순정구련보등', H('1112345678999m+5m'), { ym: 2, pay: '64000' });
ok('구련보등', H('1113455678999m+2m'), { ym: 1, pay: '32000' });
ok('대삼원 자', H('555z666z77z123m99p+7z'), { ym: 1, pay: '32000' });
ok('대삼원 친', H('555z666z77z123m99p+7z', { seat: 0 }), { pay: '48000' });
ok('대사희', H('111z222z333z44z55m+4z'), { ym: 2, pay: '64000' });
ok('소사희', H('111z222z333z4z123m+4z'), { ym: 1 });
ok('자일색 치또이츠', H('1122334455667z+7z'), { ym: 1, pay: '32000' });
ok('녹일색', H('234s234s666s88s66z+8s'), { ym: 1, pay: '32000' });
ok('청노두 론', H('111m999m111p99p11s+9p'), { ym: 1, pay: '32000' });
ok('청노두 + 사암각 쯔모 = 더블', H('111m999m111p99p11s+9p', { tsumo: true }), { ym: 2, pay: '16000/32000' });
ok('사깡쯔', H('1z+1z 안깡1111m 깡9999p 안깡5555s 깡7777z'), { ym: 1 });
ok('천화', H('123m456p789s11z23s+4s', { tsumo: true, seat: 0, heaven: true }), { ym: 1, pay: '16000 모두' });
ok('지화', H('123m456p789s11z23s+4s', { tsumo: true, seat: 1, heaven: true }), { ym: 1, pay: '8000/16000' });
ok('대삼원 + 자일색 = 더블', H('555z666z77z111z22z+7z'), { ym: 2 });
// 부로
ok('혼일색 일기통관 장풍 (부로)', H('456m789m111z2z+2z 치123m', { seat: 2 }), { han: 4, fu: 30, pay: '7700' });
ok('쿠이탕 30부 1판', H('345m678m456s8p+8p 퐁222p'), { han: 1, fu: 30, pay: '1000' });
ok('쿠이탕 끔 → 역 없음', H('345m678m456s8p+8p 퐁222p', {}, { kuitan: false }), { err: '역이 없어요' });
ok('부로 핑후꼴 30부', H('567p234s66m78s+6s 치234m'), { han: 1, fu: 30, pay: '1000' });
ok('해저로월 부로', H('567p234s66m78s+9s 치234m', { tsumo: true, last: true }), { han: 1, fu: 30, pay: '300/500' });
ok('역 없음', H('567p234s11m78s+9s 치234m'), { err: '역이 없어요' });
ok('화료 아님', H('123m456p789s1234z+5z'), { err: '화료 모양이 아니에요' });
// 여러 역
ok('리치 핑후 이페코 탕야오 7700', H('223344m567p55s78s+6s', { riichi: true }), { han: 4, fu: 30, pay: '7700' });
ok('리치 핑후 이페코 3900', H('223344m567p55s78s+9s', { riichi: true }), { han: 3, fu: 30, pay: '3900' });
ok('량페코가 치또이츠보다 높음', H('223344m667788p5s+5s'), { han: 4, fu: 40, form: 'normal', pay: '8000' });
ok('친 핑후 쯔모 20부 4판', H('234m567m234p66s45s+3s', { tsumo: true, seat: 0, dora: '1m' }), { han: 4, fu: 20, pay: '2600 모두' }); // 핑후 쯔모는 20부
ok('친 쯔모 30부 3판', H('234m555p22s678s46s+5s', { tsumo: true, seat: 0, riichi: true }), { han: 3, fu: 30, pay: '2000 모두' });
ok('연풍 머리 4부 → 40부', H('234m555p678s46s11z+5s', { tsumo: true, seat: 0, riichi: true }), { fu: 40, pay: '1300 모두' });
ok('연풍 머리 2부 → 30부', H('234m555p678s46s11z+5s', { tsumo: true, seat: 0, riichi: true }, { renpu: 2 }), { fu: 30, pay: '1000 모두' });
ok('영상개화 안깡 60부', H('234m567m45s88p+6s 안깡9999p', { tsumo: true, rinshan: true }), { han: 2, fu: 60, pay: '1000/2000' });
ok('창깡', H('234m567m45s88p+6s 안깡9999p', { chankan: true }), { han: 1, fu: 70 });
ok('헤아림 역만', H('223344m567m88m67m+8m', { tsumo: true, riichi: true, dora: '1m' }), { han: 13, pay: '8000/16000' });
ok('헤아림 끔 → 삼배만', H('223344m567m88m67m+8m', { tsumo: true, riichi: true, dora: '1m' }, { kazoe: false }), { han: 13, pay: '6000/12000' });
ok('소삼원 혼일색 하네만', H('555z666z77z123m45m+6m'), { han: 7, pay: '12000' });
ok('찬타 40부 2판', H('123m789p111z99s78s+9s', { seat: 2, round: 1 }), { han: 2, fu: 40, pay: '2600' });
ok('삼색동순 일발 리치', H('123m123p123s456m9p+9p', { riichi: true, ippatsu: true }), { han: 4, fu: 40, pay: '8000' });
ok('본장 2 론', H('123m456p55m789s23s+4s', { honba: 2 }), { pay: '1000', total: 1600 });
ok('본장 2 쯔모 + 공탁 1', H('567p234s66m78s+9s 치234m', { tsumo: true, last: true, honba: 2, kyoutaku: 1 }), { pay: '300/500', total: 1100 + 600 + 1000 });
ok('샤보 대기 론은 명각 부수', H('234m567p678s22z33z+3z', { seat: 1, riichi: true }), { fu: 40 });
ok('뒷도라는 리치일 때만', H('123m456p55m789s23s+4s', { ura: '4m' }), { han: 1 });
ok('뒷도라', H('123m456p55m789s23s+4s', { ura: '4m', riichi: true }), { han: 4 });
ok('하저로어', H('123m456p55m789s23s+4s', { last: true }), { han: 2 });
ok('청일색 부로', H('234567789p9p+9p 치123p'), { han: 5, pay: '8000' });

// 점수표
const T = [[1, 30, 0, 0, '1000'], [3, 40, 0, 0, '5200'], [3, 40, 1, 0, '7700'], [2, 20, 0, 1, '400/700'], [4, 30, 0, 0, '7700'], [1, 110, 0, 0, '3600'], [2, 25, 0, 0, '1600'], [4, 20, 0, 1, '1300/2600'], [3, 70, 1, 1, '4000 모두']];
for (const [h, f, d, ts, w] of T) { const c = tableCell(h, f, !!d, !!ts); if (!c || c.text !== w) { fail++; console.log('✗ 표', h, f, d, ts, w, c && c.text); } else pass++; }
if (tableCell(1, 20, false, true) !== null || tableCell(2, 25, false, true) !== null) { fail++; console.log('✗ 없는 칸'); } else pass++;

// 표기 되돌리기
const st = parseHand('234m567m45s88p+6s 안깡9999p');
if (formatHand(st) !== '234567m88p45s+6s 안깡9999p') { fail++; console.log('✗ 표기', formatHand(st)); } else pass++;

// 기다리는 패
const w = waits(Object.assign({ round: 0, seat: 1, dora: [], ura: [] }, parseHand('1112345678999m')));
if (w.length !== 9) { fail++; console.log('✗ 구련 대기', w.length); } else pass++;

// 연습 문제: 모두 점수가 나와야 함
let bad = 0;
for (let i = 1; i <= 400; i++) for (const mode of ['hanfu', 'points']) for (const open of [false, true]) {
  const p = makePractice(i * 7919, { mode, open });
  if (!p || !p.r.ok) bad++;
}
if (bad) { fail++; console.log('✗ 연습 문제 실패', bad); } else pass++;

console.log(`통과 ${pass} · 실패 ${fail}`);
process.exit(fail ? 1 : 0);
