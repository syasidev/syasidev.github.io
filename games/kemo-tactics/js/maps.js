// 케모미미 별의 기사단: 장(전투 지도) 표
// 지도 글자는 data.js의 TERRAIN. 좌표는 [x(열), y(줄)].
// enemies: [병종, 레벨, x, y, { ai: charge|hold|guard|heal|thief|still, boss, name, drop, wake(턴), gold, uid }]
// goal: rout(전멸) boss(우두머리) seize(미유가 옥좌) survive(턴 버티기) defend(칸 지키기) escape(미유가 출구)
// newcomers: 이 장에서 처음 합류 (at 고정 칸), allies: 초록 편, talks: 대화(recruit), events: 턴 이벤트
// gift: 장을 시작할 때 받는 물건, reward: 깨면 받는 금화, after: 깨면 열리는 외전
const W = (s) => s.trim().split('\n').map((r) => r.trim());

export const CHAPTERS = [
  { id: 'c1', n: '별빛 마을의 아침', region: 'meadow', deploy: 3, goal: { type: 'rout' }, reward: 500,
    map: W(`
      TT..TTT...MMMM
      T.....T.,,.MMM
      ..H....,,....M
      ......,,..T...
      ..bb.,,..TT...
      .bbb.,...T....
      ....,,......~~
      ...,,..T...~~~
      ..,,..TT..~~~~
      ..,...T...~~~~`),
    start: [[1, 8], [2, 9], [0, 9]], fixed: { miyu: [1, 8], kongi: [2, 9], toto: [0, 9] },
    enemies: [['e_slime', 1, 6, 4], ['e_slime', 1, 8, 3], ['e_slime', 1, 9, 6, { ai: 'hold' }], ['e_slime', 2, 10, 6, { ai: 'hold' }], ['e_slime', 2, 11, 2, { ai: 'hold' }], ['e_slime', 3, 12, 3, { ai: 'hold', boss: 1, name: '대장 슬라임', gold: 100 }]],
    villages: { '2,2': { item: 'potion', say: 'v_c1' } } },

  { id: 'c2', n: '돌다리를 지켜라', region: 'meadow', deploy: 4, goal: { type: 'defend', turns: 6, tiles: [[7, 11], [8, 11]] }, reward: 700,
    map: W(`
      MMM..TT....TTMMM
      M.....T..,....MM
      ..TT....,,..T...
      .TT....,,...TT..
      ......,,........
      ~~~~=~~~~~~=~~~~
      ~~~~=~~~~~~=~~~~
      ...,,......,,...
      ..,,..T..T..,,..
      .H,..TT..TT...H.
      ..,,.........,,.
      TT..,,.FF.,,..TT`),
    newcomers: [{ id: 'bori', at: [4, 7] }],
    start: [[6, 10], [5, 10], [7, 9], [8, 10], [9, 10]], fixed: { bori: [4, 7] },
    enemies: [['e_sword', 2, 4, 3], ['e_sword', 2, 11, 2], ['e_axe', 2, 7, 1], ['e_slime', 1, 2, 2], ['e_bow', 2, 9, 1, { ai: 'hold', wake: 2 }]],
    reinf: [
      { turn: 2, units: [['e_sword', 2, 8, 0], ['e_slime', 2, 3, 0]] },
      { turn: 3, units: [['e_axe', 2, 4, 0], ['e_lance', 2, 11, 0]] },
      { turn: 4, units: [['e_wolf', 2, 3, 0], ['e_wolf', 2, 9, 0]] },
      { turn: 5, units: [['e_lance', 3, 10, 0, { drop: 'potion' }]] }],
    villages: { '1,9': { item: 'potion', say: 'v_c2a' }, '14,9': { gold: 300, say: 'v_c2b' } } },

  { id: 'c3', n: '여우 숲의 불빛', region: 'forest', deploy: 5, goal: { type: 'boss' }, reward: 800,
    map: W(`
      TTTT..TTT...MMTTTT
      TT....TT..F..MTTTT
      T..H..T.......TTTT
      ...TT...TT..T..TT.
      ..TTT..TTT.TTT....
      .......T.....T..H.
      ..,,,,,,,,,,,,,,,.
      .,,..TT...TT...TT.
      .,..TTT..TTTT..TT.
      .,...T....TT......
      .,................
      ..b.bb..TTT...TTTT`),
    newcomers: [{ id: 'koko', at: [16, 3] }],
    start: [[1, 10], [2, 10], [1, 9], [3, 10], [2, 11], [0, 10]], fixed: { koko: [16, 3] },
    enemies: [['e_slime', 2, 14, 4], ['e_wolf', 2, 15, 6], ['e_sword', 2, 12, 3], ['e_sword', 3, 7, 6, { ai: 'hold', wake: 2 }], ['e_axe', 3, 8, 8, { ai: 'hold' }], ['e_bow', 3, 11, 5, { ai: 'hold' }], ['e_slime', 3, 4, 4, { ai: 'hold' }], ['e_lance', 4, 9, 1, { ai: 'hold', wake: 3 }],
      ['e_sword', 6, 10, 1, { ai: 'guard', boss: 1, name: '그림자 기사 가시', drop: 'b_spd', gold: 300 }]],
    reinf: [{ turn: 4, units: [['e_wolf', 3, 17, 10]] }],
    villages: { '3,2': { item: 'b_lck', say: 'v_c3a' }, '16,5': { item: 'potion', say: 'v_c3b' } } },

  { id: 'c4', n: '달밤의 늑대 기사', region: 'castle', deploy: 6, goal: { type: 'seize' }, reward: 1000,
    map: W(`
      ...TT.....########
      ..TTT.....#ffffff#
      ...T......#fPffPf#
      .H.....,,,ffffffG#
      ......,,..#fPffPf#
      ..TT..,...#ffffff#
      .TTT..,...##ff####
      ......,.....ff....
      ..M...,,,,,,,,....
      .MM..TT......TT.H.
      ..M..TT...T..TT...
      ......,........MM.`),
    allies: [{ id: 'ru', at: [8, 8], ai: 'charge' }],
    talks: [{ a: 'miyu', b: 'ru', recruit: 1, lines: 't_c4' }],
    start: [[1, 10], [0, 11], [1, 11], [2, 11], [0, 10], [3, 11], [0, 9]],
    enemies: [['e_cav', 3, 12, 9], ['e_cav', 4, 14, 7, { ai: 'hold', wake: 2 }], ['e_lance', 4, 9, 6], ['e_sword', 4, 8, 4, { ai: 'hold', wake: 3 }], ['e_bow', 4, 6, 1, { ai: 'hold' }], ['e_axe', 4, 4, 2, { ai: 'hold', wake: 2 }], ['e_lance', 5, 12, 7, { ai: 'hold' }], ['e_lance', 5, 11, 3, { ai: 'hold' }],
      ['e_bow', 5, 13, 2, { ai: 'hold' }], ['e_mage', 5, 14, 4, { ai: 'hold' }], ['e_lance', 8, 16, 3, { ai: 'guard', boss: 1, name: '그림자 대장 뾰족창', drop: 'javelin', gold: 400 }]],
    reinf: [{ turn: 5, units: [['e_cav', 5, 17, 11]] }],
    villages: { '1,3': { item: 'hipotion', say: 'v_c4a' }, '16,9': { item: 'b_def', say: 'v_c4b' } } },

  { id: 'c5', n: '모모의 비밀 창고', region: 'fort', deploy: 6, goal: { type: 'seize' }, reward: 1200, gift: ['key'],
    map: W(`
      ##################
      #fff#ffffffff#ffG#
      #fff#fPffffPf#fff#
      #fffDffffffffDfff#
      #####ffffffff#####
      #CfC#fPffffPf#CfC#
      #fff#ffffffff#fff#
      ##D##ffffffff##D##
      #fffffffffffffffff
      #fPffffffffffffPf#
      #ffffff,,,,ffffff#
      #######,,,,#######`),
    allies: [{ cls: 'villager', lv: 1, at: [1, 1], o: { id: 'momo', ai: 'still', uid: 'momo_cell' } }],
    talks: [{ a: '*', bu: 'momo_cell', recruit: 1, lines: 't_c5' }],
    start: [[7, 11], [8, 11], [9, 11], [10, 11], [7, 10], [10, 10], [8, 10]],
    enemies: [['e_thief', 5, 3, 8, { ai: 'thief' }], ['e_thief', 5, 14, 8, { ai: 'thief' }], ['e_sword', 5, 6, 6], ['e_lance', 5, 11, 6], ['e_axe', 5, 8, 5], ['e_bow', 5, 9, 3, { ai: 'hold' }], ['e_mage', 6, 6, 2, { ai: 'hold' }], ['e_sword', 6, 11, 1, { ai: 'hold' }],
      ['e_knight', 6, 14, 2, { ai: 'hold' }], ['e_priest', 5, 8, 1, { ai: 'heal' }], ['e_knight', 9, 16, 1, { ai: 'guard', boss: 1, name: '자물쇠 그림자', drop: 'key', gold: 500 }]],
    chests: { '1,5': { item: 'b_str' }, '3,5': { gold: 600 }, '14,5': { item: 'ksword' }, '16,5': { item: 'hipotion' } } },

  { id: 'c6', n: '하늘을 나는 술래', region: 'forest', deploy: 7, goal: { type: 'escape' }, reward: 1200,
    map: W(`
      MMMTTT...TTTTT...MMMMM
      MM.TT...,,..TT.....MME
      ...,,,,,,..,,,,,,....E
      ..,,.T....TT....,,..,E
      .,,..TT..~~~~...TT.,,.
      .,...T...~~~~.......,.
      .,......====,,,,,,,,,.
      ,,..TT...~~~~..TT.....
      ...TTT...~~~~..TTT..MM
      ..T........T........MM
      ......TT......H......M`),
    allies: [{ id: 'nabi', at: [12, 0], ai: 'charge' }],
    events: [{ turn: 2, phase: 'p', key: 'e_c6_nabi', join: ['nabi'] }],
    start: [[1, 6], [0, 7], [1, 7], [0, 6], [1, 8], [2, 5], [0, 8], [2, 9]],
    enemies: [['e_wolf', 5, 5, 3], ['e_bat', 5, 8, 1], ['e_bat', 6, 13, 3, { ai: 'hold', wake: 2 }], ['e_sword', 6, 13, 6, { ai: 'hold' }], ['e_lance', 6, 14, 2, { ai: 'hold' }], ['e_bow', 6, 16, 4, { ai: 'hold' }], ['e_axe', 6, 18, 6, { ai: 'hold' }], ['e_cav', 6, 17, 9], ['e_mage', 7, 19, 2, { ai: 'hold' }], ['e_lance', 7, 20, 3, { ai: 'hold' }]],
    reinf: [{ turn: 2, units: [['e_cav', 6, 0, 2]] }, { turn: 3, units: [['e_wolf', 6, 0, 9], ['e_bat', 6, 0, 4]] }, { turn: 4, units: [['e_cav', 7, 0, 5], ['e_axe', 6, 0, 7]] }, { turn: 6, units: [['e_cav', 7, 0, 6]] }],
    villages: { '14,10': { item: 'b_mag', say: 'v_c6' } } },

  { id: 'c7', n: '너구리 극단의 축제', region: 'town', deploy: 7, goal: { type: 'boss' }, reward: 1500,
    map: W(`
      TT....h.H..h......TT
      T.....,,,,,,,.....,T
      ..h,,,,....,,,,h,,..
      .H,...bb.bb...,,.H..
      ..,..b......b..,....
      ,,,,,,,,,,,,,,,,,,,,
      ..,..b......b..,....
      .H,...bb.bb...,..H..
      ..h,,,,....,,,,h,...
      T.....,,,,,,,......T
      TT....h..h...F....TT`),
    allies: [{ id: 'poko', at: [9, 4], ai: 'still' }],
    talks: [{ a: 'miyu', b: 'poko', recruit: 1, lines: 't_c7' }, { a: 'koko', b: 'poko', recruit: 1, lines: 't_c7k' }],
    start: [[0, 5], [1, 5], [0, 4], [0, 6], [1, 4], [1, 6], [2, 5], [0, 3]],
    enemies: [['e_thief', 7, 19, 1, { ai: 'thief' }], ['e_thief', 7, 19, 9, { ai: 'thief', drop: 'b_skl' }], ['e_thief', 8, 16, 0, { ai: 'thief' }], ['e_sword', 7, 14, 4], ['e_axe', 7, 13, 6], ['e_lance', 7, 16, 5], ['e_bow', 7, 14, 3, { ai: 'hold' }], ['e_mage', 7, 14, 7, { ai: 'hold' }], ['e_wolf', 7, 18, 4],
      ['e_thief', 11, 13, 10, { ai: 'guard', boss: 1, name: '탐욕 도둑 대장', drop: 'sknife', gold: 800 }]],
    reinf: [{ turn: 3, units: [['e_thief', 7, 19, 5, { ai: 'thief' }], ['e_bat', 7, 19, 0]] }, { turn: 5, units: [['e_sword', 8, 19, 5], ['e_axe', 8, 19, 4]] }],
    villages: { '8,0': { item: 'b_hp', say: 'v_c7a' }, '1,3': { gold: 500, say: 'v_c7b' }, '17,3': { item: 'hipotion', say: 'v_c7c' }, '1,7': { item: 'key', say: 'v_c7d' }, '17,7': { item: 'thunder', say: 'v_c7e' } } },

  { id: 'c8', n: '눈보라 고개', region: 'snow', deploy: 8, goal: { type: 'boss' }, reward: 1600,
    map: W(`
      MMMMM**TT***MMMMMMMM
      MMM****TT**,,*MMMMMM
      MM**,,,,,,,,*****MMM
      M**,,**MM***,,***F*M
      M*,,***MMM**T*,,***M
      **,**T*MM***TT**,,**
      *,,**TT****,,***T*,*
      *,***T**,,,,**MM**,*
      *,*****,,***MMMM**,*
      *,,***,,**H**MM***,*
      **,,,,,***********,*
      M***MMM**TT****MMM**`),
    start: [[1, 10], [2, 10], [1, 9], [0, 10], [1, 11], [2, 11], [3, 10], [0, 9], [3, 11]],
    enemies: [['e_wolf', 9, 5, 4], ['e_wolf', 9, 6, 6], ['e_axe', 8, 8, 2], ['e_lance', 8, 11, 6], ['e_bow', 9, 12, 5, { ai: 'hold' }], ['e_sword', 9, 13, 2], ['e_mage', 9, 15, 3, { ai: 'hold' }], ['e_knight', 9, 16, 5, { ai: 'hold' }], ['e_priest', 9, 18, 2, { ai: 'heal' }], ['e_axe', 9, 18, 4, { ai: 'hold' }], ['e_bat', 9, 14, 8],
      ['e_axe', 13, 17, 3, { ai: 'guard', boss: 1, name: '악몽 장군 송곳니', drop: 'saxe', gold: 900 }]],
    reinf: [{ turn: 3, units: [['e_wolf', 9, 0, 6], ['e_wolf', 9, 0, 5], ['e_sword', 9, 0, 4]], say: 'r_ambush' }, { turn: 3, units: [['e_bat', 9, 19, 9], ['e_bat', 9, 19, 10]] }, { turn: 5, units: [['e_axe', 10, 8, 11], ['e_lance', 10, 13, 11]] }],
    villages: { '10,9': { item: 'b_res', say: 'v_c8' } } },

  { id: 'c9', n: '검은 구슬의 아리', region: 'shrine', deploy: 8, goal: { type: 'survive', turns: 6 }, reward: 1800, gift: ['seal', 'seal'],
    map: W(`
      TT..RR..##ff##..RR..TT
      T...R...#ffff#...R...T
      ..bb....#fGff#....bb..
      .bb.....##ff##.....bb.
      ....RR.....,.....RR...
      ..,,,,,,,,,,,,,,,,,,..
      ..,..T....,,....T..,..
      ..,.TT..R.,,.R..TT.,..
      ..,..T....,,....T..,..
      ..,,,,,,,,,,,,,,,,,,..
      .H..TT.....,.....TT.H.
      ......F....,....F.....`),
    start: [[9, 9], [10, 9], [11, 9], [12, 9], [9, 10], [12, 10], [10, 11], [11, 11], [10, 10]],
    enemies: [['e_ari', 12, 10, 2, { ai: 'hold', name: '홀린 아리', uid: 'ari9', items: ['spark'], st: { hp: 12, mag: -5, def: 3, res: 3, spd: -6 } }], ['e_ghost', 8, 6, 1], ['e_mage', 8, 9, 4, { ai: 'hold' }], ['e_mage', 8, 13, 4, { ai: 'hold' }], ['e_sword', 8, 4, 5], ['e_lance', 8, 17, 5], ['e_wolf', 8, 2, 3, { ai: 'hold', wake: 3 }]],
    reinf: [{ turn: 2, units: [['e_ghost', 8, 21, 6]] }, { turn: 3, units: [['e_wolf', 8, 0, 11], ['e_wolf', 8, 21, 11]] }, { turn: 4, units: [['e_mage', 9, 0, 1]] }, { turn: 5, units: [['e_axe', 9, 21, 9]] }],
    villages: { '1,10': { item: 'hipotion', say: 'v_c9a' }, '20,10': { item: 'b_skl', say: 'v_c9b' } } },

  { id: 'c10', n: '모래 바다의 요새', region: 'desert', deploy: 8, goal: { type: 'seize' }, reward: 2000,
    map: W(`
      ssssss######ssssssss
      sss..s#ffGf#sss..sss
      ss..ss#fPPf#sss.ssss
      s.H.ss##DD##ss..s.ss
      ss..sssssssssssssss.
      sssssRsssss,ssRssss.
      sMMssss,,,,,sssssMMs
      sMssss,,ssss,ssssMMs
      sssRss,sssRs,sssssss
      ss,,,,,sssss,,,,,Hss
      ss,sssssMMsssssssss.
      s,ssssssMMsssss....s`),
    start: [[1, 11], [2, 10], [1, 10], [2, 9], [3, 9], [4, 9], [0, 11], [2, 11], [5, 9]],
    enemies: [['e_cav', 11, 14, 8], ['e_cav', 11, 15, 6], ['e_axe', 11, 10, 6], ['e_bow', 11, 11, 5, { ai: 'hold' }], ['e_lance', 11, 7, 5], ['e_mage', 11, 13, 4, { ai: 'hold' }], ['e_sword', 12, 8, 4, { ai: 'hold' }], ['e_sword', 12, 11, 4, { ai: 'hold' }], ['e_golem', 11, 5, 8], ['e_golem', 12, 15, 10], ['e_priest', 11, 9, 2, { ai: 'heal' }], ['e_knight', 12, 7, 1, { ai: 'hold' }],
      ['e_mage', 15, 9, 1, { ai: 'guard', boss: 1, name: '악몽 장군 깃털', drop: 'foxfire', gold: 1000 }]],
    reinf: [{ turn: 4, units: [['e_cav', 11, 19, 4], ['e_cav', 11, 19, 9]] }, { turn: 6, units: [['e_bat', 12, 19, 0], ['e_bat', 12, 0, 0]] }],
    chests: {}, villages: { '2,3': { item: 'windlance', say: 'v_c10a' }, '17,9': { item: 'seal', say: 'v_c10b' } } },

  { id: 'c11', n: '달 없는 밤', region: 'night', deploy: 8, goal: { type: 'survive', turns: 8 }, reward: 2000, fog: 3, gift: ['seal'],
    map: W(`
      TTTT...TT.....TT...TTTT
      TT.....T..,,..T......TT
      T..TT....,,,,.....TT..T
      ..TTT...,,ttt,,...TTT..
      ...T...,,tFFFt,,...T...
      ......,,tF...Ft,,......
      .TT..,,,tF...Ft,,,..TT.
      .TT...,,tFFFFFt,,...TT.
      ......,,,ttttt,,,......
      ..T.....,,,,,,,.....T..
      .TTT..T...,,,...T..TTT.
      TTTTT.TT.......TT.TTTTT`),
    start: [[10, 5], [11, 5], [12, 5], [10, 6], [11, 6], [12, 6], [11, 4], [11, 7], [12, 4]],
    enemies: [['e_wolf', 12, 2, 1], ['e_wolf', 12, 20, 1], ['e_sword', 12, 4, 6], ['e_sword', 12, 18, 6], ['e_ghost', 12, 11, 0], ['e_bow', 12, 3, 9, { ai: 'hold', wake: 2 }], ['e_bow', 12, 19, 9, { ai: 'hold', wake: 2 }], ['e_axe', 12, 11, 11]],
    reinf: [{ turn: 2, units: [['e_wolf', 13, 0, 5], ['e_wolf', 13, 22, 5], ['e_bat', 12, 11, 0]] }, { turn: 3, units: [['e_sword', 13, 0, 3], ['e_axe', 13, 22, 8], ['e_ghost', 13, 5, 11]] }, { turn: 4, units: [['e_cav', 13, 0, 8], ['e_cav', 13, 22, 3], ['e_mage', 13, 11, 11]] }, { turn: 5, units: [['e_wolf', 14, 0, 6], ['e_wolf', 14, 22, 6], ['e_ghost', 13, 17, 0]] }, { turn: 6, units: [['e_knight', 14, 5, 0], ['e_knight', 14, 17, 11], ['e_bow', 14, 0, 9]] }, { turn: 7, units: [['e_wolf', 15, 0, 4], ['e_wolf', 15, 22, 4], ['e_cav', 14, 11, 11]] }],
    villages: {} },

  { id: 'c12', n: '여우 구슬의 기억', region: 'shrine', deploy: 8, goal: { type: 'boss' }, reward: 2400,
    map: W(`
      TT..RR....####....RR..TT
      T.......#ffffff#.......T
      ..bb....#fPGGPf#....bb..
      .bb.....#ffffff#.....bb.
      ........###ff###........
      ..,,,,,,,,,,,,,,,,,,,,..
      ..,..T.....,,.....T..,..
      .H,.TT..R..,,..R..TT.,H.
      ..,..T.....,,.....T..,..
      ..,,,,,,,,,,,,,,,,,,,,..
      ......F....,,....F......
      TT.........,,.........TT`),
    talks: [{ a: 'koko', b: 'ari', recruit: 1, lines: 't_c12' }, { a: 'miyu', b: 'ari', recruit: 1, lines: 't_c12m' }],
    start: [[10, 10], [11, 10], [12, 10], [13, 10], [11, 11], [12, 11], [10, 11], [13, 11], [11, 9]],
    enemies: [['e_ari', 14, 11, 5, { ai: 'hold', wake: 4, id: 'ari', name: '아리', items: ['foxfire'], st: { spd: -5 } }], ['e_cav', 14, 3, 5], ['e_cav', 14, 20, 5], ['e_ghost', 14, 6, 2], ['e_ghost', 14, 17, 2], ['e_mage', 14, 9, 3, { ai: 'hold' }], ['e_mage', 14, 14, 3, { ai: 'hold' }], ['e_knight', 15, 11, 4, { ai: 'hold' }], ['e_knight', 15, 12, 4, { ai: 'hold' }], ['e_bow', 14, 4, 8], ['e_bow', 14, 19, 8], ['e_priest', 14, 10, 1, { ai: 'heal' }], ['e_wolf', 14, 1, 2], ['e_wolf', 14, 22, 2],
      ['e_cav', 18, 12, 2, { ai: 'guard', boss: 1, name: '악몽 장군 비늘', drop: 'aglance', gold: 1200 }]],
    reinf: [{ turn: 4, units: [['e_cav', 15, 0, 9], ['e_cav', 15, 23, 9]] }],
    villages: { '1,7': { item: 'seal', say: 'v_c12a' }, '22,7': { item: 'b_spd', say: 'v_c12b' } } },

  { id: 'c13', n: '불꽃 회랑', region: 'volcano', deploy: 8, goal: { type: 'boss' }, reward: 2600, gift: ['ninetail'],
    map: W(`
      MMMMLLLLMMMMMMLLLLMMMM
      MM..LLLL..rrr..LL..FMM
      M..rr.LL.rrrrr..L.rrrM
      M.rr...LLL.rrrLL.rr..M
      ..r..rr..LLLLL..rr..LM
      ..r.rrrr...LL..rr...LL
      .rr.r..rr..==..r..rr.L
      .r..r...rrrLLrrr..r..L
      .rrrr.MM...LL...MMr..M
      ..r...MM..LLL...MM.r.M
      ..r......LLLL.....rrC.
      MMMM..MMLLLLLLMM..MMMM`),
    start: [[1, 6], [1, 7], [2, 8], [1, 8], [2, 9], [2, 10], [0, 6], [0, 7], [3, 8]],
    enemies: [['e_golem', 16, 5, 5], ['e_golem', 16, 13, 5], ['e_dragon', 16, 9, 1], ['e_dragon', 16, 16, 3, { ai: 'hold', wake: 3 }], ['e_mage', 16, 11, 2, { ai: 'hold' }], ['e_axe', 16, 8, 7], ['e_lance', 16, 15, 6], ['e_bow', 16, 17, 2, { ai: 'hold' }], ['e_sword', 16, 19, 5, { ai: 'hold' }], ['e_knight', 17, 18, 1, { ai: 'hold' }], ['e_bat', 16, 12, 9], ['e_priest', 16, 20, 2, { ai: 'heal' }],
      ['e_dragon', 20, 19, 1, { ai: 'guard', boss: 1, name: '불꽃 비룡 이그니', drop: 'blaze', gold: 1400 }]],
    reinf: [{ turn: 3, units: [['e_bat', 16, 0, 4], ['e_bat', 16, 0, 5]] }, { turn: 5, units: [['e_golem', 17, 5, 11], ['e_golem', 17, 16, 11]] }],
    chests: { '20,10': { item: 'moonstaff' } } },

  { id: 'c14', n: '구름 위의 다리', region: 'sky', deploy: 8, goal: { type: 'rout' }, reward: 2800,
    map: W(`
      __cccc____cccc____cccc__
      _cccccc__cccccc__cccccc_
      _ccFccc==cccccc==cccFcc_
      _cccccc__cc_ccc__cccccc_
      __cccc____c_cc____cccc__
      ___cc_____c__c_____cc___
      ___cc____cccccc____cc___
      __cccc==cccccccc==cccc__
      _cccccc_cccccccc_cccccc_
      _cccccc__cccccc__cccccc_
      __cccc____cccc____cccc__
      ___cc______cc______cc___`),
    start: [[10, 10], [11, 10], [12, 10], [13, 10], [11, 11], [12, 11], [10, 9], [13, 9], [11, 9]],
    enemies: [['e_dragon', 19, 3, 2], ['e_dragon', 19, 20, 2], ['e_bat', 18, 6, 5], ['e_bat', 18, 17, 5], ['e_bat', 18, 11, 0], ['e_bow', 18, 2, 8, { ai: 'hold' }], ['e_bow', 18, 21, 8, { ai: 'hold' }], ['e_mage', 18, 4, 1, { ai: 'hold' }], ['e_mage', 18, 19, 1, { ai: 'hold' }], ['e_ghost', 18, 12, 3], ['e_knight', 19, 11, 6, { ai: 'hold' }], ['e_lance', 18, 4, 9], ['e_sword', 18, 19, 9], ['e_priest', 18, 12, 1, { ai: 'heal' }],
      ['e_dragon', 21, 12, 7, { ai: 'hold', boss: 1, name: '폭풍 비룡 템페', drop: 'b_mov', gold: 1500 }]],
    reinf: [{ turn: 3, units: [['e_bat', 19, 0, 1], ['e_bat', 19, 23, 1]] }, { turn: 5, units: [['e_dragon', 20, 0, 8], ['e_dragon', 20, 23, 8]] }] },

  { id: 'c15', n: '검은 달의 성문', region: 'castle2', deploy: 8, goal: { type: 'seize' }, reward: 3000,
    map: W(`
      #######################
      #ffffff#fffGfff#ffffff#
      #fPffPf#fPffPff#fPffPf#
      #ffffffDfffffffDffffff#
      #ffCfff#fPffPff#fffCff#
      ####D####ffDff####D####
      ..T.....#fffff#.....T..
      .TT..,,,#fPfPf#,,,..TT.
      ....,,..##fff##..,,....
      ..,,,....rrrrr....,,,..
      .H,....F..rrr..F....,H.
      ..,......rrrrr......,..`),
    start: [[10, 11], [11, 11], [12, 11], [13, 11], [10, 10], [13, 10], [11, 10], [12, 10], [12, 9]],
    enemies: [['e_knight', 21, 9, 7, { ai: 'hold' }], ['e_knight', 21, 13, 7, { ai: 'hold' }], ['e_cav', 20, 3, 9], ['e_cav', 20, 20, 9], ['e_bow', 20, 4, 6, { ai: 'hold' }], ['e_bow', 20, 19, 6, { ai: 'hold' }], ['e_mage', 20, 11, 6, { ai: 'hold' }], ['e_thief', 20, 1, 1, { ai: 'thief' }], ['e_thief', 20, 21, 1, { ai: 'thief' }], ['e_sword', 21, 4, 3, { ai: 'hold' }], ['e_lance', 21, 19, 3, { ai: 'hold' }], ['e_mage', 21, 9, 2, { ai: 'hold' }], ['e_priest', 21, 13, 2, { ai: 'heal' }], ['e_golem', 21, 11, 4, { ai: 'hold' }], ['e_dragon', 20, 2, 7],
      ['e_sword', 24, 11, 1, { ai: 'guard', boss: 1, name: '악몽 기사 가시', drop: 'agsword', gold: 2000 }]],
    reinf: [{ turn: 4, units: [['e_cav', 21, 0, 11], ['e_cav', 21, 22, 11]] }, { turn: 7, units: [['e_wolf', 22, 0, 6], ['e_wolf', 22, 22, 6]] }],
    chests: { '3,4': { item: 'elixir' }, '19,4': { item: 'b_str' } },
    villages: { '1,10': { item: 'starsword', say: 'v_c15a' }, '21,10': { item: 'elixir', say: 'v_c15b' } } },

  { id: 'c16', n: '꿈먹는 왕', region: 'dream', deploy: 9, goal: { type: 'boss' }, reward: 5000,
    map: W(`
      #########################
      #___ccccc###G###ccccc___#
      #__ccPcccc#fff#ccccPcc__#
      #_cccccccc#fff#cccccccc_#
      #cccc...ccDfffDcc...cccc#
      #ccc.....cc...cc.....ccc#
      #cc..P..........P.....cc#
      #c...........,.........c#
      #cc.....P....,....P...cc#
      #ccc.........,.........c#
      #_ccc.......,,,......cc_#
      #__ccc.....,,,,,....ccc_#
      #########################`),
    start: [[11, 11], [12, 11], [13, 11], [14, 11], [11, 10], [14, 10], [12, 10], [13, 10], [12, 9], [13, 9]],
    enemies: [['e_baku', 20, 12, 1, { ai: 'guard', boss: 1, name: '꿈먹는 왕 바쿠', skills: ['regen'] }], ['e_knight', 23, 12, 3, { ai: 'hold' }], ['e_knight', 23, 13, 2, { ai: 'hold' }], ['e_dragon', 23, 4, 2], ['e_dragon', 23, 21, 2], ['e_mage', 23, 6, 5, { ai: 'hold' }], ['e_mage', 23, 19, 5, { ai: 'hold' }], ['e_ghost', 23, 3, 8], ['e_ghost', 23, 22, 8], ['e_sword', 23, 8, 6], ['e_lance', 23, 17, 6], ['e_priest', 23, 11, 2, { ai: 'heal' }], ['e_bow', 23, 9, 4, { ai: 'hold' }], ['e_bow', 23, 16, 4, { ai: 'hold' }], ['e_golem', 23, 12, 5, { ai: 'hold' }]],
    reinf: [{ turn: 3, units: [['e_ghost', 23, 1, 4], ['e_ghost', 23, 23, 4]], say: 'r_dream' }, { turn: 5, units: [['e_dragon', 24, 1, 7], ['e_dragon', 24, 23, 7]] }, { turn: 7, units: [['e_knight', 24, 3, 5], ['e_knight', 24, 22, 5]] }] }
];

