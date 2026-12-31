// 케모미미 달빛 격투대회: 선수·기술·무대 표
// 시간은 모두 프레임(1/60초), 거리는 논리 픽셀(선수 키 약 105). x는 앞쪽(+), y는 발에서 위로(+).
import { PALETTES } from '../../../assets/kemo/char.js';

// 기술 = { n: 이름, dur: 길이, pose: 자세(draw.js), hits: [맞는 네모], ev: [일어나는 일], inv/armor/counter: [부터, 까지] }
// 맞는 네모 = { a, b: 프레임, x, w: 앞쪽 시작과 너비, y, h: 높이 시작과 폭, d: 피해, kx, ky: 밀리는 힘(ky가 있으면 띄움), st: 굳는 시간,
//             grab: 막기 무시(땅에 선 상대만), both: 앞뒤 모두, sure: 잡고 있는 상대에게 무조건, hold: 계속 붙잡기 }
// crouch: 앉은 채로 쓰는 기술(몸이 낮다)
// on: 맞으면(막히면 아님) 이어지는 기술 (상대를 붙잡음). pass: 상대를 뚫고 지나감
// ev.do = 'vel'(속도) 'shot'(날아가는 것) 'behind'(상대 뒤로) 'heal' 'shake' 'fx'
const hit = (a, b, x, w, y, h, d, kx, ky, st, o) => ({ a, b, x, w, y, h, d, kx, ky, st, ...o });
const vel = (f, vx, vy) => ({ f, do: 'vel', vx, vy });
const shot = (f, s) => ({ f, do: 'shot', s });

// 모두가 쓰는 기본 공격. r: 팔 길이, q: 빠르기(작을수록 빠름)
export function normals(r = 1, q = 1) {
  const F = (n) => Math.max(1, Math.round(n * q));
  return {
    l1: { n: '약', rank: 1, dur: F(17), pose: 'jab', hits: [hit(F(5), F(5) + 3, 6, 50 * r, 36, 34, 3.2, 3, 0, 17)] },
    l2: { n: '약', rank: 2, dur: F(19), pose: 'cross', ev: [vel(2, 2.5)], hits: [hit(F(5), F(5) + 3, 6, 54 * r, 36, 34, 3.4, 3, 0, 19)] },
    l3: { n: '약', rank: 3, dur: F(36), pose: 'kick', ev: [vel(3, 3.5)], hits: [hit(F(7), F(7) + 4, 6, 62 * r, 26, 44, 5, 9, 0, 22)] },
    h: { n: '강', rank: 4, dur: F(38), pose: 'strong', ev: [vel(8, 4)], hits: [hit(F(13), F(13) + 5, 4, 72 * r, 20, 72, 10, 6, 8, 30)] },
    // 앉기 + 약 (두 번 이어짐) / 앉기 + 강 (다리 걸기: 넘어뜨림)
    cl: { n: '약', rank: 1, dur: F(16), pose: 'cjab', crouch: true, hits: [hit(F(4), F(4) + 3, 6, 46 * r, 8, 34, 2.6, 2.5, 0, 16)] },
    cl2: { n: '약', rank: 2, dur: F(24), pose: 'ckick', crouch: true, ev: [vel(2, 2)], hits: [hit(F(6), F(6) + 3, 6, 56 * r, 0, 32, 3, 4, 0, 18)] },
    ch: { n: '강', rank: 4, dur: F(42), pose: 'csweep', crouch: true, ev: [vel(6, 3.5)], hits: [hit(F(11), F(11) + 5, 0, 78 * r, 0, 30, 8, 4, 4.5, 30)] },
    al: { n: '약', rank: 1, dur: 26, pose: 'airkick', air: true, hits: [hit(4, 15, 0, 48 * r, -4, 56, 5, 4, 0, 20)] },
    ah: { n: '강', rank: 4, dur: 34, pose: 'dive', air: true, hits: [hit(9, 22, -6, 58 * r, -16, 62, 9, 6, 5, 28)] },
    th: { n: '던지기', rank: 4, dur: 26, pose: 'grab', on: 'th2', hits: [hit(4, 7, 0, 58, 10, 70, 0, 0, 0, 20, { grab: true })] },
    th2: { n: '던지기', rank: 9, dur: 34, pose: 'toss', hold: [26, 20], hits: [hit(14, 14, 0, 0, 0, 0, 11, 9, 8, 30, { sure: true })] }
  };
}

