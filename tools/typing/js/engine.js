// 타자 연습 진행 (노드에서도 돌아감).
// 입력창의 글을 '키 목록'으로 풀어서 목표 글의 키 목록과 자리마다 비교한다.
// 그래서 IME가 조합 중인 글자('한' → 다음 'ㅏ'에서 '하나')도 조합 단계가 목표와 맞으면 틀린 게 아니다.
import { keys, charSpans } from './hangul.js';

export const IDLE_MS = 5000;   // 이보다 오래 쉬면 그 동안은 시간에 안 넣음

export class Session {
  /** lines: 칠 글 줄 목록, lang: 'ko' | 'en' */
  constructor({ lines, lang = 'ko', mode = 'short', title = '', id = '' }) {
    Object.assign(this, { lines, lang, mode, title, id });
    this.idx = 0;
    this.ms = 0; this.last = null;
    this.typed = 0; this.errors = 0; this.correctDone = 0;
    this.keyStat = {};      // 키 → { n: 친 횟수, e: 틀린 횟수 }
    this.wrong = {};        // 목표 키 → { 잘못 친 키: 횟수 }
    this.extra = 0;         // 줄 끝을 넘어 더 친 키
    this.lineLog = [];      // 줄마다 { keys, ok, ms }
    this.done = false;
    this.setLine();
  }
  setLine() {
    const text = this.lines[this.idx];
    this.text = text;
    this.T = keys(text);
    this.spans = charSpans(text);
    this.K = [];
    this.lineStart = { ms: this.ms, typed: this.typed, errors: this.errors };
  }

  /**
   * 입력창 값이 바뀔 때. now = ms 시각.
   * 돌려줌: { advance } — 줄 끝에서 띄어쓰기를 치면 true (그 띄어쓰기는 안 셈)
   */
  input(value, now) {
    if (this.done) return { advance: false };
    let K = keys(value, this.lang);
    let advance = false;
    const T = this.T;
    if (K.length > T.length && K.length >= 1 && K[K.length - 1] === ' ' && T[T.length - 1] !== ' ' && K.length - 1 >= T.length) {
      K = K.slice(0, K.length - 1);   // 줄 끝 띄어쓰기 = 다음 줄
      advance = true;
    }
    if (this.last == null) this.last = now;
    else { this.ms += Math.min(Math.max(0, now - this.last), IDLE_MS); this.last = now; }
    const prev = this.K;
    let p = 0;
    while (p < prev.length && p < K.length && prev[p] === K[p]) p++;
    for (let j = p; j < K.length; j++) this.count(T[j], K[j]);
    this.K = K;
    return { advance };
  }
  count(exp, got) {
    this.typed++;
    if (exp === undefined) { this.errors++; this.extra++; return; }
    const s = this.keyStat[exp] || (this.keyStat[exp] = { n: 0, e: 0 });
    s.n++;
    if (got !== exp) {
      this.errors++; s.e++;
      const w = this.wrong[exp] || (this.wrong[exp] = {});
      w[got] = (w[got] || 0) + 1;
    }
  }
  /** 지금 줄에서 맞게 친 키 수 */
  lineCorrect() {
    let n = 0;
    for (let j = 0; j < this.K.length && j < this.T.length; j++) if (this.K[j] === this.T[j]) n++;
    return n;
  }
  /** 처음으로 틀린 자리 (없으면 -1) */
  firstError() {
    for (let j = 0; j < this.K.length; j++) if (this.K[j] !== this.T[j]) return j;
    return -1;
  }
  /** 줄을 끝낼 수 있나 (목표 길이만큼 쳤나) */
  canFinish() { return this.K.length >= this.T.length; }
  /** 줄이 빈틈없이 맞나 */
  perfect() { return this.K.length === this.T.length && this.firstError() < 0; }
  /** 다음 줄로. 마지막 줄이면 done */
  next() {
    const ok = this.lineCorrect();
    this.correctDone += ok;
    this.lineLog.push({ keys: this.T.length, ok, ms: this.ms - this.lineStart.ms, typed: this.typed - this.lineStart.typed, errors: this.errors - this.lineStart.errors });
    if (this.idx + 1 >= this.lines.length) { this.done = true; this.K = []; return false; }
    this.idx++;
    this.setLine();
    return true;
  }
  /** 글자마다 상태: 'ok' 맞음 · 'bad' 틀림 · 'cur' 치는 중(조합 단계가 맞음) · 'next' 다음 · '' 아직 */
  charStates() {
    const K = this.K, T = this.T, err = this.firstError() >= 0;
    return this.spans.map(([a, b]) => {
      if (K.length <= a) return K.length === a && !err ? 'next' : '';
      for (let j = a; j < b && j < K.length; j++) if (K[j] !== T[j]) return 'bad';
      return K.length >= b ? 'ok' : 'cur';
    });
  }
  /** 다음에 누를 키: 목표 키, 'BS'(지우기), 'ENTER'(다음 줄) */
  nextKey() {
    if (this.firstError() >= 0) return 'BS';
    if (this.K.length < this.T.length) return this.T[this.K.length];
    return 'ENTER';
  }
  correct() { return this.correctDone + (this.done ? 0 : this.lineCorrect()); }
  /** 분당 타수 (맞게 친 키 ÷ 분) */
  cpm() { return this.ms < 1500 ? 0 : Math.round(this.correct() / (this.ms / 60000)); }
  acc() { return this.typed ? (this.typed - this.errors) / this.typed : 1; }
  progress() {
    const total = this.lines.reduce((s, l) => s + keys(l).length, 0);
    let before = 0;
    for (let i = 0; i < this.idx; i++) before += keys(this.lines[i]).length;
    return total ? Math.min(1, (before + (this.done ? 0 : Math.min(this.K.length, this.T.length))) / total) : 1;
  }
  /** 끝난 뒤 결과 */
  result() {
    const cpm = this.cpm(), acc = this.acc();
    const wrong = Object.entries(this.wrong).map(([exp, got]) => ({
      exp, n: Object.values(got).reduce((a, b) => a + b, 0),
      got: Object.entries(got).sort((a, b) => b[1] - a[1])
    })).sort((a, b) => b.n - a.n || (a.exp < b.exp ? -1 : 1));
    return {
      lang: this.lang, mode: this.mode, title: this.title, id: this.id,
      ms: Math.round(this.ms), typed: this.typed, errors: this.errors, correct: this.correct(),
      cpm, wpm: Math.round(cpm / 5), acc, wrong, weak: weakKeys(this.keyStat), keyStat: this.keyStat,
      lines: this.lineLog.map((l) => ({ cpm: l.ms > 500 ? Math.round(l.ok / (l.ms / 60000)) : 0, acc: l.typed ? (l.typed - l.errors) / l.typed : 1 }))
    };
  }
}

/** 약한 키: 틀린 비율이 높은 순 (적게 친 키는 믿을 수 없어서 가중치를 둠) */
export function weakKeys(stat, minN = 3, limit = 6) {
  return Object.entries(stat)
    .filter(([k, s]) => k !== ' ' && s.n >= minN && s.e > 0)
    .map(([k, s]) => ({ k, n: s.n, e: s.e, rate: s.e / s.n, score: (s.e + 0.5) / (s.n + 3) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** 키 통계 합치기 (기록에 쌓을 때) */
export function mergeStat(into, add) {
  for (const [k, s] of Object.entries(add)) {
    const t = into[k] || (into[k] = { n: 0, e: 0 });
    t.n += s.n; t.e += s.e;
  }
  return into;
}
