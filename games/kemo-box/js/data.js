// 보리의 상자 밀기: 월드 표 (판은 levels.js, 생성기로 만든 뒤 최소 밀기 횟수를 같이 저장)
import { PALETTES } from '../../../assets/kemo/char.js';
export { LEVELS } from './levels.js';

export const HERO = { name: '보리', pal: PALETTES.bear };

// 월드: 이름, 바닥 두 색, 벽 색(위/옆), 상자 색, 주인(인사하는 케모미미)
export const WORLDS = [
  { name: '콩이네 장난감 창고', floor: ['#3a2e5c', '#43356a'], wall: ['#6b5a9a', '#4a3d72'], crate: '#c98a55', host: PALETTES.dog, hello: '장난감 상자 정리 좀 도와줘! 멍!' },
  { name: '코코네 우체국', floor: ['#2f3550', '#383f5e'], wall: ['#5a6a9a', '#3d4a72'], crate: '#e0a05a', host: PALETTES.fox, hello: '소포를 제자리에 놓아 줘!' },
  { name: '토토네 당근 밭', floor: ['#2c3e3a', '#344a44'], wall: ['#5a8a6a', '#3d6a4d'], crate: '#e8925a', host: PALETTES.rabbit, hello: '당근 상자를 옮겨 줄래?' },
  { name: '루의 도서관', floor: ['#3a2a40', '#45324c'], wall: ['#8a5a7a', '#6a3d5a'], crate: '#b07a4a', host: PALETTES.wolf, hello: '책 상자는 무거우니까 조심해.' },
  { name: '미유네 과자점', floor: ['#40303a', '#4c3844'], wall: ['#b06a8a', '#8a4d6a'], crate: '#f0b070', host: PALETTES.cat, hello: '과자 상자 정리 부탁해냥!' },
  { name: '포코네 별빛 다락방', floor: ['#22203e', '#2a284a'], wall: ['#4a4a8a', '#33336a'], crate: '#d9b070', host: PALETTES.tanuki, hello: '여기가 마지막 다락방이야.' }
];
export const PER_WORLD = 10;
