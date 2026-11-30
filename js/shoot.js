// 🎯 射氣球（願望「希望新增槍械道具」→ 老師決定改成射氣球）：
// 服務台島上的攤子（攤子的模型在 ferris.js），點了打開小遊戲：30 秒內用水槍射飛上來的氣球。
// 一般氣球 1 分、金色氣球 3 分（飛比較快）、炸彈氣球扣 2 分。最高分記在這台裝置。免費，不發鯉魚幣。
const BEST = 'liyu115.shoot.best';
const SECS = 30;
const COLS = ['#ff4d6d', '#ff8a3d', '#ffd23a', '#5ed37a', '#3fa7ff', '#7a6cff', '#ff6fd0'];

export function createShoot({ toast } = {}) {
  let el = null, cv = null, ctx = null, raf = 0, game = null;
  const best = () => { try { return +localStorage.getItem(BEST) || 0; } catch (e) { return 0; } };
  const setBest = (v) => { try { localStorage.setItem(BEST, String(v)); } catch (e) { /* 無痕模式：只是不記住 */ } };

  function build() {
    el = document.createElement('div'); el.className = 'shoot'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '射氣球小遊戲');
    el.innerHTML = `<div class="shoot-bar"><b>🎯 射氣球</b><span class="shoot-score" aria-live="polite"></span><span class="shoot-time"></span><button type="button" class="btn ghost" data-sh="x" aria-label="關閉">✕</button></div>
      <canvas class="shoot-cv"></canvas>
      <div class="shoot-msg"><h2>🎯 射氣球</h2><p>30 秒內點氣球，用水槍把它射破！</p><p>🎈 一般氣球 1 分・🌟 金色氣球 3 分・💣 炸彈氣球扣 2 分</p><p class="shoot-best"></p><button type="button" class="btn" data-sh="go">▶ 開始</button></div>`;
    document.body.append(el);
    cv = el.querySelector('canvas'); ctx = cv.getContext('2d');
    el.querySelector('[data-sh="x"]').onclick = close;
    el.querySelector('[data-sh="go"]').onclick = start;
    cv.addEventListener('pointerdown', shoot);
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    addEventListener('resize', fit);
  }
  function fit() { if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
  const W = () => cv.width / Math.min(2, devicePixelRatio || 1), H = () => cv.height / Math.min(2, devicePixelRatio || 1);

  function open() {
    if (!el) build();
    el.hidden = false; fit(); game = null; showMsg();
    el.querySelector('[data-sh="go"]').focus({ preventScroll: true });
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { if (!el) return; el.hidden = true; game = null; cancelAnimationFrame(raf); }
  function showMsg(result) {
    const m = el.querySelector('.shoot-msg'); m.hidden = false;
    const b = best();
    m.querySelector('.shoot-best').textContent = result != null ? `這次 ${result} 分${result >= b && result > 0 ? '，🏆 新紀錄！' : ''}（最高 ${Math.max(b, result)} 分）` : b ? `🏆 最高紀錄：${b} 分` : '';
    m.querySelector('[data-sh="go"]').textContent = result != null ? '🔁 再玩一次' : '▶ 開始';
    el.querySelector('.shoot-score').textContent = ''; el.querySelector('.shoot-time').textContent = '';
  }
  function start() {
    el.querySelector('.shoot-msg').hidden = true;
    game = { t0: performance.now(), last: performance.now(), score: 0, hits: 0, shots: 0, balls: [], fx: [], next: 0 };
  }
  function spawn(g, now) {
    const w = W(), h = H(), r = Math.max(22, Math.min(38, w / 18)), k = Math.random();
    const kind = k < .1 ? 'gold' : k < .22 ? 'bomb' : 'n';
    const sp = (kind === 'gold' ? 1.7 : 1) * (55 + Math.random() * 45 + (now - g.t0) / 1000 * 2.2);
    g.balls.push({ x: r + Math.random() * (w - 2 * r), y: h + r + 10, r, kind, sp, ph: Math.random() * 6, col: COLS[(Math.random() * COLS.length) | 0] });
  }
  function shoot(e) {
    const g = game; if (!g) return;
    const rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    g.shots++; g.fx.push({ x, y, t: 0, kind: 'splash' });
    for (let i = g.balls.length - 1; i >= 0; i--) {
      const b = g.balls[i];
      if (Math.hypot(x - b.x, y - (b.y - b.r * .1)) < b.r * 1.15) {
        const pts = b.kind === 'gold' ? 3 : b.kind === 'bomb' ? -2 : 1;
        g.score = Math.max(0, g.score + pts); g.hits++;
        g.fx.push({ x: b.x, y: b.y, t: 0, kind: 'pop', col: b.kind === 'bomb' ? '#444' : b.kind === 'gold' ? '#ffd23a' : b.col, txt: pts > 0 ? `+${pts}` : `${pts}` });
        g.balls.splice(i, 1); break;
      }
    }
  }
  function end(g) {
    const s = g.score, b = best(); if (s > b) setBest(s);
    game = null; showMsg(s);
    if (toast) toast(`🎯 射氣球結束：${s} 分（射中 ${g.hits} 顆）`);
  }
  function drawBalloon(b, t) {
    const x = b.x + Math.sin(t * 2 + b.ph) * 4, y = b.y;
    ctx.strokeStyle = 'rgba(80,80,80,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + b.r); ctx.quadraticCurveTo(x + 6, y + b.r * 1.6, x - 2, y + b.r * 2.2); ctx.stroke();
    ctx.fillStyle = b.kind === 'gold' ? '#ffd23a' : b.kind === 'bomb' ? '#3b3b44' : b.col;
    ctx.beginPath(); ctx.ellipse(x, y, b.r * .85, b.r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 5, y + b.r + 5); ctx.lineTo(x + 5, y + b.r + 5); ctx.lineTo(x, y + b.r - 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - b.r * .3, y - b.r * .35, b.r * .16, b.r * .26, -.5, 0, Math.PI * 2); ctx.fill();
    if (b.kind !== 'n') { ctx.font = `${b.r * .8}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.kind === 'gold' ? '🌟' : '💣', x, y); }
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!el || el.hidden) return;
    const w = W(), h = H(), t = now / 1000;
    // 背景：天空＋遠方的海
    const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(.75, '#d9f2ff'); gr.addColorStop(.76, '#4fb3e0'); gr.addColorStop(1, '#2d8fc4');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const g = game;
    if (!g) return;
    const dt = Math.min(.05, (now - g.last) / 1000); g.last = now;
    const left = SECS - (now - g.t0) / 1000;
    if (now > g.next) { spawn(g, now); g.next = now + Math.max(260, 650 - (now - g.t0) / 60); }
    for (const b of g.balls) b.y -= b.sp * dt;
    g.balls = g.balls.filter((b) => b.y > -b.r * 3);
    for (const b of g.balls) drawBalloon(b, t);
    for (const f of g.fx) {
      f.t += dt;
      if (f.kind === 'splash') { ctx.strokeStyle = `rgba(40,150,255,${1 - f.t * 3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 6 + f.t * 60, 0, Math.PI * 2); ctx.stroke(); }
      else {
        ctx.fillStyle = f.col; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = 10 + f.t * 120; ctx.fillRect(f.x + Math.cos(a) * d - 3, f.y + Math.sin(a) * d - 3, 6, 6); }
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center'; ctx.strokeText(f.txt, f.x, f.y - f.t * 50); ctx.fillText(f.txt, f.x, f.y - f.t * 50);
      }
    }
    g.fx = g.fx.filter((f) => f.t < .4);
    el.querySelector('.shoot-score').textContent = `⭐ ${g.score} 分`;
    el.querySelector('.shoot-time').textContent = `⏱️ ${Math.max(0, Math.ceil(left))} 秒`;
    if (left <= 0) end(g);
  }
  return { open, close, get on() { return !!(el && !el.hidden); }, get game() { return game; } };
}
