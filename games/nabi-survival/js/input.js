// 키보드, 마우스, 터치 입력
export function createInput(canvas) {
  const I = {
    keys: new Set(),
    pressed: [],
    mouse: { x: 0, y: 0, down: false, seen: false },
    joy: { id: null, ox: 0, oy: 0, x: 0, y: 0 },
    touch: false,
    tAttack: false,
    tRun: false,
    blocked: false // 창이 떠 있으면 게임 입력 무시
  };

  const GAME_KEYS = ['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) I.pressed.push(e.code);
    I.keys.add(e.code);
    setTouch(false);
  });
  addEventListener('keyup', (e) => I.keys.delete(e.code));
  addEventListener('blur', () => { I.keys.clear(); I.mouse.down = false; I.tAttack = false; I.joy.id = null; });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.seen = true; }
    if (e.pointerId === I.joy.id) { I.joy.x = e.clientX; I.joy.y = e.clientY; }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      setTouch(false);
      I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.seen = true;
      if (e.button === 0) I.mouse.down = true;
      return;
    }
    setTouch(true);
    // 화면 왼쪽 절반 아무 데나 누르면 조이스틱
    if (I.joy.id === null && e.clientX < innerWidth * 0.55) {
      I.joy.id = e.pointerId;
      I.joy.ox = I.joy.x = e.clientX;
      I.joy.oy = I.joy.y = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });
  const up = (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) I.mouse.down = false;
    if (e.pointerId === I.joy.id) I.joy.id = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  addEventListener('mouseup', (e) => { if (e.button === 0) I.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function setTouch(on) {
    if (I.touch === on) return;
    I.touch = on;
    document.body.classList.toggle('touch', on);
  }
  I.setTouch = setTouch;
  if (matchMedia('(pointer: coarse)').matches) setTouch(true);

  // 이동 벡터
  I.move = () => {
    let x = 0, y = 0;
    const k = I.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
    if (I.joy.id !== null) {
      const dx = I.joy.x - I.joy.ox, dy = I.joy.y - I.joy.oy;
      const d = Math.hypot(dx, dy), max = 46;
      if (d > 6) { const k2 = Math.min(1, d / max); x += dx / d * k2; y += dy / d * k2; }
    }
    return [x, y];
  };
  I.take = () => { const p = I.pressed; I.pressed = []; return p; };
  return I;
}
