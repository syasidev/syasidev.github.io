// 포코의 농장 일기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 한가로운 시골 아침: 104 BPM 라장조, 통통 튀는 스윙. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'D', m: 'F#5 - E5 D5 A4 - D5 -' },
  { ch: 'G', m: 'B4 - D5 - G5 - F#5 E5' },
  { ch: 'D', m: 'F#5 - A5 - D6 - A5 -' },
  { ch: 'A', m: 'E5 - - - C#5 - . .' },
  { ch: 'D', m: 'F#5 - E5 D5 A4 - D5 -' },
  { ch: 'G', m: 'B4 - D5 - G5 - B5 -' },
  { ch: 'A', m: 'A5 - G5 F#5 E5 - C#5 -' },
  { ch: 'D', m: 'D5 - - - . . . .' }
];
const B = [
  { ch: 'G', m: 'B5 - - A5 G5 - D5 -' },
  { ch: 'D', m: 'F#5 - - E5 D5 - A4 -' },
  { ch: 'Em', m: 'G5 - F#5 - E5 - B4 -' },
  { ch: 'A', m: 'C#5 - E5 - A5 - . .' },
  { ch: 'G', m: 'B5 - A5 - G5 - E5 -' },
  { ch: 'D', m: 'F#5 - A5 - D6 - - -' },
  { ch: 'Em', m: 'E5 - G5 - F#5 - E5 -' },
  { ch: 'A7', m: 'C#5 - - - A4 - . .', d: 'fill' }
];
export const SONG = { bpm: 104, d: "soft", inst: {"lead": "pulse25", "bass": "triangle", "swing": 0.18, "echo": 0.25}, bars: [...A, ...B] };
