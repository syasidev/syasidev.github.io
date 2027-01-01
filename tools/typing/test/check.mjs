// node tools/typing/test/check.mjs — 한글 분해·조합, 타수 계산, IME 조합 단계 판정 확인
import * as H from '../js/hangul.js';
import { Session } from '../js/engine.js';
import * as TX from '../js/texts.js';
import * as D from '../js/drill.js';

let fail = 0, n = 0;
const eq = (a, b, msg) => { n++; const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { fail++; console.log('✗', msg, '\n   got ', JSON.stringify(a), '\n   want', JSON.stringify(b)); } };

// 1. 분해: 알려진 값
const K = (s) => H.keys(s).join('');
eq(K('가'), 'ㄱㅏ', '가');
eq(K('한글'), 'ㅎㅏㄴㄱㅡㄹ', '한글');
eq(K('닭'), 'ㄷㅏㄹㄱ', '겹받침 ㄺ');
eq(K('값'), 'ㄱㅏㅂㅅ', '겹받침 ㅄ');
eq(K('앉'), 'ㅇㅏㄴㅈ', '겹받침 ㄵ');
eq(K('않'), 'ㅇㅏㄴㅎ', '겹받침 ㄶ');
eq(K('삶'), 'ㅅㅏㄹㅁ', '겹받침 ㄻ');
eq(K('넓'), 'ㄴㅓㄹㅂ', '겹받침 ㄼ');
eq(K('곬'), 'ㄱㅗㄹㅅ', '겹받침 ㄽ');
eq(K('핥'), 'ㅎㅏㄹㅌ', '겹받침 ㄾ');
eq(K('읊'), 'ㅇㅡㄹㅍ', '겹받침 ㄿ');
eq(K('싫'), 'ㅅㅣㄹㅎ', '겹받침 ㅀ');
eq(K('몫'), 'ㅁㅗㄱㅅ', '겹받침 ㄳ');
eq(K('과'), 'ㄱㅗㅏ', '겹모음 ㅘ');
eq(K('왜'), 'ㅇㅗㅐ', '겹모음 ㅙ');
eq(K('외'), 'ㅇㅗㅣ', '겹모음 ㅚ');
eq(K('워'), 'ㅇㅜㅓ', '겹모음 ㅝ');
eq(K('웨'), 'ㅇㅜㅔ', '겹모음 ㅞ');
eq(K('위'), 'ㅇㅜㅣ', '겹모음 ㅟ');
eq(K('의'), 'ㅇㅡㅣ', '겹모음 ㅢ');
eq(K('얘'), 'ㅇㅒ', 'ㅒ는 한 키');
eq(K('꽃'), 'ㄲㅗㅊ', '쌍자음은 한 키');
eq(K('괜찮'), 'ㄱㅗㅐㄴㅊㅏㄴㅎ', '괜찮');
eq(K(String.fromCharCode(0xac00 + 3 * 588 + 16 * 28 + 10)), 'ㄷㅜㅣㄹㅁ', 'ㅟ + ㄻ 한 글자');
eq(K('ㄳ'), 'ㄱㅅ', '낱자 ㄳ');
eq(K('ㅢ'), 'ㅡㅣ', '낱자 ㅢ');
eq(K('\u1112\u1161\u11ab'), 'ㅎㅏㄴ', '조합형(NFD) 한');
eq(K('Hi!'), 'Hi!', '영문');
eq(H.keys('gksrmf', true).join(''), 'ㅎㅏㄴㄱㅡㄹ', '한/영 안 바꾼 영문 → 자모');
eq(H.compose(H.keys('gksrmf', true)), '한글', '영문 → 한글 조합');
eq(H.compose([...'ㄷㅏㄹㄱㅇㅣ']), '닭이', '조합: 닭이');
eq(H.compose([...'ㄷㅏㄹㄱㅣ']), '달기', '조합: 받침이 넘어감');
eq(H.compose([...'ㅇㅏㄴㅈㅇㅏ']), '앉아', '조합: 앉아');
eq(H.compose([...'ㄱㅅ']), 'ㄳ', '조합: 낱자 겹자음');
eq(H.compose([...'ㄱㅅㅏ']), 'ㄱ사', '조합: ㄳ + 모음');
eq(H.compose([...'ㅗㅏ']), 'ㅘ', '조합: 낱자 겹모음');
eq(H.compose([...'ㄸㅏㄸ']), '따ㄸ', '조합: ㄸ은 받침이 아님');

