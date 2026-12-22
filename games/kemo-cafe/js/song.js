// 미유의 카페 냥냥: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 카페 보사노바: 116 BPM C장조 세븐스 화음, 오르간 멜로디, 사이드스틱. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Cmaj7', m: 'E5 - - G5 - - B5 -', b: 'C3 - - G2 - - C3 .' },
  { ch: 'Am7', m: 'A5 - G5 - E5 - . .', b: 'A2 - - E2 - - A2 .' },
  { ch: 'Dm7', m: 'F5 - - A5 - - C6 -', b: 'D3 - - A2 - - D3 .' },
  { ch: 'G7', m: 'B5 - A5 - G5 - D5 -', b: 'G2 - - D2 - - G2 .' },
  { ch: 'Em7', m: 'G5 - - E5 - D5 E5 -', b: 'E2 - - B2 - - E2 .' },
  { ch: 'A7', m: 'C#5 - E5 - G5 - A5 -', b: 'A2 - - E2 - - A2 .' },
  { ch: 'Dm7', m: 'F5 - E5 - D5 - C5 -', b: 'D3 - - A2 - - D3 .' },
  { ch: 'G7', m: 'B4 - - - . . . .', b: 'G2 - - D2 - - G2 .' }
];
const B = [
  { ch: 'Fmaj7', m: 'A5 - - C6 - - E6 -', b: 'F2 - - C3 - - F2 .' },
  { ch: 'Fm6', m: 'Ab5 - - F5 - - D5 -', b: 'F2 - - C3 - - F2 .' },
  { ch: 'Em7', m: 'G5 - - B5 - A5 G5 -', b: 'E2 - - B2 - - E2 .' },
  { ch: 'A7', m: 'E5 - - - C#5 - . .', b: 'A2 - - E2 - - A2 .' },
  { ch: 'Dm7', m: 'D5 F5 A5 C6 - - A5 -', b: 'D3 - - A2 - - D3 .' },
  { ch: 'G7', m: 'B5 - G5 - F5 - D5 -', b: 'G2 - - D2 - - G2 .' },
  { ch: 'Cmaj7', m: 'E5 - - - - - . .', b: 'C3 - - G2 - - C3 .' },
  { ch: 'G7', m: '. . D5 E5 F5 G5 A5 B5', b: 'G2 - - D2 - - G2 .' }
];
export const SONG = { bpm: 116, d: "bossa", inst: {"lead": "organ", "bass": "sine", "echo": 0.2, "vib": 0.5}, bars: [...A, ...B] };
