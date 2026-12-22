// 나비의 숨바꼭질: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 깜깜한 집 살금살금: 96 BPM 마단조, 짧게 끊는 세모파, 째깍 소리 (킥킥 소리가 잘 들리게 아주 작게). 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Em', m: 'E4 . G4 . B4 . . .', b: 'E2 . . . B2 . . .' },
  { ch: 'Em', m: 'C5 . B4 . G4 . . .', b: 'E2 . . . B2 . . .' },
  { ch: 'Am', m: 'A4 . C5 . E5 . . .', b: 'A2 . . . E2 . . .' },
  { ch: 'B', m: 'D#5 . B4 . F#4 . . .', b: 'B1 . . . F#2 . . .' },
  { ch: 'Em', m: 'E5 . D5 . B4 . G4 .', b: 'E2 . . . B2 . . .' },
  { ch: 'C', m: 'C5 . E5 . G5 . . .', b: 'C2 . . . G2 . . .' },
  { ch: 'Am', m: 'F#5 . E5 . C5 . A4 .', b: 'A2 . . . E2 . . .' },
  { ch: 'B7', m: 'B4 - - - . . . .', b: 'B1 . . . F#2 . . .' }
];
const B = [
  { ch: 'C', m: 'E5 . . E5 G5 . . .', b: 'C2 . . . G2 . . .' },
  { ch: 'G', m: 'D5 . . D5 B4 . . .', b: 'G2 . . . D2 . . .' },
  { ch: 'Am', m: 'C5 . . C5 E5 . . .', b: 'A2 . . . E2 . . .' },
  { ch: 'B', m: 'D#5 . F#5 . B5 . . .', b: 'B1 . . . F#2 . . .' },
  { ch: 'Em', m: 'G5 . F#5 . E5 . B4 .', b: 'E2 . . . B2 . . .' },
  { ch: 'C', m: 'C5 . B4 . A4 . G4 .', b: 'C2 . . . G2 . . .' },
  { ch: 'Am', m: 'A4 . C5 . F#5 . A5 .', b: 'A2 . . . E2 . . .' },
  { ch: 'B7', m: 'G5 . F#5 . D#5 . . .', b: 'B1 . . . F#2 . . .' }
];
export const SONG = { calm: true, bpm: 96, d: "tick", vol: 0.035, inst: {"lead": "triangle", "bass": "sine", "stac": 0.45, "echo": 0.4}, bars: [...A, ...B] };
