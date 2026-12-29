// 코코의 방탈출 추리: 친구들과 사건 목록
import { PALETTES } from '../../../assets/kemo/char.js';
import c1 from './cases/c1.js';
import c2 from './cases/c2.js';
import c3 from './cases/c3.js';
import c4 from './cases/c4.js';
import c5 from './cases/c5.js';
import c6 from './cases/c6.js';
import c7 from './cases/c7.js';
import c8 from './cases/c8.js';
import c9 from './cases/c9.js';

export const FRIENDS = {
  koko: { name: '코코', ch: PALETTES.fox },
  miyu: { name: '미유', ch: PALETTES.cat },
  ru: { name: '루', ch: PALETTES.wolf },
  bori: { name: '보리', ch: PALETTES.bear },
  toto: { name: '토토', ch: PALETTES.rabbit },
  kongi: { name: '콩이', ch: PALETTES.dog },
  momo: { name: '모모', ch: PALETTES.hamster },
  poko: { name: '포코', ch: PALETTES.tanuki },
  nabi: { name: '나비', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' } },
  ari: { name: '아리', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' } },
  // 거울 속 아리 (이야기 속 인물): 색이 뒤집힌 아리
  mari: { name: '거울 아리', ch: { animal: 'gumiho', hair: '#b8c4f0', hair2: '#8a96c8', eye: '#3ac2a6', cloth: '#3a5a8a' } }
};

export const CASES = [c1, c2, c3, c4, c5, c6, c7, c8, c9].filter(Boolean);
export const CASE = Object.fromEntries(CASES.map((c) => [c.id, c]));
