/*
 * 샤시데브 목록. 새 게임이나 도구를 만들면 여기에 한 줄 추가하면 된다.
 *  - group: 'games' 또는 'tools'
 *  - cat: 아래 groups의 cats 중 하나의 id (새 분류가 필요하면 cats에 추가)
 *  - color: base.css의 아이콘 그라디언트 (g-yellow, g-pink, g-violet, g-mint, g-blue, g-orange, g-green, g-sky, g-rose)
 *  - keywords: 검색용 추가 단어 (영어, 다른 이름 등)
 *  - best / fmt: 게임 최고 기록 localStorage 키와 표시 형식 (ms, moves, sec, level)
 */
window.CATALOG = {
  groups: [
    {
      id: 'games', name: '게임', emoji: '🎮',
      cats: [
        { id: 'speed', name: '순발력', emoji: '⚡' },
        { id: 'brain', name: '두뇌', emoji: '🧠' }
      ]
    },
    {
      id: 'tools', name: '도구', emoji: '🧰',
      cats: [
        { id: 'random', name: '랜덤', emoji: '🎲' },
        { id: 'calc', name: '계산기', emoji: '🧮' },
        { id: 'convert', name: '변환', emoji: '🔁' }
      ]
    }
  ],

  items: [
    // 게임
    { href: 'games/reaction.html', name: '반응속도 테스트', desc: '초록색으로 바뀌는 순간 누르기', emoji: '⚡', color: 'g-yellow',
      group: 'games', cat: 'speed', keywords: '반사신경 클릭 속도 reaction', best: 'reaction-best', fmt: 'ms' },
    { href: 'games/number-touch.html', name: '숫자 순서 터치', desc: '1부터 25까지 순서대로 빠르게', emoji: '🔢', color: 'g-blue',
      group: 'games', cat: 'speed', keywords: '숫자 1to25 터치 집중력 number', best: 'touch-best', fmt: 'sec' },
    { href: 'games/memory.html', name: '카드 짝 맞추기', desc: '과일 카드 8쌍을 적게 뒤집어 맞히기', emoji: '🃏', color: 'g-pink',
      group: 'games', cat: 'brain', keywords: '메모리 기억력 카드 뒤집기 memory', best: 'memory-best', fmt: 'moves' },
    { href: 'games/color-eye.html', name: '다른 색 찾기', desc: '30초 동안 미묘하게 다른 칸 찾기', emoji: '🎨', color: 'g-rose',
      group: 'games', cat: 'brain', keywords: '색깔 색상 눈썰미 color', best: 'eye-best', fmt: 'level' },

    // 도구
    { href: 'tools/picker.html', name: '랜덤 뽑기', desc: '점심 메뉴, 당번, 순서 정하기', emoji: '🎲', color: 'g-orange',
      group: 'tools', cat: 'random', keywords: '랜덤 추첨 제비뽑기 룰렛 메뉴 random' },
    { href: 'tools/lotto.html', name: '로또 번호 생성기', desc: '1~45 중 겹치지 않는 번호 6개', emoji: '🍀', color: 'g-green',
      group: 'tools', cat: 'random', keywords: '로또 복권 행운 lotto' },
    { href: 'tools/pickup.html', name: '뽑기 확률 계산기', desc: 'n번 뽑으면 나올 확률과 필요한 횟수', emoji: '🎯', color: 'g-violet',
      group: 'tools', cat: 'calc', keywords: '가챠 픽업 확률 gacha' },
    { href: 'tools/qrcode.html', name: 'QR코드 생성기', desc: '링크나 글자를 QR코드 이미지로', emoji: '🔳', color: 'g-sky',
      group: 'tools', cat: 'convert', keywords: 'qr 큐알 qrcode' },
    { href: 'tools/encoder.html', name: '인코더 / 디코더', desc: 'URL 인코딩과 Base64 변환', emoji: '🔐', color: 'g-mint',
      group: 'tools', cat: 'convert', keywords: 'url uri base64 인코딩 디코딩 encode decode' }
  ]
};
