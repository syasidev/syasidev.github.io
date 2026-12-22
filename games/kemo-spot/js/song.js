// 토토의 다른 그림 찾기: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 두리번두리번 관찰: 104 BPM 가장조, 짧게 끊는 얇은 펄스파, 째깍. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'A', m: 'C#5 . E5 . A5 . E5 .' },
  { ch: 'D', m: 'F#5 . A5 . D6 . A5 .' },
  { ch: 'E', m: 'G#5 . B5 . E6 . . .' },
  { ch: 'A', m: 'C#6 . B5 . A5 . . .' },
  { ch: 'F#m', m: 'A5 . F#5 . C#5 . F#5 .' },
  { ch: 'D', m: 'A5 . F#5 . D5 . F#5 .' },
  { ch: 'B7', m: 'D#5 . F#5 . A5 . B5 .' },
  { ch: 'E', m: 'G#5 - - - . . . .' }
];
const B = [
  { ch: 'D', m: 'F#5 . . F#5 A5 . . .' },
  { ch: 'A', m: 'E5 . . E5 C#5 . . .' },
  { ch: 'Bm', m: 'D5 . F#5 . B5 . A5 .' },
  { ch: 'E', m: 'G#5 . E5 . B4 . . .' },
  { ch: 'D', m: 'A5 . B5 . C#6 . D6 .' },
  { ch: 'C#m', m: 'E6 . C#6 . G#5 . . .' },
  { ch: 'Bm', m: 'F#5 . D5 . B4 . D5 .' },
  { ch: 'E7', m: 'E5 . G#5 . B5 . D6 .' }
];
export const SONG = { bpm: 104, d: "tick", inst: {"lead": "pulse12", "bass": "triangle", "stac": 0.5, "drum": 0.8}, bars: [...A, ...B] };
