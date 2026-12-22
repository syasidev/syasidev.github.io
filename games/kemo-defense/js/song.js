// 케모미미 디펜스: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 씩씩한 수비대 행진곡: 132 BPM 사장조. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'G', m: 'D5 - - B4 D5 - G5 -' },
  { ch: 'G', m: 'B5 - A5 - G5 - D5 -' },
  { ch: 'C', m: 'E5 - - C5 E5 - G5 -' },
  { ch: 'D', m: 'F#5 - - - D5 - . .' },
  { ch: 'Em', m: 'E5 - G5 - B5 - A5 G5' },
  { ch: 'C', m: 'G5 - E5 - C5 - E5 -' },
  { ch: 'Am', m: 'A5 - C6 - B5 - A5 -' },
  { ch: 'D', m: 'D5 - - - . D5 E5 F#5', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'G5 - - E5 - - C6 -' },
  { ch: 'D', m: 'B5 - A5 - F#5 - D5 -' },
  { ch: 'Bm', m: 'D5 - F#5 - B5 - A5 -' },
  { ch: 'Em', m: 'G5 - - - E5 - . .' },
  { ch: 'C', m: 'E5 G5 C6 - B5 - A5 -' },
  { ch: 'D', m: 'F#5 A5 D6 - C6 - A5 -' },
  { ch: 'G', m: 'B5 - - - G5 - D5 -' },
  { ch: 'D', m: 'A5 - - - B5 - C6 -', d: 'fill' }
];
export const SONG = { bpm: 132, d: "march", inst: {"lead": "pulse25", "bass": "square"}, bars: [...A, ...B] };
