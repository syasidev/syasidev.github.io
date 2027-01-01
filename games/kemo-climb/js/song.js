// 토토의 구름 탑: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 오래 듣는 오르기 게임이라 느긋하고 맑게: 96 BPM 바장조, 종소리 선율 + 펼친 화음. 8마디 A·B 한 바퀴.
const A = [
  { ch: 'F', m: 'C5 - F5 - A5 - G5 F5' },
  { ch: 'C', m: 'E5 - G5 - C6 - . .' },
  { ch: 'Dm', m: 'D5 - F5 A5 - G5 F5 -' },
  { ch: 'Bb', m: 'D5 - - - C5 - . .' },
  { ch: 'F', m: 'F5 - A5 C6 - D6 C6 A5' },
  { ch: 'Am', m: 'C6 - B5 A5 - E5 - .' },
  { ch: 'Bb', m: 'D5 F5 Bb5 - A5 G5 F5 -' },
  { ch: 'C', m: 'G5 - - - E5 F5 G5 -', d: 'fill' }
];
const B = [
  { ch: 'Dm', m: 'A5 - D6 - C6 A5 - .' },
  { ch: 'Bb', m: 'Bb5 - A5 G5 - F5 - .' },
  { ch: 'F', m: 'A5 - C6 - F6 - E6 D6' },
  { ch: 'C', m: 'E6 - - - C6 - . .' },
  { ch: 'Dm', m: 'F5 - A5 D6 - C6 A5 -' },
  { ch: 'Gm', m: 'G5 - Bb5 D6 - C6 Bb5 -' },
  { ch: 'C', m: 'C6 - E6 - G6 - E6 -' },
  { ch: 'F', m: 'F6 - - - C6 - . .', d: 'fill' }
];
export const SONG = { bpm: 96, d: 'soft', vol: 0.05, inst: { lead: 'bell', bass: 'triangle', echo: 0.3, arp: { oct: 5, rate: 2, wave: 'sine', vol: 0.22 } }, bars: [...A, ...B] };
