// 보리의 탑 쌓기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 한 층씩 차곡차곡: 124 BPM 다장조, 올라가는 멜로디. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'C', m: 'C5 - E5 - G5 - C6 -' },
  { ch: 'G', m: 'B5 - - - G5 - . .' },
  { ch: 'Am', m: 'A5 - C6 - E6 - D6 -' },
  { ch: 'F', m: 'C6 - - - A5 - . .' },
  { ch: 'C', m: 'G5 - C6 - E6 - G6 -' },
  { ch: 'G', m: 'F6 - E6 - D6 - B5 -' },
  { ch: 'F', m: 'A5 - C6 - F6 - E6 -' },
  { ch: 'G', m: 'D6 - - - . . . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'A5 - - G5 - - F5 -' },
  { ch: 'G', m: 'B5 - - A5 - - G5 -' },
  { ch: 'Em', m: 'G5 - B5 - E6 - D6 -' },
  { ch: 'Am', m: 'C6 - - - A5 - . .' },
  { ch: 'F', m: 'C6 - D6 - E6 - F6 -' },
  { ch: 'G', m: 'G6 - F6 - E6 - D6 -' },
  { ch: 'Dm', m: 'F6 - E6 - D6 - A5 -' },
  { ch: 'G7', m: 'B5 - - - G5 - . .', d: 'fill' }
];
export const SONG = { bpm: 124, inst: {"lead": "pulse25", "bass": "triangle", "arp": {"oct": 4, "rate": 2, "wave": "square", "vol": 0.2}}, bars: [...A, ...B] };