const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };

// ai: 거리별로 어떤 기술을 쓰면 좋은지 (컴퓨터가 참고) s1/s2/u: [가까이, 멀리], far: 멀리서 싸우기 좋아하는 정도 0~1
export const HEROES = [
  { id: 'miyu', name: '미유', ch: PALETTES.cat, alt: '#6aa8e8', col: '#f2c46b', type: '무엇이든 잘하는 권투선수',
    hp: 101, spd: 3.35, jump: 12.4, pow: 1.04, sz: 1, gear: 'boxer', stat: [3, 3, 3, 3, 3],
    ai: { s1: [0, 90], s2: [0, 70], s3: [0, 75], u: [30, 190], far: 0 },
    hi: '일단 해 보자냥!', win: '이겼다냥! 끝나고 다 같이 쿠키 먹자!',
    moves: { ...normals(1, 0.97),
      s1: { n: '냥냥 연타', d: '주먹을 빠르게 다섯 번', rank: 5, cd: 120, dur: 46, pose: 'flurry',
        ev: [vel(4, 5), vel(16, 3), vel(24, 3)],
        hits: [0, 1, 2, 3].map((i) => hit(7 + i * 5, 9 + i * 5, 4, 60, 30, 46, 2.3, 1.5, 0, 16)).concat(hit(28, 32, 4, 70, 26, 56, 4.5, 8, 6, 28)) },
      s2: { n: '고양이 어퍼', d: '솟아오르며 올려 친다. 뛰어드는 상대에게 강하다', rank: 5, cd: 170, dur: 50, pose: 'upper', inv: [0, 11],
        ev: [vel(5, 3, -10.5)], hits: [hit(5, 9, 0, 54, 20, 80, 7, 3, 10, 30), hit(10, 20, 0, 50, 40, 80, 5, 3, 8, 30)] },
      s3: { n: '빙글빙글 냥발', d: '낮게 돌며 앞뒤 발밑을 두 번 쓸어 넘어뜨린다', rank: 5, cd: 150, dur: 46, pose: 'cspin', crouch: true,
        ev: [vel(6, 4), vel(18, 4)], hits: [hit(8, 12, 0, 64, 0, 36, 4, 2, 0, 24, { both: true }), hit(20, 24, 0, 68, 0, 36, 5.5, 5, 6, 30, { both: true })] },
      u: { n: '냥냥 러시', d: '번개처럼 달려들어 연타를 퍼붓는다', rank: 6, dur: 62, pose: 'rush', inv: [0, 14], on: 'u2',
        ev: [vel(6, 13)], drag: 0.96, hits: [hit(6, 26, 0, 54, 10, 84, 6, 5, 0, 24)] },
      u2: { n: '냥냥 러시', rank: 9, dur: 78, pose: 'flurry', hold: [44, 0],
        hits: [6, 12, 18, 24, 30, 36, 42].map((f) => hit(f, f, 0, 0, 0, 0, 2.6, 0, 0, 20, { sure: true, hold: true })).concat(hit(56, 56, 0, 0, 0, 0, 12, 10, 10, 40, { sure: true, big: true })) }
    } },

  { id: 'koko', name: '코코', ch: PALETTES.fox, alt: '#4aa88a', col: '#f08a4b', type: '여우불로 골탕 먹이는 장난꾸러기',
    hp: 97, spd: 3.4, jump: 12.4, pow: 1.06, sz: 1, gear: 'scarf', stat: [2, 3, 3, 5, 2],
    ai: { s1: [130, 480], s2: [90, 300], s3: [70, 260], u: [100, 420], far: 0.6 },
    hi: '후후, 어디로 갈지 맞혀 봐!', win: '들켰다? 아니, 이번엔 내가 이겼지!',
    moves: { ...normals(1, 1),
      s1: { n: '여우불', d: '살짝 따라가는 불꽃을 날린다', rank: 5, cd: 105, dur: 38, pose: 'cast',
        ev: [shot(13, { k: 'fire', x: 34, y: 50, vx: 5.2, r: 13, d: 7, kx: 5, ky: 0, st: 24, life: 110, home: 0.05 })], hits: [] },
      s2: { n: '펑! 뒤에 있지', d: '연기와 함께 상대 등 뒤로 사라졌다 나타난다', rank: 5, cd: 190, dur: 46, pose: 'vanish', inv: [3, 20],
        ev: [{ f: 3, do: 'fx', k: 'smoke' }, { f: 14, do: 'behind', d: 46 }, { f: 14, do: 'fx', k: 'smoke' }], hits: [hit(21, 25, 0, 62, 14, 66, 8, 6, 7, 28)] },
      s3: { n: '불씨 놓기', d: '바닥에 불씨를 놓아둔다. 상대가 밟으면 화르륵', rank: 5, cd: 170, dur: 32, pose: 'cplace', crouch: true,
        ev: [shot(12, { k: 'ember', x: 52, y: 0, vx: 0.4, r: 15, d: 7, kx: 3, ky: 6, st: 26, life: 170, ground: true })], hits: [] },
      u: { n: '여우불 잔치', d: '여우불 일곱 개가 상대를 쫓아간다', rank: 6, dur: 74, pose: 'castup', inv: [0, 12],
        ev: [0, 1, 2, 3, 4, 5, 6].map((i) => shot(12 + i * 6, { k: 'fire', x: -20 + (i % 3) * 14, y: 80 + (i % 3) * 22, vx: 4 + (i % 2), vy: -2.5 + (i % 3) * 1.2, r: 13, d: 5.2, kx: 3, ky: i === 6 ? 8 : 0, st: 26, life: 150, home: 0.16, sup: true })), hits: [] }
    } },

  { id: 'ru', name: '루', ch: PALETTES.wolf, alt: '#3a7a8a', col: '#8d96a8', type: '팔이 긴 달밤의 검사',
    hp: 100, spd: 3.05, jump: 12.2, pow: 1.05, sz: 1.04, gear: 'sword', stat: [4, 3, 2, 5, 2],
    ai: { s1: [70, 210], s2: [90, 250], s3: [0, 85], u: [40, 330], far: 0.25 },
    hi: '…봐주지 않을게.', win: '…좋은 승부였어. 다친 데는 없지?',
    moves: { ...normals(1.18, 1.04),
      s1: { n: '달빛 베기', d: '초승달 모양 칼바람을 날린다', rank: 5, cd: 125, dur: 42, pose: 'slash',
        ev: [shot(13, { k: 'moon', x: 40, y: 46, vx: 7.5, r: 20, d: 7.5, kx: 6, ky: 0, st: 24, life: 28 })], hits: [hit(11, 15, 6, 60, 14, 80, 4, 2, 0, 20)] },
      s2: { n: '그림자 가르기', d: '상대를 뚫고 지나가며 벤다', rank: 5, cd: 180, dur: 46, pose: 'dashslash', pass: true, inv: [8, 18],
        ev: [vel(10, 14)], drag: 0.93, hits: [hit(10, 22, -20, 70, 10, 74, 9, 3, 7, 30)] },
      s3: { n: '초승달 올려 베기', d: '앉았다가 크게 올려 벤다. 뛰어드는 상대에게 강하다', rank: 5, cd: 165, dur: 46, pose: 'upslash', inv: [3, 11],
        ev: [vel(7, 3)], hits: [hit(9, 15, -10, 84, 10, 128, 9, 3, 10, 32)] },
      u: { n: '보름달 일섬', d: '달을 등지고 단숨에 가른다. 아주 멀리까지 닿는다', rank: 6, dur: 78, pose: 'issen', inv: [0, 26], pass: true,
        ev: [vel(24, 26), { f: 24, do: 'fx', k: 'moonline' }], drag: 0.86, hits: [hit(24, 34, -30, 90, 0, 110, 14, 3, 0, 40, { big: true }), hit(48, 50, -400, 800, 0, 200, 15, 6, 10, 40, { big: true, after: true })] }
    } },

  { id: 'bori', name: '보리', ch: PALETTES.bear, alt: '#c8553d', col: '#a8704c', type: '느리지만 한 방이 무거운 힘쟁이',
    hp: 112, spd: 2.5, jump: 11.4, pow: 1.09, sz: 1.16, gear: 'belt', stat: [5, 1, 5, 2, 1],
    ai: { s1: [110, 330], s2: [0, 130], s3: [0, 85], u: [40, 260], far: 0.1 },
    hi: '음냐… 살살 할게~', win: '하암, 이제 낮잠 자도 되지?',
    moves: { ...normals(1.05, 1.12),
      s1: { n: '쿵! 땅울림', d: '땅을 내리쳐 바닥을 타고 가는 충격을 보낸다', rank: 5, cd: 150, dur: 50, pose: 'pound', armor: [6, 18],
        ev: [{ f: 19, do: 'shake', n: 5 }, shot(19, { k: 'quake', x: 44, y: 14, vx: 6, r: 18, d: 7.5, kx: 3, ky: 7, st: 28, life: 50, ground: true })], hits: [hit(18, 21, 0, 62, 0, 70, 5, 2, 0, 22)] },
      s2: { n: '곰 끌어안기', d: '맞으면서도 다가가 꽉 안아 던진다. 막을 수 없다', rank: 5, cd: 220, dur: 48, pose: 'hug', on: 's2b', armor: [2, 18],
        ev: [vel(6, 7.5)], drag: 0.94, hits: [hit(12, 19, 0, 60, 6, 80, 0, 0, 0, 20, { grab: true })] },
      s2b: { n: '곰 끌어안기', rank: 9, dur: 62, pose: 'hughold', hold: [30, 22],
        hits: [hit(12, 12, 0, 0, 0, 0, 3, 0, 0, 20, { sure: true, hold: true }), hit(24, 24, 0, 0, 0, 0, 3, 0, 0, 20, { sure: true, hold: true }), hit(38, 38, 0, 0, 0, 0, 8, 9, 9, 40, { sure: true, big: true })] },
      s3: { n: '배 튕기기', d: '맞으면서도 버티다가 배로 튕겨 멀리 날려 보낸다', rank: 5, cd: 180, dur: 48, pose: 'belly', armor: [3, 18],
        ev: [vel(12, 7)], hits: [hit(14, 20, 0, 62, 8, 80, 9.5, 15, 5, 32)] },
      u: { n: '쿨쿨 곰 떨어지기', d: '높이 뛰어올라 온몸으로 떨어진다', rank: 6, dur: 92, pose: 'bodyslam', inv: [0, 40], leap: 34,
        ev: [vel(8, 0, -17), { f: 46, do: 'vel', vx: 0, vy: 16 }, { f: 52, do: 'shake', n: 14 },
          shot(52, { k: 'quake', x: 40, y: 14, vx: 8, r: 20, d: 6, kx: 3, ky: 7, st: 28, life: 40, ground: true, sup: true }), shot(52, { k: 'quake', x: -40, y: 14, vx: -8, r: 20, d: 6, kx: 3, ky: 7, st: 28, life: 40, ground: true, sup: true })],
        hits: [hit(47, 56, -70, 140, 0, 100, 20, 7, 11, 44, { big: true })] }
    } },

  { id: 'toto', name: '토토', ch: PALETTES.rabbit, alt: '#e88fb0', col: '#f4ede6', type: '높이 뛰고 스스로 치료하는 간호사',
    hp: 96, spd: 3.2, jump: 13.8, pow: 0.97, sz: 1, gear: 'nurse', stat: [2, 3, 3, 4, 5],
    ai: { s1: [120, 330], s2: [40, 170], s3: [85, 170], u: [0, 500], far: 0.45 },
    hi: '아프면 바로 말해 줘!', win: '자, 이제 반창고 붙이자. 이리 와!',
    moves: { ...normals(1, 1),
      s1: { n: '당근 던지기', d: '포물선으로 날아가 뛰는 상대도 맞힌다', rank: 5, cd: 105, dur: 34, pose: 'throw',
        ev: [shot(12, { k: 'carrot', x: 26, y: 78, vx: 6.4, vy: -4.4, g: 0.3, r: 12, d: 7, kx: 5, ky: 0, st: 24, life: 90 })], hits: [] },
      s2: { n: '깡충 발차기', d: '비스듬히 뛰어오르며 두 번 찬다', rank: 5, cd: 150, dur: 46, pose: 'airkick2', inv: [0, 7],
        ev: [vel(5, 7, -7.5)], hits: [hit(6, 12, 0, 54, 6, 70, 5, 3, 7, 26), hit(14, 26, 0, 54, 0, 70, 5.5, 6, 8, 28)] },
      s3: { n: '당근 쑥쑥', d: '조금 앞 땅에서 커다란 당근이 솟아오른다', rank: 5, cd: 160, dur: 36, pose: 'cplace', crouch: true,
        ev: [shot(10, { k: 'sprout', x: 125, y: 0, vx: 0, r: 22, d: 7.5, kx: 2, ky: 8.5, st: 30, life: 26, delay: 14, tall: 96, ground: true })], hits: [] },
      u: { n: '왕 주사 응급 처치', d: '커다란 주사기로 찌르고 체력을 되찾는다', rank: 6, dur: 74, pose: 'syringe', inv: [0, 20],
        ev: [vel(16, 9), { f: 30, do: 'heal', n: 14 }], drag: 0.9, hits: [hit(18, 28, 0, 104, 14, 72, 21, 9, 9, 40, { big: true })] }
    } },

  { id: 'kongi', name: '콩이', ch: PALETTES.dog, alt: '#7a6ad8', col: '#c9925a', type: '제일 빠른 막내',
    hp: 96, spd: 3.9, jump: 13, pow: 0.96, sz: 0.95, gear: 'bandana', stat: [2, 5, 2, 3, 4],
    ai: { s1: [120, 360], s2: [70, 230], s3: [100, 240], u: [40, 380], far: 0.1 },
    hi: '멍! 나 잡아 봐라!', win: '멍멍! 한 판 더! 한 판 더!',
    moves: { ...normals(0.97, 0.92),
      s1: { n: '통통 공', d: '바닥에 튕기며 굴러가는 공을 던진다', rank: 5, cd: 105, dur: 32, pose: 'throw',
        ev: [shot(11, { k: 'ball', x: 28, y: 64, vx: 6, vy: -1, g: 0.42, bounce: 0.9, r: 12, d: 6.5, kx: 5, ky: 0, st: 24, life: 100 })], hits: [] },
      s2: { n: '우다다 박치기', d: '멀리서도 한달음에 들이받는다', rank: 5, cd: 150, dur: 44, pose: 'headbutt',
        ev: [vel(7, 11.5)], drag: 0.95, hits: [hit(8, 22, 0, 46, 10, 70, 8.5, 7, 6, 28)] },
      s3: { n: '땅 파고 쏙', d: '땅속으로 파고들어 앞으로 가서 튀어나온다', rank: 5, cd: 180, dur: 58, pose: 'dig', inv: [7, 27], pass: true,
        ev: [{ f: 6, do: 'fx', k: 'dig' }, vel(7, 9), vel(16, 8), { f: 27, do: 'turn' }, { f: 27, do: 'fx', k: 'dig' }, vel(28, 1, -8)], drag: 0.985, hits: [hit(28, 38, -26, 60, 0, 84, 8, 3, 8, 30)] },
      u: { n: '멈출 수 없는 산책', d: '무대를 오가며 세 번 들이받는다', rank: 6, dur: 112, pose: 'dogrun', inv: [0, 74], pass: true,
        ev: [vel(8, 17), { f: 32, do: 'turn' }, vel(34, 17), { f: 58, do: 'turn' }, vel(60, 17)], drag: 0.955,
        hits: [hit(8, 28, -24, 72, 0, 80, 8.5, 0, 0, 52), hit(34, 54, -24, 72, 0, 110, 8.5, 0, 0, 52), hit(60, 80, -24, 72, 0, 110, 13, 8, 10, 40, { big: true })] }
    } },

  { id: 'momo', name: '모모', ch: PALETTES.hamster, alt: '#8fc46a', col: '#e8b07a', type: '작아서 맞히기 어려운 먹보',
    hp: 93, spd: 3.6, jump: 12.6, pow: 0.95, sz: 0.84, gear: 'none', stat: [2, 4, 1, 4, 5],
    ai: { s1: [100, 380], s2: [30, 210], s3: [90, 360], u: [60, 420], far: 0.45 },
    hi: '이기면 간식 주는 거지?', win: '배고파… 이겼으니까 두 그릇!',
    moves: { ...normals(0.98, 0.93),
      s1: { n: '씨앗 뱉기', d: '해바라기씨를 세 알 연달아 쏜다', rank: 5, cd: 115, dur: 40, pose: 'spit',
        ev: [0, 1, 2].map((i) => shot(9 + i * 7, { k: 'seed', x: 26, y: 52 + (i - 1) * 6, vx: 8.5, vy: (1 - i) * 0.5, r: 8, d: 2.9, kx: 2.5, ky: 0, st: 19, life: 60 })), hits: [] },
      s2: { n: '데굴데굴 쳇바퀴', d: '쳇바퀴를 타고 굴러가며 여러 번 부딪힌다', rank: 5, cd: 180, dur: 54, pose: 'wheel', armor: [4, 34],
        ev: [vel(6, 8.5)], drag: 0.985, hits: [8, 15, 22].map((f) => hit(f, f + 4, -20, 56, 0, 74, 3, 3, 0, 20)).concat(hit(30, 35, -20, 60, 0, 74, 4, 7, 8, 30)) },
      s3: { n: '도토리 굴리기', d: '커다란 도토리를 바닥으로 천천히 굴린다', rank: 5, cd: 160, dur: 34, pose: 'cplace', crouch: true,
        ev: [shot(12, { k: 'acorn', x: 34, y: 0, vx: 3.4, r: 15, d: 7, kx: 4, ky: 5.5, st: 26, life: 120, ground: true })], hits: [] },
      u: { n: '볼 주머니 대방출', d: '모아 둔 간식이 하늘에서 쏟아진다', rank: 6, dur: 86, pose: 'castup', inv: [0, 14],
        ev: Array.from({ length: 10 }, (_, i) => shot(14 + i * 5, { k: 'food', v: i, track: [0, 60, -50, 20, -20, 80, -80, 35, -35, 0][i], y: 330, vx: 0, vy: 6, g: 0.22, r: 16, d: 6.6, kx: 1.5, ky: i > 7 ? 7 : 0, st: 24, life: 90, sup: true })), hits: [] }
    } },

  { id: 'poko', name: '포코', ch: PALETTES.tanuki, alt: '#d8a03a', col: '#b08a68', type: '무엇이 될지 모르는 둔갑술사',
    hp: 104, spd: 3, jump: 12.2, pow: 1.07, sz: 1.02, gear: 'leaf', stat: [3, 2, 4, 4, 2],
    ai: { s1: [100, 300], s2: [20, 150], s3: [0, 80], u: [0, 460], far: 0.35 },
    hi: '이번엔 진짜 성공이야!', win: '봤지? 둔갑 성공! …어, 꼬리가 나왔네.',
    moves: { ...normals(1, 1.03),
      s1: { n: '나뭇잎 부메랑', d: '갔다가 돌아오며 두 번 맞힌다', rank: 5, cd: 130, dur: 36, pose: 'throw',
        ev: [shot(12, { k: 'leaf', x: 30, y: 52, vx: 8.2, ret: 0.24, r: 14, d: 4.8, kx: 4, ky: 0, st: 24, life: 110, hits: 2, gap: 16 })], hits: [] },
      s2: { n: '돌덩이 둔갑', d: '뛰어올라 돌로 변해 떨어진다. 돌일 때는 끄떡없다', rank: 5, cd: 190, dur: 66, pose: 'stone', inv: [10, 40],
        ev: [vel(5, 5, -11), { f: 14, do: 'fx', k: 'smoke' }, vel(18, 1, 10), { f: 28, do: 'shake', n: 5 }], hits: [hit(18, 32, -32, 64, -8, 80, 10, 5, 8, 32)] },
      s3: { n: '찻주전자 둔갑', d: '찻주전자로 변해 뜨거운 김을 앞뒤로 뿜는다. 변한 동안은 맞아도 버틴다', rank: 5, cd: 190, dur: 56, pose: 'pot', armor: [6, 34],
        ev: [{ f: 5, do: 'fx', k: 'smoke' }, { f: 14, do: 'fx', k: 'steam' }, { f: 24, do: 'fx', k: 'steam' }, { f: 34, do: 'fx', k: 'steam' }],
        hits: [hit(14, 17, 0, 74, 0, 80, 3, 1, 0, 22, { both: true }), hit(24, 27, 0, 78, 0, 80, 3, 1, 0, 22, { both: true }), hit(34, 38, 0, 82, 0, 86, 5, 7, 7, 30, { both: true })] },
      u: { n: '커다란 종 둔갑', d: '상대 머리 위에 커다란 종이 되어 떨어진다. 댕—', rank: 6, dur: 96, pose: 'bell', inv: [0, 66],
        ev: [{ f: 6, do: 'fx', k: 'smoke' }, { f: 22, do: 'above' }, vel(44, 0, 17), { f: 56, do: 'shake', n: 12 }], hits: [hit(44, 62, -58, 116, -10, 120, 29, 6, 10, 46, { big: true })] }
    } },

  { id: 'nabi', name: '나비', ch: NABI, alt: '#9a6ad0', col: '#e8a05e', type: '받아치기가 매서운 조용한 고양이',
    hp: 98, spd: 3.55, jump: 12.8, pow: 1.05, sz: 0.98, gear: 'bell', stat: [3, 4, 2, 4, 3],
    ai: { s1: [0, 90], s2: [60, 200], s3: [30, 95], u: [20, 200], far: 0.05, counter: true },
    hi: '쉿… 발소리가 들려.', win: '다 들렸어. 네가 어디로 움직일지.',
    moves: { ...normals(1, 0.95),
      s1: { n: '귀 기울이기', d: '잠깐 자세를 잡고, 그때 들어온 공격을 받아친다', rank: 5, cd: 140, dur: 46, pose: 'stance', counter: [3, 32], on: 's1b', hits: [] },
      s1b: { n: '귀 기울이기', rank: 9, dur: 34, pose: 'slash', inv: [0, 20],
        ev: [{ f: 1, do: 'behind', d: 42 }], hits: [hit(5, 9, -10, 80, 6, 86, 12, 7, 8, 34, { big: true })] },
      s2: { n: '살금살금 미끄럼', d: '바닥에 납작 엎드려 날아오는 것 밑으로 파고든다', rank: 5, cd: 140, dur: 40, pose: 'slide', low: [4, 26],
        ev: [vel(5, 10.5)], drag: 0.95, hits: [hit(7, 20, 0, 54, 0, 34, 8, 4, 7, 28)] },
      s3: { n: '할퀴고 빠지기', d: '발목을 할퀴고 훌쩍 물러난다', rank: 5, cd: 130, dur: 40, pose: 'cscratch', crouch: true, inv: [17, 30],
        ev: [vel(5, 6), vel(17, -8, -5)], hits: [hit(7, 12, 0, 66, 0, 40, 7.5, 4, 5, 28)] },
      u: { n: '불 꺼진 밤', d: '무대가 캄캄해지고, 어둠 속에서 발톱이 번뜩인다', rank: 6, dur: 70, pose: 'dashslash', inv: [0, 18], on: 'u2',
        ev: [vel(10, 12)], drag: 0.94, hits: [hit(10, 24, 0, 64, 0, 90, 5, 5, 0, 24)] },
      u2: { n: '불 꺼진 밤', rank: 9, dur: 88, pose: 'night', hold: [40, 0], dark: true, inv: [0, 88],
        hits: [10, 18, 26, 34, 42, 50].map((f) => hit(f, f, 0, 0, 0, 0, 3, 0, 0, 20, { sure: true, hold: true })).concat(hit(64, 64, 0, 0, 0, 0, 12, 10, 10, 44, { sure: true, big: true })) }
    } },

  { id: 'ari', name: '아리', ch: ARI, alt: '#3a5a9a', col: '#c23a6a', type: '천 년 묵은 라이벌', locked: true,
    hp: 104, spd: 3.05, jump: 12.4, pow: 1.02, sz: 1.04, gear: 'orb', stat: [4, 2, 3, 5, 2],
    ai: { s1: [130, 460], s2: [0, 100], s3: [20, 95], u: [60, 460], far: 0.5 },
    hi: '후훗, 어디 놀아 볼까?', win: '후훗, 아직 멀었단다. …또 올 거지?',
    moves: { ...normals(1.08, 1.02),
      s1: { n: '여우 구슬', d: '느리지만 끈질기게 따라가는 구슬. 두 번 맞는다', rank: 5, cd: 150, dur: 42, pose: 'cast',
        ev: [shot(15, { k: 'orb', x: 38, y: 56, vx: 3.6, r: 17, d: 4.5, kx: 4, ky: 0, st: 24, life: 150, home: 0.07, hits: 2, gap: 14 })], hits: [] },
      s2: { n: '아홉 꼬리 휩쓸기', d: '꼬리를 활짝 펴 앞뒤를 모두 쓸어 낸다', rank: 5, cd: 180, dur: 48, pose: 'tails', inv: [3, 12],
        hits: [hit(11, 14, 0, 84, 0, 96, 4, 1, 0, 22, { both: true }), hit(19, 23, 0, 88, 0, 96, 6.5, 8, 8, 30, { both: true })] },
      s3: { n: '여우불 울타리', d: '앞뒤로 불기둥을 세워 다가오는 상대를 막는다', rank: 5, cd: 200, dur: 46, pose: 'tails', crouch: true,
        ev: [-1, 1].map((q) => shot(8, { k: 'pillar', x: q * 56, y: 0, vx: 0, r: 26, d: 6.5, kx: 4, ky: 7.5, st: 30, life: 28, delay: 14, tall: 130 })), hits: [] },
      u: { n: '천 년의 여우불', d: '상대 발밑에서 불기둥이 차례로 솟아오른다', rank: 6, dur: 84, pose: 'castup', inv: [0, 14],
        ev: [0, 1, 2, 3, 4].map((i) => shot(12 + i * 12, { k: 'pillar', track: 0, vx: 0, r: 34, d: 7.2, kx: 1.5, ky: 8, st: 32, life: 34, delay: 16, tall: 150, sup: true, hits: 1 })), hits: [] }
    } }
];
export const HERO = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const STAT_NAMES = ['힘', '빠르기', '튼튼함', '거리', '몸놀림']; // 몸놀림 = 점프 높이·작은 몸·스스로 회복

