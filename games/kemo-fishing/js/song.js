// 토토의 낚시 일기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 잔잔한 호숫가 왈츠: 88 BPM 3박자 바장조, 사인파, 긴 메아리. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'F', m: 'A4 - C5 - F5 -' },
  { ch: 'F', m: 'E5 - - - C5 -' },
  { ch: 'Bb', m: 'D5 - F5 - Bb5 -' },
  { ch: 'F', m: 'A5 - - - . .' },
  { ch: 'Dm', m: 'F5 - E5 - D5 -' },
  { ch: 'Bb', m: 'D5 - C5 - Bb4 -' },
  { ch: 'C', m: 'C5 - D5 - E5 -' },
  { ch: 'C7', m: 'G5 - - - . .' }
];
const B = [
  { ch: 'F', m: 'A5 - G5 - F5 -' },
  { ch: 'Am', m: 'E5 - - - C5 -' },
  { ch: 'Bb', m: 'D5 - C5 - Bb4 -' },
  { ch: 'F', m: 'A4 - - - F4 -' },
  { ch: 'Gm', m: 'G4 - Bb4 - D5 -' },
  { ch: 'C', m: 'E5 - G5 - C6 -' },
  { ch: 'Bb', m: 'A5 - G5 - E5 -' },
  { ch: 'C7', m: 'E5 - - - . .' }
];
export const SONG = { calm: true, bpm: 88, beat: 3, d: "wsoft", inst: {"lead": "sine", "bass": "triangle", "echo": 0.42}, bars: [...A, ...B] };
