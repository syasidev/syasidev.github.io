// 콩이의 기찻길: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 칙칙폭폭 기차 여행: 112 BPM 사장조, 기차 바퀴 드럼. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'G', m: 'D5 - G5 - B5 - - -' },
  { ch: 'G', m: 'A5 - G5 - E5 - D5 -' },
  { ch: 'C', m: 'E5 - G5 - C6 - - -' },
  { ch: 'G', m: 'B5 - - - G5 - . .' },
  { ch: 'Em', m: 'G5 - B5 - E6 - D6 -' },
  { ch: 'Am', m: 'C6 - A5 - E5 - C5 -' },
  { ch: 'D', m: 'D5 - F#5 - A5 - C6 -' },
  { ch: 'D7', m: 'B5 - A5 - F#5 - . .', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'E6 - - - D6 - C6 -' },
  { ch: 'G', m: 'B5 - - - A5 - G5 -' },
  { ch: 'Am', m: 'A5 - C6 - E6 - D6 -' },
  { ch: 'D', m: 'C6 - - - A5 - . .' },
  { ch: 'C', m: 'G5 - E5 - C5 - E5 -' },
  { ch: 'G', m: 'D5 - B4 - G4 - B4 -' },
  { ch: 'Am', m: 'C5 - E5 - A5 - F#5 -' },
  { ch: 'D', m: 'A5 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 112, d: "train", inst: {"lead": "pulse25", "bass": "triangle", "swing": 0.1}, bars: [...A, ...B] };
