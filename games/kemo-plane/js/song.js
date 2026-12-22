// 미유의 종이비행기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 바람을 타는 하늘: 112 BPM 라장조, 사인파와 펼친 화음, 긴 메아리. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'D', m: 'A5 - - - F#5 - - -' },
  { ch: 'A', m: 'E5 - - - C#5 - A4 -' },
  { ch: 'Bm', m: 'D5 - - - F#5 - B5 -' },
  { ch: 'G', m: 'A5 - - - G5 - - -' },
  { ch: 'D', m: 'F#5 - A5 - D6 - - -' },
  { ch: 'A', m: 'C#6 - B5 - A5 - - -' },
  { ch: 'G', m: 'B5 - A5 - G5 - E5 -' },
  { ch: 'A', m: 'E5 - - - - - . .' }
];
const B = [
  { ch: 'G', m: 'D6 - - - B5 - - -' },
  { ch: 'D', m: 'A5 - - - F#5 - D5 -' },
  { ch: 'Em', m: 'E5 - G5 - B5 - - -' },
  { ch: 'A', m: 'C#6 - - - A5 - . .' },
  { ch: 'G', m: 'D6 - - E6 - - D6 -' },
  { ch: 'F#m', m: 'C#6 - - A5 - - F#5 -' },
  { ch: 'Em', m: 'G5 - F#5 - E5 - D5 -' },
  { ch: 'A7', m: 'E5 - - - . . . .' }
];
export const SONG = { bpm: 112, d: "soft", inst: {"lead": "sine", "bass": "triangle", "echo": 0.45, "drum": 0.6, "arp": {"oct": 5, "rate": 1, "wave": "triangle", "vol": 0.28}}, bars: [...A, ...B] };
