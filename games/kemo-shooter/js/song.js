// 케모미미 별똥별 탄막: 배경 음악 (assets/kemo/bgm.js로 연주)
// 160 BPM, C장조, 32마디 = A(8) B(8) A(8) C(8, 반짝이는 펼침화음) 되풀이. 멜로디는 마디마다 8분음 8칸.
const A = [
  { ch: 'C', m: 'E5 - G5 - C6 - B5 A5' },
  { ch: 'Am', m: 'G5 - E5 - . A4 C5 E5' },
  { ch: 'F', m: 'F5 - A5 - C6 - A5 G5' },
  { ch: 'G', m: 'G5 - - - D5 - . .' },
  { ch: 'C', m: 'E5 - G5 - C6 - D6 E6' },
  { ch: 'Em', m: 'D6 - B5 - G5 - E5 G5' },
  { ch: 'F', m: 'A5 - G5 F5 E5 - D5 E5' },
  { ch: 'G', m: 'D5 - - - . G4 A4 B4', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - A5 - F5 - A5 C6' },
  { ch: 'G', m: 'D6 - B5 - G5 - B5 D6' },
  { ch: 'Em', m: 'E6 - D6 - B5 - G5 B5' },
  { ch: 'Am', m: 'C6 - - - A5 - . .' },
  { ch: 'F', m: 'A5 C6 A5 F5 A5 C6 F6 -' },
  { ch: 'G', m: 'G6 - F6 E6 D6 - B5 -' },
  { ch: 'C', m: 'C6 - - - - - . .', b: 'C3 C3 G2 G2 C3 C3 E3 G3' },
  { ch: 'C', m: '. . G5 A5 B5 C6 D6 B5', d: 'fill' }
];
const C = [
  { ch: 'Am', m: 'A5 C6 E6 C6 A5 C6 E6 A6', d: 'busy' },
  { ch: 'F', m: 'F5 A5 C6 A5 F5 A5 C6 F6', d: 'busy' },
  { ch: 'C', m: 'E5 G5 C6 G5 E5 G5 C6 E6', d: 'busy' },
  { ch: 'G', m: 'D5 G5 B5 G5 D5 G5 B5 D6', d: 'busy' },
  { ch: 'Am', m: 'E6 - D6 C6 B5 - A5 -', d: 'busy' },
  { ch: 'F', m: 'C6 - A5 - F5 - A5 C6', d: 'busy' },
  { ch: 'Dm', m: 'D6 - F6 - A6 - F6 D6', d: 'busy' },
  { ch: 'G', m: 'B5 - - - D6 - - -', b: 'G2 G2 G2 G2 G2 A2 B2 D3', d: 'fill' }
];
export const SONG = { bpm: 160, bars: [...A, ...B, ...A, ...C] };