// 외전 (after: 이 장을 깨면 열림)
export const SIDES = [
  { id: 'x1', n: '보리의 꿀벌 숲', region: 'forest', after: 'c6', deploy: 6, goal: { type: 'rout' }, reward: 800, need: 'bori',
    map: W(`
      TTTTTTTTTTTTTTTT
      TT..TT....TT..CT
      T....T.TT...T..T
      T..TT....TT....T
      ...T...bb...TT.T
      ......bbbb.....T
      .,,....bb...T..T
      .,..TT.....TT..T
      .,....T........T
      ..,,,,,......TTT
      TTT....TTTTTTTTT`),
    start: [[1, 6], [1, 7], [1, 8], [0, 5], [0, 4], [2, 9], [0, 6]],
    enemies: [['e_bat', 7, 5, 2], ['e_bat', 7, 9, 2], ['e_bat', 7, 12, 4], ['e_slime', 8, 7, 5], ['e_slime', 8, 8, 4], ['e_wolf', 7, 11, 7], ['e_wolf', 7, 13, 8], ['e_bat', 8, 13, 1, { ai: 'hold' }], ['e_slime', 10, 13, 2, { ai: 'guard', name: '꿀단지 슬라임', drop: 'b_hp' }]],
    chests: { '14,1': { item: 'bearaxe' } } },
  { id: 'x2', n: '루의 달빛 결투장', region: 'castle', after: 'c9', deploy: 6, goal: { type: 'boss' }, reward: 1200, need: 'ru',
    map: W(`
      ################
      #ffffffPPffffff#
      #fPffffffffffPf#
      #ffff,,,,,,ffff#
      #fff,,,,,,,,fff#
      #fff,,,G,,,,fff#
      #fff,,,,,,,,fff#
      #ffff,,,,,,ffff#
      #fPffffffffffPf#
      #ffffffffffffff#
      ######ffff######`),
    start: [[6, 9], [7, 9], [8, 9], [9, 9], [7, 8], [8, 8]],
    enemies: [['e_rival', 12, 7, 5, { ai: 'hold', wake: 2, boss: 1, name: '은빛 기사 실버', drop: 'moonlance', gold: 800, items: ['slance', 'ssword'] }], ['e_cav', 11, 3, 3], ['e_cav', 11, 12, 3], ['e_sword', 11, 4, 6], ['e_lance', 11, 11, 6], ['e_bow', 11, 2, 2, { ai: 'hold' }], ['e_bow', 11, 13, 2, { ai: 'hold' }]] },
  { id: 'x3', n: '콩이의 별똥별 언덕', region: 'meadow', after: 'c11', deploy: 7, goal: { type: 'survive', turns: 6 }, reward: 1400, need: 'kongi',
    map: W(`
      ..TT.....MM.....TT..
      .TT....MMMMM.....T..
      .....MMM...MMM......
      ...MMM..,,,..MMM....
      ..MM...,,H,,...MM...
      ..M...,,,F,,,...M...
      ..MM...,,,,,...MM...
      ...MMM.......MMM....
      .....MMM...MMM......
      .TT....MM.MM.....TT.
      ..TT.............T..`),
    start: [[9, 5], [8, 5], [10, 5], [9, 6], [8, 4], [10, 4], [9, 3]],
    enemies: [['e_wolf', 13, 1, 9], ['e_wolf', 13, 18, 9], ['e_bat', 13, 3, 0], ['e_bat', 13, 16, 0], ['e_sword', 13, 0, 4], ['e_axe', 13, 19, 4]],
    reinf: [{ turn: 2, units: [['e_bat', 13, 0, 0], ['e_bat', 13, 19, 0], ['e_wolf', 13, 9, 10]] }, { turn: 3, units: [['e_bow', 14, 0, 10], ['e_bow', 14, 19, 10], ['e_cav', 14, 0, 2]] }, { turn: 4, units: [['e_dragon', 14, 0, 0], ['e_mage', 14, 19, 2], ['e_wolf', 14, 10, 10]] }, { turn: 5, units: [['e_bat', 15, 0, 6], ['e_bat', 15, 19, 6], ['e_cav', 15, 19, 10]] }],
    villages: { '9,4': { item: 'starbow', say: 'v_x3' } } },
  { id: 'x4', n: '모모의 해바라기 보물섬', region: 'beach', after: 'c13', deploy: 7, goal: { type: 'rout' }, reward: 2000, need: 'momo',
    map: W(`
      ~~~~~~~~~~~~~~~~~~~~
      ~~~ss.TT...ss~~~~C~~
      ~~sss..T..sss~~~sss~
      ~sCs....bb..ss==sss~
      ~ss..TT.bb...s~~ss.~
      ~s....T....C.s~~...~
      ~ss.........ss~~.C.~
      ~~ss..TT..sss~~~sss~
      ~~~sss...ss~~~~~~~~~
      ~~~~~ss==ss~~~~~~~~~
      ~~~~~~sCCs~~~~~~~~~~`),
    start: [[6, 9], [7, 9], [8, 9], [6, 8], [7, 8], [8, 8], [5, 8]],
    enemies: [['e_thief', 17, 2, 2, { ai: 'thief' }], ['e_thief', 17, 11, 4, { ai: 'thief' }], ['e_thief', 17, 17, 5, { ai: 'thief' }], ['e_thief', 17, 8, 10, { ai: 'thief' }], ['e_sword', 17, 5, 3], ['e_axe', 17, 9, 2], ['e_bow', 17, 12, 1, { ai: 'hold' }], ['e_bat', 17, 16, 2], ['e_lance', 17, 17, 3], ['e_mage', 18, 3, 5],
      ['e_thief', 20, 18, 4, { ai: 'guard', boss: 1, name: '해적 도둑 선장', drop: 'agknife', gold: 1500 }]],
    chests: { '17,1': { item: 'sunknife' }, '2,3': { gold: 1500 }, '11,5': { item: 'elixir' }, '17,6': { item: 'b_lck' }, '7,10': { item: 'b_def' }, '8,10': { item: 'b_res' } } }
];

