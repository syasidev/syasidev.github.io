// 루의 별빛 수호자: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 악몽과 싸우는 밤: 140 BPM 라단조, 톱니파, 록 비트. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Dm', m: 'D5 - - A5 - - D6 -' },
  { ch: 'Dm', m: 'C6 - A5 - F5 - E5 -' },
  { ch: 'Bb', m: 'D5 - - F5 - - Bb5 -' },
  { ch: 'C', m: 'A5 - G5 - E5 - C5 -' },
  { ch: 'Dm', m: 'F5 - A5 - D6 - E6 -' },
  { ch: 'Bb', m: 'F6 - E6 - D6 - Bb5 -' },
  { ch: 'Gm', m: 'G5 - Bb5 - D6 - C6 -' },
  { ch: 'A', m: 'C#6 - - - A5 - . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - - A5 - - F5 -' },
  { ch: 'C', m: 'E5 - - G5 - - C6 -' },
  { ch: 'Gm', m: 'D6 - - Bb5 - - G5 -' },
  { ch: 'Dm', m: 'A5 - - - F5 - . .' },
  { ch: 'Bb', m: 'F5 G5 A5 Bb5 - A5 G5 F5' },
  { ch: 'C', m: 'E5 F5 G5 A5 - G5 F5 E5' },
  { ch: 'Gm', m: 'D5 - G5 - Bb5 - D6 -' },
  { ch: 'A7', m: 'C#6 - E6 - A5 - . .', d: 'fill' }
];
export const SONG = { bpm: 140, d: "rock", inst: {"lead": "saw", "bass": "square", "echo": 0.25}, bars: [...A, ...B] };
