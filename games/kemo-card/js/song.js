// 케모미미 카드 모험: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 수수께끼 모험 행진: 118 BPM 라단조, 네모파. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Dm', m: 'D5 - A4 - D5 E5 F5 -' },
  { ch: 'Dm', m: 'E5 - D5 - A4 - . .' },
  { ch: 'Bb', m: 'F5 - D5 - Bb4 - D5 F5' },
  { ch: 'C', m: 'G5 - - - E5 - C5 -' },
  { ch: 'Dm', m: 'A5 - F5 - D5 - F5 A5' },
  { ch: 'Gm', m: 'Bb5 - A5 G5 F5 - D5 -' },
  { ch: 'A', m: 'C#5 - E5 - A5 - G5 -' },
  { ch: 'A7', m: 'E5 - - - . . . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - A5 - F5 - A5 -' },
  { ch: 'C', m: 'G5 - E5 - C5 - E5 -' },
  { ch: 'Dm', m: 'F5 - E5 D5 A5 - - -' },
  { ch: 'A', m: 'E5 - - - C#5 - . .' },
  { ch: 'Bb', m: 'D5 - F5 - Bb5 - A5 G5' },
  { ch: 'F', m: 'A5 - - - F5 - . .' },
  { ch: 'Gm', m: 'G5 - Bb5 - A5 - G5 -' },
  { ch: 'A7', m: 'A5 - G5 - E5 - C#5 -', d: 'fill' }
];
export const SONG = { bpm: 118, d: "march", inst: {"lead": "square", "bass": "triangle", "stac": 0.8}, bars: [...A, ...B] };
