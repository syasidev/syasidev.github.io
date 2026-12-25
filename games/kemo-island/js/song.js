// 케모미미 꿈섬 개척기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 바닷바람 부는 개척 마을: 108 BPM 사장조, 맑은 네모파 멜로디와 펼친 화음. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈.
const A = [
  { ch: 'G', m: 'D5 - G5 - B5 - A5 G5' },
  { ch: 'C', m: 'E5 - G5 - C6 - B5 A5' },
  { ch: 'D', m: 'F#5 - A5 - D6 - C6 B5' },
  { ch: 'G', m: 'B5 - - - G5 - . .' },
  { ch: 'Em', m: 'G5 - B5 - E6 - D6 B5' },
  { ch: 'C', m: 'C6 - B5 - A5 - G5 -' },
  { ch: 'Am7', m: 'A5 - C6 - B5 - A5 -' },
  { ch: 'D7', m: 'F#5 - - - A5 - . .', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'E6 - - D6 C6 - G5 -' },
  { ch: 'G', m: 'D6 - - B5 G5 - D5 -' },
  { ch: 'Am', m: 'C6 - B5 - A5 - E5 -' },
  { ch: 'D', m: 'F#5 - G5 - A5 - . .' },
  { ch: 'C', m: 'G5 - A5 - B5 - C6 -' },
  { ch: 'Bm', m: 'D6 - - - B5 - - -' },
  { ch: 'Am7', m: 'C6 - B5 - A5 - F#5 -' },
  { ch: 'G', m: 'G5 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 108, d: 'soft', vol: 0.05, inst: { lead: 'pulse25', bass: 'triangle', echo: 0.25, swing: 0.08, arp: { oct: 5, rate: 2, wave: 'triangle', vol: 0.3 } }, bars: [...A, ...B] };
