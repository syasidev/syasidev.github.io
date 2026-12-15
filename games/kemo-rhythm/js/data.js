// 케모미미 리듬 파티: 곡 표. 음악과 채보는 song.js가 seed로 만든다 (같은 곡은 항상 같음)
import { PALETTES } from '../../../assets/kemo/char.js';

// style: chill(느긋) / pop / dance
// scale: major / minor, key: 으뜸음 MIDI 번호, prog: 마디마다 화음(음계 도수, 0부터)
export const SONGS = [
  { id: 'walk', name: '별빛 산책', bpm: 96, key: 60, scale: 'major', style: 'chill', prog: [0, 5, 3, 4], seed: 11, singer: PALETTES.rabbit, by: '토토', color: '#8fc4f0', lv: [1, 3, 5] },
  { id: 'nyam', name: '냠냠 행진곡', bpm: 112, key: 65, scale: 'major', style: 'pop', prog: [0, 4, 5, 3], seed: 23, singer: PALETTES.hamster, by: '모모', color: '#ffd27a', lv: [2, 4, 6] },
  { id: 'fox', name: '여우불 댄스', bpm: 122, key: 57, scale: 'minor', style: 'dance', prog: [0, 5, 2, 6], seed: 37, singer: PALETTES.fox, by: '코코', color: '#ff9a6b', lv: [2, 5, 7] },
  { id: 'cloud', name: '구름 사탕', bpm: 130, key: 67, scale: 'major', style: 'pop', prog: [3, 4, 2, 5], seed: 41, singer: PALETTES.cat, by: '미유', color: '#ff9fc0', lv: [3, 6, 8] },
  { id: 'moon', name: '달밤 질주', bpm: 144, key: 62, scale: 'minor', style: 'dance', prog: [0, 6, 5, 4], seed: 59, singer: PALETTES.wolf, by: '루', color: '#b99cff', lv: [4, 7, 9] },
  { id: 'galaxy', name: '은하 축제', bpm: 156, key: 64, scale: 'major', style: 'dance', prog: [0, 4, 5, 2, 3, 0, 3, 4], seed: 73, singer: PALETTES.tanuki, by: '포코', color: '#6fdc8c', lv: [5, 8, 10] }
];

export const DIFFS = [
  { id: 0, name: '쉬움', color: '#6fdc8c' },
  { id: 1, name: '보통', color: '#ffd27a' },
  { id: 2, name: '어려움', color: '#ff7b8a' }
];

export const LANES = 4;
export const LANE_COLORS = ['#ff9fc0', '#8fc4f0', '#8fc4f0', '#ff9fc0'];
export const KEYS = [['KeyD', 'KeyS', 'ArrowLeft'], ['KeyF', 'ArrowDown'], ['KeyJ', 'ArrowUp'], ['KeyK', 'KeyL', 'ArrowRight']];
export const KEY_NAMES = ['D', 'F', 'J', 'K'];

// 판정 (초)
export const JUDGE = [
  { name: '완벽', w: 0.05, v: 1, col: '#ffd27a' },
  { name: '좋아', w: 0.095, v: 0.7, col: '#ff9fc0' },
  { name: '괜찮아', w: 0.14, v: 0.35, col: '#8fc4f0' }
];
export const MISS = { name: '놓침', v: 0, col: '#9a8fba' };

export const RANKS = [[950000, 'S'], [900000, 'A'], [800000, 'B'], [700000, 'C'], [0, 'D']];
export function rankOf(score) { for (const [s, r] of RANKS) if (score >= s) return r; return 'D'; }
