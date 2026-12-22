// 토토의 정원: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 오르골 정원: 72 BPM 3박자 다장조, 종소리와 펼친 화음, 드럼 없음. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'C', m: 'E6 - D6 - C6 -' },
  { ch: 'G', m: 'D6 - - - G5 -' },
  { ch: 'Am', m: 'C6 - B5 - A5 -' },
  { ch: 'Em', m: 'B5 - - - . .' },
  { ch: 'F', m: 'A5 - C6 - F6 -' },
  { ch: 'C', m: 'E6 - D6 - C6 -' },
  { ch: 'Dm', m: 'D6 - E6 - F6 -' },
  { ch: 'G', m: 'D6 - - - . .' }
];
const B = [
  { ch: 'C', m: 'G6 - E6 - C6 -' },
  { ch: 'Am', m: 'E6 - C6 - A5 -' },
  { ch: 'F', m: 'F6 - E6 - D6 -' },
  { ch: 'G', m: 'D6 - - - B5 -' },
  { ch: 'Em', m: 'G6 - E6 - B5 -' },
  { ch: 'Am', m: 'C6 - E6 - A6 -' },
  { ch: 'F', m: 'G6 - F6 - D6 -' },
  { ch: 'G', m: 'B5 - - - . .' }
];
export const SONG = { calm: true, bpm: 72, beat: 3, d: "none", inst: {"lead": "bell", "bass": "sine", "echo": 0.35, "arp": {"oct": 4, "rate": 2, "wave": "sine", "vol": 0.35}}, bars: [...A, ...B] };
