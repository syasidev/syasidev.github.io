// 콩이의 점프 모험: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 통통 튀는 모험: 150 BPM 다장조, 네모파. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'C', m: 'C5 - E5 G5 - E5 C6 -' },
  { ch: 'C', m: 'B5 A5 G5 - E5 - . .' },
  { ch: 'F', m: 'F5 - A5 C6 - A5 F5 -' },
  { ch: 'G', m: 'G5 - - - D5 - . .' },
  { ch: 'C', m: 'E5 - G5 C6 - B5 C6 D6' },
  { ch: 'Am', m: 'E6 - D6 C6 - A5 - .' },
  { ch: 'F', m: 'F5 A5 C6 - D6 C6 A5 -' },
  { ch: 'G', m: 'G5 - - - G5 A5 B5 -', d: 'fill' }
];
const B = [
  { ch: 'Am', m: 'C6 - B5 A5 - E5 A5 -' },
  { ch: 'F', m: 'A5 - G5 F5 - C5 F5 -' },
  { ch: 'C', m: 'G5 - F5 E5 - C5 E5 -' },
  { ch: 'G', m: 'D5 - E5 F5 G5 - . .' },
  { ch: 'Am', m: 'A5 B5 C6 - B5 C6 D6 -' },
  { ch: 'F', m: 'C6 D6 E6 - D6 C6 A5 -' },
  { ch: 'D', m: 'F#5 - A5 - D6 - C6 -' },
  { ch: 'G', m: 'B5 - - - G5 - . .', d: 'fill' }
];
export const SONG = { bpm: 150, inst: {"lead": "square", "bass": "triangle", "stac": 0.75}, bars: [...A, ...B] };
