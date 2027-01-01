// 케모미미 집중 타이머: 잔잔한 곡 (assets/kemo/bgm.js로 연주, audio.js가 '잔잔한 곡'을 고르면 틈)
// 창가의 공부: 66 BPM 4박자 바장조, 사인파 종소리와 느린 펼친 화음, 드럼 없음. 8마디 A·B 한 바퀴.
const A = [
  { ch: 'Fmaj7', m: 'A5 - - - C6 - - -', b: 'F3 - - - - - - -' },
  { ch: 'Em7', m: 'G5 - - - E5 - - -', b: 'E3 - - - - - - -' },
  { ch: 'Dm7', m: 'F5 - - - A5 - G5 -', b: 'D3 - - - - - - -' },
  { ch: 'C', m: 'E5 - - - - - . .', b: 'C3 - - - - - - -' },
  { ch: 'Bb', m: 'D6 - - - C6 - Bb5 -', b: 'Bb2 - - - - - - -' },
  { ch: 'Am7', m: 'C6 - - - A5 - - -', b: 'A2 - - - - - - -' },
  { ch: 'Gm7', m: 'Bb5 - - - A5 - G5 -', b: 'G2 - - - - - - -' },
  { ch: 'C7', m: 'G5 - - - - - . .', b: 'C3 - - - - - - -' }
];
const B = [
  { ch: 'Fmaj7', m: 'C6 - - - A5 - - -', b: 'F3 - - - - - - -' },
  { ch: 'Am7', m: 'E6 - - - C6 - - -', b: 'A2 - - - - - - -' },
  { ch: 'Bb', m: 'D6 - - - F6 - D6 -', b: 'Bb2 - - - - - - -' },
  { ch: 'F', m: 'C6 - - - - - . .', b: 'F3 - - - - - - -' },
  { ch: 'Gm7', m: 'Bb5 - - - D6 - - -', b: 'G2 - - - - - - -' },
  { ch: 'Am7', m: 'C6 - - - E6 - - -', b: 'A2 - - - - - - -' },
  { ch: 'Bb', m: 'D6 - - - C6 - Bb5 -', b: 'Bb2 - - - - - - -' },
  { ch: 'C', m: 'A5 - - - G5 - . .', b: 'C3 - - - - - - -' }
];
export const SONG = { calm: true, bpm: 66, d: 'none', vol: 0.05, inst: { lead: 'bell', bass: 'sine', echo: 0.4, vib: 0, arp: { oct: 4, rate: 2, wave: 'sine', vol: 0.3 } }, bars: [...A, ...B] };
