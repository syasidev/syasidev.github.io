// 포코의 둔갑 퍼즐: 배경 음악 (assets/kemo/bgm.js로 연주, index.html 끝의 autoMusic이 틀고 멈춤)
// 살금살금 장난꾸러기 너구리: 112 BPM 가단조, 짧게 끊는 네모파, 스윙. 8마디 A·B 한 바퀴, 바퀴마다 bgm.js가 편곡을 바꿈(받침 선율·쉬어 가기·조 올림).
const A = [
  { ch: 'Am', m: 'A4 . C5 . E5 . D5 C5' },
  { ch: 'E', m: 'B4 . G#4 . E4 - . .' },
  { ch: 'Am', m: 'A4 . C5 . E5 . A5 .' },
  { ch: 'Dm', m: 'F5 - E5 . D5 - . .' },
  { ch: 'Am', m: 'C5 . E5 . A5 . G5 .' },
  { ch: 'F', m: 'F5 . E5 . C5 - . .' },
  { ch: 'Dm', m: 'D5 . F5 . A5 . G#5 .' },
  { ch: 'E7', m: 'B5 - - - E5 - . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'A5 . F5 . C5 . F5 .' },
  { ch: 'G', m: 'B5 . G5 . D5 . G5 .' },
  { ch: 'Em', m: 'E5 . G5 . B5 - A5 .' },
  { ch: 'Am', m: 'A5 - - - E5 - . .' },
  { ch: 'Dm', m: 'D5 . F5 . A5 . F5 .' },
  { ch: 'E', m: 'G#5 . E5 . B4 . E5 .' },
  { ch: 'F', m: 'F5 E5 D5 C5 B4 - A4 .' },
  { ch: 'E7', m: 'G#4 - B4 - E5 - . .', d: 'fill' }
];
export const SONG = { bpm: 112, d: "shuffle", inst: {"lead": "square", "bass": "triangle", "stac": 0.55, "swing": 0.3}, bars: [...A, ...B] };
