// 아리의 오늘의 미로: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 여우 신사의 수수께끼: 120 BPM 라단조 오음 음계, 얇은 펄스파, 긴 메아리. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Dm', m: 'D5 - F5 - G5 - A5 -' },
  { ch: 'Dm', m: 'C6 - A5 - G5 - . .' },
  { ch: 'Bb', m: 'F5 - G5 - A5 - D6 -' },
  { ch: 'C', m: 'C6 - - - A5 - . .' },
  { ch: 'Dm', m: 'D6 - C6 - A5 - G5 -' },
  { ch: 'Bb', m: 'F5 - G5 - F5 - D5 -' },
  { ch: 'C', m: 'C5 - D5 - F5 - G5 -' },
  { ch: 'Am', m: 'A5 - - - . . . .' }
];
const B = [
  { ch: 'Gm', m: 'G5 - - Bb5 - - D6 -' },
  { ch: 'Dm', m: 'C6 - A5 - F5 - . .' },
  { ch: 'Bb', m: 'D6 - - C6 - - A5 -' },
  { ch: 'Am', m: 'G5 - A5 - E5 - . .' },
  { ch: 'Gm', m: 'D5 F5 G5 - A5 - C6 -' },
  { ch: 'Dm', m: 'D6 - C6 A5 - G5 A5 -' },
  { ch: 'C', m: 'G5 - F5 - D5 - C5 -' },
  { ch: 'Dm', m: 'D5 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 120, d: "clap", inst: {"lead": "pulse12", "bass": "triangle", "echo": 0.4, "stac": 0.85, "drum": 0.7}, bars: [...A, ...B] };
