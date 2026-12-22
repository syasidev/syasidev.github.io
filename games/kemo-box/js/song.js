// 보리의 상자 밀기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 느긋한 곰돌이 퍼즐: 100 BPM F장조, 세모파 멜로디, 살짝 스윙. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'F', m: 'A4 - C5 - F5 - E5 D5' },
  { ch: 'C', m: 'C5 - - - G4 - . .' },
  { ch: 'Dm', m: 'D5 - F5 - A5 - G5 F5' },
  { ch: 'Bb', m: 'F5 - D5 - Bb4 - . .' },
  { ch: 'F', m: 'A4 C5 F5 A5 G5 - F5 -' },
  { ch: 'C', m: 'E5 - G5 - C5 - . .' },
  { ch: 'Bb', m: 'D5 - C5 Bb4 A4 - G4 -' },
  { ch: 'C7', m: 'G4 - A4 - Bb4 - C5 -', b: 'fill' }
];
const B = [
  { ch: 'Bb', m: 'D5 - - F5 E5 D5 C5 -' },
  { ch: 'F', m: 'C5 - A4 - F4 - . .' },
  { ch: 'Gm', m: 'Bb4 - D5 - G5 - F5 E5' },
  { ch: 'C', m: 'E5 - - - C5 - . .' },
  { ch: 'Bb', m: 'D5 F5 Bb5 - A5 - G5 -' },
  { ch: 'Am', m: 'A5 - E5 - C5 - . .' },
  { ch: 'Gm7', m: 'Bb4 - A4 - G4 - E4 -' },
  { ch: 'C7', m: 'F4 - - - . . . .', b: 'fill' }
];
export const SONG = { bpm: 100, d: "soft", inst: {"lead": "triangle", "bass": "sine", "swing": 0.12}, bars: [...A, ...B] };
