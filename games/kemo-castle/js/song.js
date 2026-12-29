// 루의 달그림자 성: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 달밤의 옛 성을 홀로 걷는 모험: 132 BPM 라단조, 날카로운 네모파 멜로디와 바쁜 드럼. 8마디 A·B 한 바퀴.
const A = [
  { ch: 'Am', m: 'A4 - C5 E5 A5 - G5 E5' },
  { ch: 'F', m: 'F5 - E5 C5 A4 - C5 -' },
  { ch: 'G', m: 'G4 - B4 D5 G5 - F5 D5' },
  { ch: 'E', m: 'E5 - - - G#4 - B4 -' },
  { ch: 'Am', m: 'A5 - G5 E5 C6 - B5 A5' },
  { ch: 'Dm', m: 'F5 - E5 D5 A5 - F5 -' },
  { ch: 'Bdim', m: 'D5 - F5 - G#5 - B5 -' },
  { ch: 'E7', m: 'B5 - - - E5 - . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - A5 - F5 - A5 C6' },
  { ch: 'G', m: 'D6 - B5 - G5 - B5 D6' },
  { ch: 'Em', m: 'E6 - D6 B5 G5 - E5 G5' },
  { ch: 'Am', m: 'A5 - - - E5 - C5 -' },
  { ch: 'Dm', m: 'D5 - F5 A5 D6 - C6 A5' },
  { ch: 'Am', m: 'C6 - B5 A5 E5 - A5 -' },
  { ch: 'F', m: 'A5 - G5 F5 E5 - D5 -' },
  { ch: 'E', m: 'E5 - G#5 - B5 - . .', d: 'fill' }
];
export const SONG = { bpm: 132, d: 'busy', vol: 0.05, inst: { lead: 'pulse25', bass: 'square', echo: 0.3, stac: 0.2, arp: { oct: 4, rate: 2, wave: 'triangle', vol: 0.25 } }, bars: [...A, ...B] };
