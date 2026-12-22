// 모모의 냠냠 캐치: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 보글보글 간식 시간: 136 BPM 바장조, 얇은 펄스파, 손뼉. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'F', m: 'F5 A5 C6 - A5 F5 C6 -' },
  { ch: 'Dm', m: 'D6 C6 A5 - F5 - . .' },
  { ch: 'Bb', m: 'Bb5 A5 G5 - F5 G5 A5 -' },
  { ch: 'C', m: 'G5 - - - C5 - . .' },
  { ch: 'F', m: 'F5 A5 C6 - D6 C6 A5 -' },
  { ch: 'Am', m: 'C6 A5 E5 - A5 C6 E6 -' },
  { ch: 'Bb', m: 'D6 - C6 - Bb5 - G5 -' },
  { ch: 'C7', m: 'E5 - G5 - Bb5 - C6 -', d: 'fill' }
];
const B = [
  { ch: 'Bb', m: 'D6 - - D6 C6 - Bb5 -' },
  { ch: 'F', m: 'C6 - - C6 A5 - F5 -' },
  { ch: 'Gm', m: 'Bb5 - - Bb5 A5 - G5 -' },
  { ch: 'C', m: 'E5 - G5 - C6 - . .' },
  { ch: 'Dm', m: 'F5 A5 D6 - C6 A5 F5 -' },
  { ch: 'Bb', m: 'D5 F5 Bb5 - A5 F5 D5 -' },
  { ch: 'Gm', m: 'G5 - A5 - Bb5 - C6 -' },
  { ch: 'C7', m: 'C6 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 136, d: "clap", inst: {"lead": "pulse12", "bass": "triangle", "stac": 0.6}, bars: [...A, ...B] };
