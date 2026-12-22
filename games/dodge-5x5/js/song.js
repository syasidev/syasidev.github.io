// 코코의 여우불 수련: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 긴장되는 여우불 수련: 132 BPM 마단조 오음 음계, 바쁜 드럼. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Em', m: 'E5 - G5 A5 B5 - A5 G5' },
  { ch: 'Em', m: 'E5 - D5 - B4 - . .' },
  { ch: 'C', m: 'G5 - A5 B5 D6 - B5 A5' },
  { ch: 'D', m: 'A5 - G5 - E5 - . .' },
  { ch: 'Em', m: 'B5 - D6 E6 - D6 B5 A5' },
  { ch: 'C', m: 'G5 - E5 - G5 A5 B5 -' },
  { ch: 'Am', m: 'A5 - G5 E5 - D5 E5 -' },
  { ch: 'B', m: 'F#5 - - - B4 - . .', d: 'fill' }
];
const B = [
  { ch: 'Am', m: 'E6 - - D6 - - C6 -' },
  { ch: 'Em', m: 'B5 - - A5 - - G5 -' },
  { ch: 'C', m: 'G5 A5 B5 - C6 B5 A5 G5' },
  { ch: 'D', m: 'F#5 - A5 - D6 - . .' },
  { ch: 'Am', m: 'C6 - B5 - A5 - E5 -' },
  { ch: 'Em', m: 'G5 - E5 - B4 - E5 -' },
  { ch: 'C', m: 'E5 G5 A5 B5 - D6 E6 -' },
  { ch: 'B7', m: 'D#6 - - - B5 - . .', d: 'fill' }
];
export const SONG = { bpm: 132, d: "busy", inst: {"lead": "pulse25", "bass": "square", "echo": 0.3}, bars: [...A, ...B] };
