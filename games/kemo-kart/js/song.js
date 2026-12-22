// 케모미미 카트 그랑프리: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 전속력 레이스: 170 BPM 마단조, 톱니파, 빠른 드럼. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Em', m: 'E5 - B4 E5 G5 - F#5 E5' },
  { ch: 'C', m: 'G5 - E5 G5 C6 - B5 A5' },
  { ch: 'D', m: 'F#5 - D5 F#5 A5 - G5 F#5' },
  { ch: 'B', m: 'D#5 - F#5 - B5 - . .' },
  { ch: 'Em', m: 'E5 G5 B5 E6 - D6 B5 G5' },
  { ch: 'C', m: 'C6 - B5 A5 G5 - E5 -' },
  { ch: 'Am', m: 'A5 C6 E6 - D6 C6 B5 A5' },
  { ch: 'B', m: 'B5 - - - F#5 - D#5 -', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'E6 - - D6 - - C6 -' },
  { ch: 'D', m: 'D6 - - C6 - - B5 -' },
  { ch: 'Em', m: 'B5 - G5 - E5 - G5 B5' },
  { ch: 'Em', m: 'E6 - - - . . . .' },
  { ch: 'C', m: 'G5 A5 B5 - C6 - B5 A5' },
  { ch: 'D', m: 'F#5 G5 A5 - B5 - A5 G5' },
  { ch: 'Am', m: 'A5 - C6 - E6 - D6 -' },
  { ch: 'B7', m: 'D#6 - - - B5 - . .', d: 'fill' }
];
export const SONG = { bpm: 170, d: "dnb", inst: {"lead": "saw", "bass": "square", "echo": 0.2, "stac": 0.8}, bars: [...A, ...B] };
