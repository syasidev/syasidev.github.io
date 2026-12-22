// 코코의 네모 그림: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 차분히 생각하는 시간: 92 BPM 사장조 세븐스 화음, 펼친 화음. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Gmaj7', m: 'B4 - - D5 - - F#5 -' },
  { ch: 'Em7', m: 'G5 - - - E5 - . .' },
  { ch: 'Cmaj7', m: 'E5 - - G5 - - B5 -' },
  { ch: 'D', m: 'A5 - - - F#5 - . .' },
  { ch: 'G', m: 'B5 - A5 - G5 - D5 -' },
  { ch: 'Bm', m: 'F#5 - - - D5 - . .' },
  { ch: 'C', m: 'E5 - G5 - C6 - B5 -' },
  { ch: 'D', m: 'A5 - - - . . . .' }
];
const B = [
  { ch: 'Em', m: 'G5 - - F#5 - - E5 -' },
  { ch: 'C', m: 'E5 - - D5 - - C5 -' },
  { ch: 'Am7', m: 'C5 - E5 - A5 - G5 -' },
  { ch: 'D', m: 'F#5 - - - D5 - . .' },
  { ch: 'Em', m: 'B5 - - A5 - - G5 -' },
  { ch: 'Bm', m: 'F#5 - - E5 - - D5 -' },
  { ch: 'Cmaj7', m: 'E5 - G5 - B5 - A5 -' },
  { ch: 'D7', m: 'F#5 - - - . . . .' }
];
export const SONG = { calm: true, bpm: 92, d: "soft", inst: {"lead": "triangle", "bass": "sine", "drum": 0.6, "arp": {"oct": 4, "rate": 2, "wave": "sine", "vol": 0.4}}, bars: [...A, ...B] };
