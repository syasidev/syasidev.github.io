// 모모의 도시락 채우기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 신나는 소풍: 124 BPM 사장조, 얇은 펄스파, 손뼉. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'G', m: 'B4 D5 G5 - B4 D5 G5 -' },
  { ch: 'C', m: 'A5 G5 E5 - C5 - . .' },
  { ch: 'D', m: 'F#5 A5 D5 - F#5 A5 D5 -' },
  { ch: 'G', m: 'G5 - B5 - G5 - . .' },
  { ch: 'Em', m: 'B5 A5 G5 - E5 - G5 -' },
  { ch: 'C', m: 'E5 D5 C5 - E5 - G5 -' },
  { ch: 'Am', m: 'A5 G5 F#5 - E5 - D5 -' },
  { ch: 'D', m: 'D5 - E5 - F#5 - A5 -', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'G5 - E5 G5 - E5 C5 -' },
  { ch: 'G', m: 'D5 - B4 D5 - B4 G4 -' },
  { ch: 'Am', m: 'C5 - A4 C5 - E5 A5 -' },
  { ch: 'D', m: 'F#5 - - - D5 - . .' },
  { ch: 'C', m: 'E5 F#5 G5 - E5 F#5 G5 -' },
  { ch: 'Bm', m: 'F#5 G5 A5 - F#5 G5 A5 -' },
  { ch: 'Am', m: 'C6 - B5 - A5 - F#5 -' },
  { ch: 'D', m: 'G5 - - - . . . .', d: 'fill' }
];
export const SONG = { bpm: 124, d: "clap", inst: {"lead": "pulse12", "bass": "triangle", "stac": 0.7}, bars: [...A, ...B] };
