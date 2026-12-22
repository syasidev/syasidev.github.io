// 케모미미 던전 탐험대: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 파티 모험 탐험: 104 BPM 가단조, 행진 드럼 (오래 들어도 괜찮게 작게). 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Am', m: 'E5 - - A5 - - B5 C6' },
  { ch: 'G', m: 'B5 - - - G5 - . .' },
  { ch: 'F', m: 'A5 - - F5 - - E5 F5' },
  { ch: 'E', m: 'G#5 - - - E5 - . .' },
  { ch: 'Am', m: 'C6 - B5 - A5 - E5 -' },
  { ch: 'Dm', m: 'F5 - E5 - D5 - A5 -' },
  { ch: 'E', m: 'G#5 - A5 - B5 - D6 -' },
  { ch: 'Am', m: 'C6 - - - . . . .' }
];
const B = [
  { ch: 'C', m: 'E6 - - D6 - - C6 -' },
  { ch: 'G', m: 'D6 - - C6 - - B5 -' },
  { ch: 'Am', m: 'C6 - - B5 - - A5 -' },
  { ch: 'E', m: 'G#5 - - - E5 - . .' },
  { ch: 'F', m: 'A5 - C6 - F6 - E6 -' },
  { ch: 'C', m: 'E6 - D6 - C6 - G5 -' },
  { ch: 'Dm', m: 'F5 - A5 - D6 - C6 -' },
  { ch: 'E7', m: 'B5 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 104, d: "march", vol: 0.045, inst: {"lead": "pulse25", "bass": "triangle", "drum": 0.6}, bars: [...A, ...B] };