export const STAGES = [
  { id: 'plaza', name: '달맞이 축제 마당' },
  { id: 'cafe', name: '카페 앞 밤거리' },
  { id: 'forest', name: '반딧불이 숲' },
  { id: 'pier', name: '별빛 부두' },
  { id: 'snow', name: '눈 내리는 언덕' },
  { id: 'shrine', name: '여우불 신전' }
];
export const HOME = { miyu: 'cafe', koko: 'plaza', ru: 'snow', bori: 'forest', toto: 'pier', kongi: 'plaza', momo: 'cafe', poko: 'forest', nabi: 'pier', ari: 'shrine' };

// 난이도: lv = 컴퓨터 솜씨(대회에서 첫 대결 → 마지막), dmg = 컴퓨터가 주는 피해
export const DIFFS = [
  { id: 'easy', name: '쉬움', lv: [0.02, 0.35], dmg: 0.7 },
  { id: 'normal', name: '보통', lv: [0.2, 0.68], dmg: 0.9 },
  { id: 'hard', name: '어려움', lv: [0.5, 1], dmg: 1.05 }
];
export const LADDER = 7; // 대회에서 싸우는 수 (마지막은 아리)

// 대회 상대 순서: 자기를 뺀 친구들 중 여섯, 마지막은 아리
export function ladder(hero, rnd = Math.random) {
  const pool = HEROES.filter((h) => h.id !== hero && h.id !== 'ari').map((h) => h.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return [...pool.slice(0, LADDER - 1), 'ari'];
}
export const ladderLv = (diff, i) => DIFFS[diff].lv[0] + (DIFFS[diff].lv[1] - DIFFS[diff].lv[0]) * i / (LADDER - 1);
// 연승 도전: n번 이긴 뒤 만나는 상대
export const streakFoe = (n) => ({ lv: Math.min(1, 0.12 + n * 0.075), dmg: Math.min(1.5, 0.8 + n * 0.035) });
export const STREAK_HEAL = 0.3;
