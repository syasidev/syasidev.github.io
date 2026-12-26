// 케모미미 달빛 격투대회: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 달밤의 격투 축제: 152 BPM 라단조, 날렵한 네모파와 달리는 드럼. A는 다가서는 긴장, B는 힘차게 주고받는 부분.
const A = [
  { ch: 'Dm', m: 'D5 . D5 F5 - E5 D5 A4' },
  { ch: 'Dm', m: 'D5 . F5 A5 - G5 F5 E5' },
  { ch: 'Bb', m: 'F5 . F5 Bb5 - A5 F5 D5' },
  { ch: 'C', m: 'E5 - G5 - C6 - Bb5 G5' },
  { ch: 'Dm', m: 'A5 . A5 D6 - C6 A5 F5' },
  { ch: 'Gm', m: 'G5 . Bb5 D6 - C6 Bb5 G5' },
  { ch: 'Bb', m: 'F5 G5 A5 Bb5 - A5 G5 F5' },
  { ch: 'A7', m: 'E5 - A5 - C#6 - . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - - A5 - F5 A5 C6' },
  { ch: 'C', m: 'Bb5 - - G5 - E5 G5 Bb5' },
  { ch: 'Dm', m: 'A5 - D6 - F6 - E6 D6' },
  { ch: 'Bb', m: 'D6 - - C6 - Bb5 A5 G5' },
  { ch: 'Gm', m: 'Bb5 . Bb5 D6 - Bb5 G5 -' },
  { ch: 'Dm', m: 'A5 . A5 D6 - A5 F5 -' },
  { ch: 'Em', m: 'G5 - E5 - G5 - B5 -' },
  { ch: 'A7', m: 'C#6 - E6 - A5 - . .', d: 'fill' }
];
export const SONG = { bpm: 152, d: 'rock', inst: { lead: 'pulse25', bass: 'saw', stac: 0.75, echo: 0.24 }, bars: [...A, ...B] };
