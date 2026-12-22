// 콩이의 미니골프: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 햇살 좋은 잔디밭: 116 BPM 다장조, 스윙. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'C', m: 'G4 - C5 - E5 - G5 -' },
  { ch: 'F', m: 'A5 - G5 - F5 - . .' },
  { ch: 'G', m: 'D5 - G5 - B5 - D6 -' },
  { ch: 'C', m: 'C6 - - - G5 - . .' },
  { ch: 'Am', m: 'A5 - E5 - C5 - E5 -' },
  { ch: 'Dm', m: 'F5 - A5 - D6 - C6 -' },
  { ch: 'G', m: 'B5 - A5 - G5 - F5 -' },
  { ch: 'G7', m: 'D5 - - - . . . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'C6 - A5 F5 - - A5 -' },
  { ch: 'C', m: 'G5 - E5 C5 - - E5 -' },
  { ch: 'Dm', m: 'F5 - D5 A4 - - D5 -' },
  { ch: 'G', m: 'B4 - D5 - G5 - . .' },
  { ch: 'F', m: 'A5 - C6 - F6 - E6 -' },
  { ch: 'Em', m: 'D6 - B5 - G5 - E5 -' },
  { ch: 'Dm', m: 'F5 - E5 - D5 - G5 -' },
  { ch: 'G7', m: 'B4 - - - D5 - F5 -', d: 'fill' }
];
export const SONG = { bpm: 116, inst: {"lead": "pulse25", "bass": "triangle", "swing": 0.22, "stac": 0.8, "drum": 0.7}, bars: [...A, ...B] };
