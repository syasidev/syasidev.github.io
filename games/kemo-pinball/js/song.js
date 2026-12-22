// 케모미미 핀볼 축제: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 반짝이는 축제 오락실: 140 BPM 바장조, 네모파, 바쁜 드럼. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'F', m: 'C5 F5 A5 C6 - A5 F5 -' },
  { ch: 'Bb', m: 'D5 F5 Bb5 D6 - Bb5 F5 -' },
  { ch: 'C', m: 'E5 G5 C6 E6 - D6 C6 -' },
  { ch: 'F', m: 'A5 - - - F5 - . .' },
  { ch: 'Dm', m: 'D6 - C6 - A5 - F5 -' },
  { ch: 'Bb', m: 'Bb5 - A5 - G5 - F5 -' },
  { ch: 'Gm', m: 'G5 - A5 - Bb5 - D6 -' },
  { ch: 'C7', m: 'C6 - - - . C6 D6 E6', d: 'fill' }
];
const B = [
  { ch: 'Bb', m: 'F6 - D6 - Bb5 - D6 -' },
  { ch: 'F', m: 'C6 - A5 - F5 - A5 -' },
  { ch: 'Gm', m: 'Bb5 - G5 - D5 - G5 -' },
  { ch: 'C', m: 'E5 - G5 - C6 - . .' },
  { ch: 'Bb', m: 'D6 - - C6 - - Bb5 -' },
  { ch: 'Am', m: 'C6 - - Bb5 - - A5 -' },
  { ch: 'Gm7', m: 'Bb5 - A5 - G5 - E5 -' },
  { ch: 'C7', m: 'G5 - - - C6 - . .', d: 'fill' }
];
export const SONG = { bpm: 140, d: "busy", inst: {"lead": "square", "bass": "triangle", "stac": 0.7}, bars: [...A, ...B] };
