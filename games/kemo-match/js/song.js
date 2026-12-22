// 케모미미 매치 배틀: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 퍼즐 대결: 148 BPM 가단조, 록 비트. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Am', m: 'A5 - E5 A5 - E5 C6 B5' },
  { ch: 'G', m: 'B5 - D5 G5 - D5 B5 A5' },
  { ch: 'F', m: 'A5 - C5 F5 - C5 A5 G5' },
  { ch: 'E', m: 'G#5 - - - E5 - . .' },
  { ch: 'Am', m: 'E5 A5 C6 - B5 A5 G#5 A5' },
  { ch: 'Dm', m: 'F5 A5 D6 - C6 B5 A5 -' },
  { ch: 'E', m: 'G#5 - B5 - E6 - D6 -' },
  { ch: 'E7', m: 'B5 - - - . . . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - - A5 - - F5 -' },
  { ch: 'G', m: 'D6 - - B5 - - G5 -' },
  { ch: 'Em', m: 'E6 - D6 - B5 - G5 -' },
  { ch: 'Am', m: 'A5 - - - E5 - . .' },
  { ch: 'F', m: 'F5 A5 C6 F6 - E6 D6 C6' },
  { ch: 'G', m: 'D5 G5 B5 D6 - C6 B5 A5' },
  { ch: 'Am', m: 'C6 - E6 - A6 - G#6 -' },
  { ch: 'E', m: 'B5 - - - G#5 - E5 -', d: 'fill' }
];
export const SONG = { bpm: 148, d: "rock", inst: {"lead": "pulse25", "bass": "square"}, bars: [...A, ...B] };
