// 계산을 화면과 따로 돌림 (무거운 규칙도 화면이 멈추지 않게)
import { exact, worstCase } from './gacha.js';
self.onmessage = (e) => {
  const { id, rule, opts } = e.data;
  try {
    const t0 = Date.now();
    const res = exact(rule, opts);
    const worst = worstCase(rule, opts);
    self.postMessage({ id, res, worst, ms: Date.now() - t0 }, res.arrive.map((a) => a.buffer));
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};
