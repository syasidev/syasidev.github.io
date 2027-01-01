// 케모미미 별빛 달리기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 신나게 달리는 꿈나라 밤길: 168 BPM 사장조, 펄스파. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈.
const A = [
  { ch: 'G', m: 'G5 - B5 D6 - B5 G5 A5' },
  { ch: 'G', m: 'B5 - A5 G5 - D5 - .' },
  { ch: 'C', m: 'E5 - G5 C6 - B5 A5 G5' },
  { ch: 'D', m: 'F#5 - A5 D6 - C6 B5 A5' },
  { ch: 'Em', m: 'G5 - B5 E6 - D6 B5 G5' },
  { ch: 'C', m: 'A5 - C6 E6 - D6 C6 A5' },
  { ch: 'Am', m: 'C6 B5 A5 G5 - E5 F#5 -' },
  { ch: 'D', m: 'A5 - - - D6 C6 B5 A5', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'E6 - D6 C6 - G5 E5 G5' },
  { ch: 'D', m: 'F#6 - E6 D6 - A5 F#5 A5' },
  { ch: 'Bm', m: 'D6 - C#6 B5 - F#5 D5 F#5' },
  { ch: 'Em', m: 'G5 - B5 - E6 - D6 -' },
  { ch: 'C', m: 'C6 - E6 G6 - E6 C6 E6' },
  { ch: 'D', m: 'D6 - F#6 A6 - F#6 D6 F#6' },
  { ch: 'Em', m: 'G6 F#6 E6 D6 - B5 C6 D6' },
  { ch: 'D', m: 'F#6 - - - D6 - . .', d: 'fill' }
];
export const SONG = { bpm: 168, d: 'dnb', vol: 0.055, inst: { lead: 'pulse25', bass: 'triangle', stac: 0.7 }, bars: [...A, ...B] };