// 연습 전투: 지역마다 지도를 시드로 만들기
const REGION_ROWS = {
  meadow: { base: '.', mix: [['T', 0.16], ['b', 0.05], ['M', 0.05], [',', 0.04]], enemies: ['e_slime', 'e_sword', 'e_axe', 'e_bow', 'e_wolf', 'e_lance'] },
  forest: { base: '.', mix: [['T', 0.32], ['M', 0.04], ['b', 0.04]], enemies: ['e_wolf', 'e_bat', 'e_sword', 'e_bow', 'e_axe'] },
  snow: { base: '*', mix: [['M', 0.12], ['T', 0.08], [',', 0.06]], enemies: ['e_wolf', 'e_axe', 'e_lance', 'e_knight', 'e_mage'] },
  desert: { base: 's', mix: [['R', 0.06], ['M', 0.06], ['.', 0.08]], enemies: ['e_cav', 'e_golem', 'e_mage', 'e_bow', 'e_sword'] },
  volcano: { base: 'r', mix: [['L', 0.1], ['M', 0.1], ['.', 0.12]], enemies: ['e_golem', 'e_dragon', 'e_mage', 'e_axe', 'e_bat'] },
  sky: { base: 'c', mix: [['_', 0.18]], enemies: ['e_dragon', 'e_bat', 'e_ghost', 'e_bow', 'e_mage'] }
};
export const SKIRMISH_REGIONS = Object.keys(REGION_ROWS);
export function skirmish(seed, region, lv, n) {
  let s = seed | 0;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const R = REGION_ROWS[region] || REGION_ROWS.meadow;
  const w = 16, h = 11;
  const rows = [];
  for (let y = 0; y < h; y++) {
    let r = '';
    for (let x = 0; x < w; x++) {
      let c = R.base, v = rnd(), acc = 0;
      for (const [t, p] of R.mix) { acc += p; if (v < acc) { c = t; break; } }
      if (x < 3 && y > h - 5) c = R.base; // 출발 자리
      r += c;
    }
    rows.push(r);
  }
  // 떼 지은 지형 (숲·산이 이어지게 한 번 부드럽게)
  const start = [[0, h - 1], [1, h - 1], [0, h - 2], [1, h - 2], [2, h - 1], [2, h - 2], [0, h - 3], [1, h - 3], [2, h - 3]];
  const enemies = [];
  const used = new Set(start.map(([x, y]) => x + ',' + y));
  let tries = 0;
  while (enemies.length < n && tries++ < 400) {
    const x = 6 + Math.floor(rnd() * (w - 6)), y = Math.floor(rnd() * h);
    const c = rows[y][x];
    if (c === '_' || c === 'M' || c === 'L' || used.has(x + ',' + y)) continue;
    used.add(x + ',' + y);
    const k = R.enemies[Math.floor(rnd() * R.enemies.length)];
    enemies.push([k, Math.max(1, lv + Math.floor(rnd() * 3) - 1), x, y, { ai: rnd() < 0.4 ? 'hold' : 'charge', gold: rnd() < 0.3 ? 100 + Math.floor(rnd() * 3) * 50 : 0 }]);
  }
  return { id: 'sk', n: '연습 전투', region, deploy: 8, goal: { type: 'rout' }, reward: 200 + lv * 30, map: rows, start, enemies, skirmish: 1 };
}

export const ALL = Object.fromEntries([...CHAPTERS, ...SIDES].map((c) => [c.id, c]));