// 2. 모든 글감: 분해 → 조합 = 원래 글, 모든 키를 칠 수 있음
const all = [...TX.KO_WORDS, ...TX.KO_PROVERBS, ...TX.KO_SENTENCES, ...TX.KO_STORIES.flatMap((s) => s.lines)];
let back = 0, unk = new Set();
for (const s of all) if (H.compose(H.keys(s)) !== s) back++;
for (const s of [...all, ...TX.EN_WORDS, ...TX.EN_PROVERBS, ...TX.EN_SENTENCES, ...TX.EN_STORIES.flatMap((s) => s.lines)])
  for (const k of H.keys(s)) if (!H.physKey(k)) unk.add(k);
eq(back, 0, '글감 분해→조합');
eq([...unk], [], '칠 수 없는 글자');
eq(TX.KO_STORIES.length, 10, '한글 이야기 10편');
eq(TX.EN_STORIES.length, 10, '영어 이야기 10편');

// 3. IME 흉내: 키를 하나씩 넣을 때 입력창 값 = 지금까지 키를 조합한 글
function imeType(sess, ks, t0 = 0, dt = 200) {
  let t = t0;
  const states = [];
  for (let i = 1; i <= ks.length; i++) {
    t += dt;
    sess.input(H.compose(ks.slice(0, i)), t);
    states.push(sess.charStates());
  }
  return t;
}
for (const s of ['하나', '안녕하세요', '닭이 울었다.', '괜찮아, 천천히 해도 늦지 않아.', '앉아서 읽은 책', '의자에 앉은 외국인']) {
  const sess = new Session({ lines: [s], lang: 'ko' });
  const T = H.keys(s);
  let anyBad = false;
  for (let i = 1; i <= T.length; i++) {
    sess.input(H.compose(T.slice(0, i)), i * 100);
    if (sess.charStates().includes('bad')) anyBad = true;
  }
  eq({ anyBad, errors: sess.errors, typed: sess.typed, perfect: sess.perfect() }, { anyBad: false, errors: 0, typed: T.length, perfect: true }, 'IME 단계마다 맞음: ' + s);
}
// '한'을 치는 중인 '하나': 첫 글자 ok, 둘째는 cur
{
  const s = new Session({ lines: ['하나'], lang: 'ko' });
  s.input('ㅎ', 0); eq(s.charStates(), ['cur', ''], 'ㅎ');
  s.input('하', 100); eq(s.charStates(), ['ok', 'next'], '하');
  s.input('한', 200); eq(s.charStates(), ['ok', 'cur'], '한 (조합 중, 나의 ㄴ)');
  eq(s.nextKey(), 'ㅏ', '다음 키 ㅏ');
  s.input('하나', 300); eq(s.charStates(), ['ok', 'ok'], '하나');
  eq(s.nextKey(), 'ENTER', '끝나면 ENTER');
}
// 틀린 자모: 빨강 + 지우기 안내, 고치면 다시 맞음
{
  const s = new Session({ lines: ['고래'], lang: 'ko' });
  s.input('ㄱ', 0); s.input('거', 100);
  eq(s.charStates(), ['bad', ''], '고 자리에 거');
  eq(s.nextKey(), 'BS', '틀리면 지우기');
  s.input('ㄱ', 200); s.input('고', 300); s.input('골', 400); s.input('고래', 500);
  eq(s.charStates(), ['ok', 'ok'], '고쳐서 고래');
  eq({ typed: s.typed, errors: s.errors }, { typed: 5, errors: 1 }, '친 키 5 (ㄱ은 지우지 않았음), 틀림 1');
  eq(s.wrong, { 'ㅗ': { 'ㅓ': 1 } }, '틀린 자모: ㅗ 자리에 ㅓ');
  eq(Math.round(s.acc() * 100), 80, '정확도 4/5');
}
// 휴대폰 키보드가 단어를 통째로 바꿔 넣어도(같은 키) 두 번 세지 않음
{
  const s = new Session({ lines: ['나무'], lang: 'ko' });
  s.input('ㄴ', 0); s.input('나', 100); s.input('남', 200); s.input('나무', 300);
  s.input('', 310); s.input('나무', 320);   // 지웠다가 다시 넣는 키보드 (삼성 키보드 흉내)
  eq(s.typed, 4 + 4, '지우고 다시 넣으면 다시 셈');
  const s2 = new Session({ lines: ['나무'], lang: 'ko' });
  s2.input('ㄴ', 0); s2.input('나', 100); s2.input('남', 200); s2.input('나무', 300); s2.input('나무', 310);
  eq(s2.typed, 4, '같은 값이 또 와도 안 셈');
}
// 줄 끝 띄어쓰기 = 다음 줄, 띄어쓰기는 안 셈
{
  const s = new Session({ lines: ['가', '나'], lang: 'ko' });
  s.input('ㄱ', 0); s.input('가', 100);
  const r = s.input('가 ', 200);
  eq(r.advance, true, '줄 끝 띄어쓰기');
  eq(s.errors, 0, '띄어쓰기는 틀린 걸로 안 셈');
  s.next();
  eq(s.idx, 1, '다음 줄');
}
// 타수: 분당 맞게 친 자모 수. '안녕하세요'(12타)를 6초에 = 120타
{
  const s = new Session({ lines: ['안녕하세요'], lang: 'ko' });
  const T = H.keys('안녕하세요');
  for (let i = 1; i <= T.length; i++) s.input(H.compose(T.slice(0, i)), (i - 1) * (6000 / 11));
  s.next();
  eq(s.result().cpm, 120, '12타 / 6초 = 120타');
  eq(s.result().acc, 1, '정확도 100%');
}
// 오래 쉬면 그 시간은 5초까지만
{
  const s = new Session({ lines: ['가나'], lang: 'ko' });
  s.input('ㄱ', 0); s.input('가', 1000); s.input('간', 60000); s.input('가나', 61000);
  eq(s.ms, 1000 + 5000 + 1000, '쉰 시간은 5초까지');
}
// 영어: 글자마다 1타, WPM = 타수/5
{
  const s = new Session({ lines: ['Hello world'], lang: 'en' });
  const t = 'Hello world';
  for (let i = 1; i <= t.length; i++) s.input(t.slice(0, i), (i - 1) * 600);
  s.next();
  const r = s.result();
  eq([r.correct, r.cpm, r.wpm], [11, 110, 22], '영어 11타 / 6초');
}
// 자리 연습 낱자 줄: IME가 'ㄹㅓ'를 '러'로 붙여도 맞음
{
  const s = new Session({ lines: ['ㄹㅓ ㅏㅣ'], lang: 'ko' });
  s.input('ㄹ', 0); s.input('러', 100); s.input('러 ', 200); s.input('러 ㅏ', 300); s.input('러 ㅏㅣ', 400);
  eq([s.errors, s.perfect()], [0, true], '낱자 줄 조합');
}
// 한/영을 안 바꾸고 영문으로 친 한글
{
  const s = new Session({ lines: ['한글'], lang: 'ko' });
  s.input('g', 0); s.input('gk', 100); s.input('gks', 200); s.input('gksr', 300); s.input('gksrm', 400); s.input('gksrmf', 500);
  eq([s.errors, s.perfect()], [0, true], '영문으로 친 한글');
}
// 영어 연습에서 한글 자판 그대로 친 글 (ㅗ디ㅣㅐ = hello)
{
  const s = new Session({ lines: ['hello'], lang: 'en' });
  s.input('ㅗ', 0); s.input('ㅗㄷ', 100); s.input('ㅗ디', 200); s.input('ㅗ디ㅣ', 400); s.input('ㅗ디ㅣㅐ', 500);
  eq([s.errors, s.perfect()], [0, true], '한글 자판으로 친 영어');
}
// 약한 키
{
  const s = new Session({ lines: ['ㅔㅔㅔㅔ ㅐㅐㅐㅐ'], lang: 'ko' });
  const typed = 'ㅔㅐㅔㅔ ㅐㅐㅐㅐ';
  for (let i = 1; i <= typed.length; i++) s.input(typed.slice(0, i), i * 100);
  const w = s.result().weak;
  eq(w[0] && w[0].k, 'ㅔ', '약한 키 ㅔ');
}
// 자리 연습 판: 모든 단계에서 줄이 생기고, 칠 수 없는 글자가 없음
for (const lang of ['ko', 'en'])
  for (let i = 0; i < D.STAGES[lang].length; i++) {
    const L = D.drillLines(lang, i, 7);
    const bad = L.flatMap((l) => H.keys(l)).filter((k) => !H.physKey(k));
    eq([L.length >= 4, bad], [true, []], `자리 연습 ${lang} ${i}`);
  }

console.log(`${n - fail}/${n} 통과`);
process.exit(fail ? 1 : 0);
