// 🚣 槳動日月潭・雙人划船賽（輕量版）：只用 2D 向量圖，學校 Chromebook、平板也跑得動
// 3D 寫實版在 https://lester47.github.io/smartpaddle-play/ ，市集裡可以選要玩哪一版。
// 畫面：左右兩條水道，各自跟著自己的船往上捲動；下方是每位玩家的左槳、右槳按鈕（可以多指同時按）。
import { LIYU } from '../_kit/kit.js?v=20261201b';
const { ctx, W, H, cv } = LIYU;

// ===== ① 設定 =====
const CONFIG = {
  no: 'paddle',
  tag: '🚣 線上小遊戲・輕量版',
  title: '槳動日月潭・雙人划船賽',
  how: [
    '先選「1 人對電腦」或「2 人對戰」，倒數 3、2、1 後開划，先划完 200 公尺的人贏。',
    'P1：A 左槳、D 右槳；P2：J 左槳、L 右槳。平板、手機直接按畫面下方的大按鈕（兩個人可以同時按）。',
    '左右輪流划，船才會直直往前；一直划同一邊，船會轉彎、撞到浮球繩會變慢。',
    '划太快沒有用，抓到「一下、一下」的節奏最快！',
  ],
  credit: '輕量版：市集網站自製｜3D 寫實版：SmartPaddle',
  resultTitle: (win) => (win ? '🏁 抵達終點！' : '🏁 比賽結束'),
};
const RACE = 200;                // 比賽距離（公尺）
const HALF = 3;                  // 水道半寬（公尺）
const PX = 200 / (HALF * 2);     // 1 公尺幾個像素（一條水道寬 200 像素）
const VIEW_H = 488;              // 水道畫面高度，下面是按鈕區
const BOAT_Y = 380;              // 船畫在水道的哪個高度
const BEST_RHYTHM = .34;         // 最有效率的划槳間隔（秒）
const COLORS = [{ hull: '#e8762b', dk: '#9c3f0c', name: 'P1' }, { hull: '#2a7fb8', dk: '#14466b', name: 'P2' }];

// ===== ② 遊戲狀態 =====
let phase = 'menu';              // menu → count → race → done
let mode = LIYU.store.get('liyu-paddle-mode', 2);
let boats = [], clock = 0, count = 0, endWait = 0;
const ripples = [];

function newBoat(i, ai) {
  return { i, ai, dist: 0, x: 0, h: 0, v: 0, last: null, lastT: -9, oar: { L: 0, R: 0 }, bumpT: 0, done: null, aiNext: .6 + Math.random() * .2, aiSide: 'L' };
}
function start() { phase = 'menu'; boats = []; ripples.length = 0; }
function go(m) {
  mode = m; LIYU.store.set('liyu-paddle-mode', m);
  boats = [newBoat(0, false), newBoat(1, m === 1)];
  ripples.length = 0; clock = 0; count = 3.2; endWait = 0; phase = 'count';
  LIYU.sfx('tap');
}

// ===== ③ 划槳 =====
function stroke(b, side) {
  if (phase !== 'race' || b.done != null) return;
  const gap = clock - b.lastT;
  if (gap < .08) return;                                                       // 連點太快不算
  const eff = Math.min(1, gap / BEST_RHYTHM);                                  // 太快划效率變差
  const alt = b.last == null || b.last !== side;
  const pow = (alt ? 1 : .55) * eff;
  b.v += .95 * pow;
  b.h += (side === 'L' ? 1 : -1) * (alt ? .05 : .085) * Math.max(.4, eff);    // 左槳讓船往右轉、右槳往左轉
  b.last = side; b.lastT = clock; b.oar[side] = 1;
  ripples.push({ i: b.i, d: b.dist - .4, x: b.x + (side === 'L' ? -.9 : .9), r: 0 });
  if (ripples.length > 40) ripples.shift();
  if (!b.ai) LIYU.sfx('tap');
}
const human = (i) => boats[i] && !boats[i].ai ? boats[i] : null;

// 鍵盤：P1 A/D（1 人模式也可以用 ← →），P2 J/L
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (phase === 'menu' && LIYU.running) { if (k === '1') go(1); else if (k === '2') go(2); return; }
  const map = { a: [0, 'L'], d: [0, 'R'], j: [1, 'L'], l: [1, 'R'] };
  if (mode === 1) Object.assign(map, { arrowleft: [0, 'L'], arrowright: [0, 'R'], j: [0, 'L'], l: [0, 'R'] });
  const m = map[k]; if (!m) return;
  const b = human(m[0]); if (b) { stroke(b, m[1]); press(m[0], m[1]); e.preventDefault(); }
});

// 觸控／滑鼠：自己處理多指（共用工具包一次只追一隻手指）
const BTN = [];                                                               // [{lane, side, x, y, w, h}]
for (const lane of [0, 1]) for (const side of ['L', 'R']) BTN.push({ lane, side, x: lane * 200 + (side === 'L' ? 8 : 104), y: VIEW_H + 14, w: 88, h: H - VIEW_H - 24 });
const lit = {};
function press(lane, side) { lit[lane + side] = .18; }
const toXY = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
const MENU = [{ m: 1, x: 40, y: 250, w: 320, h: 90, t: '🤖 1 人對電腦' }, { m: 2, x: 40, y: 360, w: 320, h: 90, t: '👥 2 人對戰' }];
cv.addEventListener('pointerdown', (e) => {
  if (!LIYU.running) return;
  const p = toXY(e);
  if (phase === 'menu') { const b = MENU.find((o) => p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h); if (b) go(b.m); return; }
  const btn = BTN.find((o) => p.x > o.x && p.x < o.x + o.w && p.y > o.y - 10 && p.y < o.y + o.h + 10);
  if (btn) { const b = human(btn.lane); if (b) { stroke(b, btn.side); press(btn.lane, btn.side); } }
});

// ===== ④ 更新 =====
function stepBoat(b, dt) {
  if (b.ai && phase === 'race' && b.done == null) {                            // 電腦：穩定的節奏，偶爾慢半拍，船歪了會修正
    b.aiNext -= dt;
    if (b.aiNext <= 0) {
      let side = b.aiSide === 'L' ? 'R' : 'L';
      if (b.h > .12 || b.x > 1.8) side = 'R'; else if (b.h < -.12 || b.x < -1.8) side = 'L';
      stroke(b, side); b.aiSide = side;
      b.aiNext = .37 + Math.random() * .08 + (Math.random() < .06 ? .3 : 0);
    }
  }
  b.v *= Math.exp(-.5 * dt);                                                   // 水的阻力
  b.h *= Math.exp(-.35 * dt);                                                  // 船頭慢慢自己回正一點（小朋友比較好控制）
  b.h = Math.max(-.9, Math.min(.9, b.h));
  if (b.done == null) { b.dist += b.v * Math.cos(b.h) * dt; b.x += b.v * Math.sin(b.h) * dt; }
  else { b.dist += b.v * dt * .5; }
  if (Math.abs(b.x) > HALF - .55) {                                            // 撞到浮球繩
    b.x = Math.sign(b.x) * (HALF - .55);
    if (b.bumpT <= 0) { b.v *= .55; b.h *= -.4; b.bumpT = .6; if (!b.ai) LIYU.sfx('bump'); }
  }
  b.bumpT -= dt; b.oar.L = Math.max(0, b.oar.L - dt * 3.2); b.oar.R = Math.max(0, b.oar.R - dt * 3.2);
  if (b.done == null && b.dist >= RACE) {
    b.done = clock; b.dist = RACE;
    LIYU.sfx(b.ai ? 'pop' : 'hit');
    LIYU.toast(b.ai ? '🤖 電腦先到終點了！' : `🏁 ${COLORS[b.i].name} 抵達終點！${fmt(clock)}`, 2000);
  }
}
const fmt = (t) => `${t.toFixed(1)} 秒`;

function finishRace() {
  phase = 'done';
  const [a, b] = boats, ta = a.done, tb = b.done;
  const lines = [];
  if (mode === 1) {
    const win = ta != null && (tb == null || ta < tb);
    lines.push(ta != null ? `你划完 200 公尺：${fmt(ta)}` : `你划了 ${Math.floor(a.dist)} 公尺，還沒到終點`);
    lines.push(tb != null ? `🤖 電腦：${fmt(tb)}` : `🤖 電腦划了 ${Math.floor(b.dist)} 公尺`);
    lines.push(win ? '🎉 你贏過電腦了！' : '差一點！抓好左右輪流的節奏再試一次');
    LIYU.finish({ score: ta != null ? +ta.toFixed(1) : null, higher: false, win, lines });
    if (win) LIYU.sfx('win');
    return;
  }
  const order = [a, b].sort((p, q) => (p.done ?? 1e9) - (q.done ?? 1e9) || q.dist - p.dist);
  const w = order[0];
  lines.push(`🥇 ${COLORS[w.i].name} 贏了！`);
  for (const p of [a, b]) lines.push(`${COLORS[p.i].name}：${p.done != null ? fmt(p.done) : `${Math.floor(p.dist)} 公尺（沒划完）`}`);
  const best = Math.min(ta ?? 1e9, tb ?? 1e9);
  LIYU.finish({ score: best < 1e9 ? +best.toFixed(1) : null, higher: false, win: true, lines });
  LIYU.sfx('win');
}

// ===== ⑤ 畫面 =====
function drawLane(b) {
  const ox = b.i * 200, cx = ox + 100;
  ctx.save(); ctx.beginPath(); ctx.rect(ox, 0, 200, VIEW_H); ctx.clip();
  ctx.fillStyle = b.i ? '#62b5d8' : '#5aaed3'; ctx.fillRect(ox, 0, 200, VIEW_H);
  const wy = (d) => BOAT_Y - (d - b.dist) * PX;                                // 世界距離 → 畫面 y
  const d0 = b.dist - (VIEW_H - BOAT_Y) / PX - 1, d1 = b.dist + BOAT_Y / PX + 1;
  // 水紋（固定在水面上，跟著捲動）
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let d = Math.floor(d0 / 1.6) * 1.6; d < d1; d += 1.6) {
    const k = Math.round(d / 1.6), x = ox + 30 + ((k * 53) % 140), y = wy(d);
    ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  // 每 25 公尺一條距離線
  for (let d = Math.ceil(d0 / 25) * 25; d < d1; d += 25) {
    if (d <= 0 || d >= RACE) continue;
    const y = wy(d); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(ox + 14, y - 1, 172, 2);
    LIYU.text(`${d} m`, ox + 100, y - 10, { size: 13, color: '#fff' });
  }
  // 起點、終點
  if (d0 < 0 && d1 > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(ox + 10, wy(0) - 2, 180, 4); }
  if (d1 > RACE) {
    const y = wy(RACE);
    for (let c = 0; c < 18; c++) for (let r = 0; r < 2; r++) { ctx.fillStyle = (c + r) % 2 ? '#fff' : '#222'; ctx.fillRect(ox + 10 + c * 10, y - 10 + r * 10, 10, 10); }
    LIYU.text('終點', ox + 100, y - 24, { size: 16, color: '#fff' });
    ctx.fillStyle = 'rgba(80,140,70,.9)'; ctx.fillRect(ox, 0, 200, Math.max(0, y - 40));        // 終點後面是岸邊
  }
  // 浮球繩
  for (let d = Math.floor(d0 / 1.5) * 1.5; d < d1; d += 1.5) {
    const y = wy(d), red = Math.round(d / 1.5) % 4 === 0;
    for (const x of [ox + 8, ox + 192]) LIYU.circle(x, y, 4.5, red ? '#e23b3b' : '#fff7e0');
  }
  // 水波紋
  for (const r of ripples) if (r.i === b.i) {
    const a = 1 - r.r / 1.6; if (a <= 0) continue;
    ctx.strokeStyle = `rgba(255,255,255,${a * .7})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + r.x * PX, wy(r.d), 4 + r.r * 14, 2 + r.r * 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // 船後面的尾流
  if (b.v > .4) {
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    const sx = cx + b.x * PX, len = Math.min(60, b.v * 12);
    ctx.beginPath(); ctx.moveTo(sx - 8, BOAT_Y + 26); ctx.lineTo(sx - 16 - b.h * 30, BOAT_Y + 26 + len);
    ctx.moveTo(sx + 8, BOAT_Y + 26); ctx.lineTo(sx + 16 - b.h * 30, BOAT_Y + 26 + len); ctx.stroke();
  }
  drawBoat(cx + b.x * PX, BOAT_Y, b);
  ctx.restore();
}
function drawBoat(x, y, b) {
  const C = COLORS[b.i];
  ctx.save(); ctx.translate(x, y); ctx.rotate(b.h);
  // 槳：划的那一下往後擺
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1, k = b.oar[side], ang = s * (.35 - k * 1.1);
    ctx.save(); ctx.translate(s * 10, -2); ctx.rotate(ang);
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 30, 0); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.ellipse(s * 34, 0, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // 船身
  ctx.fillStyle = C.hull; ctx.strokeStyle = C.dk; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(13, -10, 11, 26); ctx.lineTo(-11, 26); ctx.quadraticCurveTo(-13, -10, 0, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(6, -14, 5, -4); ctx.lineTo(-5, -4); ctx.quadraticCurveTo(-6, -14, 0, -28); ctx.fill();
  // 划船的人
  LIYU.circle(0, 6, 9, '#fff3dc', C.dk, 2);
  LIYU.circle(0, 4, 5.5, b.ai ? '#9aa8b5' : '#ffd8a8');
  ctx.restore();
  LIYU.text(b.ai ? '🤖 電腦' : C.name, x, y + 44, { size: 13, color: '#fff' });
}
function drawHud() {
  // 上方：兩艘船的進度條
  LIYU.rrect(8, 8, W - 16, 46, 12, 'rgba(10,30,45,.72)');
  for (const b of boats) {
    const y = 22 + b.i * 18, w = W - 120;
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(56, y - 3, w, 6);
    ctx.fillStyle = COLORS[b.i].hull; ctx.fillRect(56, y - 3, w * Math.min(1, b.dist / RACE), 6);
    LIYU.text(b.ai ? '🤖' : COLORS[b.i].name, 34, y, { size: 12, color: '#fff' });
    LIYU.text(`${Math.floor(b.dist)}m`, W - 36, y, { size: 12, color: '#fff' });
  }
  // 每條水道：速度
  for (const b of boats) {
    const ox = b.i * 200;
    LIYU.rrect(ox + 50, 62, 100, 26, 13, 'rgba(10,30,45,.55)');
    LIYU.text(`${(b.v * 3.6).toFixed(0)} km/h`, ox + 100, 75, { size: 14, color: '#fff' });
    if (b.done != null) LIYU.text(`🏁 ${fmt(b.done)}`, ox + 100, 104, { size: 16, color: '#fff' });
  }
  LIYU.rrect(W / 2 - 34, 92, 68, 24, 12, 'rgba(255,248,236,.92)');
  LIYU.text(`⏱ ${clock.toFixed(1)}`, W / 2, 104, { size: 13 });
  // 中間分隔線
  ctx.fillStyle = '#1f3d4f'; ctx.fillRect(W / 2 - 2, 120, 4, VIEW_H - 120);
  // 下方按鈕
  ctx.fillStyle = '#20343f'; ctx.fillRect(0, VIEW_H, W, H - VIEW_H);
  for (const o of BTN) {
    const b = boats[o.lane];
    if (b.ai) { if (o.side === 'L') LIYU.text('🤖 電腦在划', o.lane * 200 + 100, o.y + o.h / 2, { size: 16, color: '#cfe3ee' }); continue; }
    const on = lit[o.lane + o.side] > 0, C = COLORS[o.lane];
    LIYU.rrect(o.x, o.y + (on ? 3 : 0), o.w, o.h - 3, 16, on ? '#fff' : C.hull, C.dk, 3);
    const key = mode === 1 ? (o.side === 'L' ? 'A ←' : 'D →') : o.lane ? (o.side === 'L' ? 'J' : 'L') : (o.side === 'L' ? 'A' : 'D');
    LIYU.text(o.side === 'L' ? '◀ 左槳' : '右槳 ▶', o.x + o.w / 2, o.y + o.h / 2 - 8, { size: 17, color: on ? C.dk : '#fff' });
    LIYU.text(key, o.x + o.w / 2, o.y + o.h / 2 + 14, { size: 12, color: on ? C.dk : 'rgba(255,255,255,.8)' });
  }
}
function drawMenu() {
  ctx.fillStyle = '#5aaed3'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc((i * 71) % W, (i * 113) % H, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  LIYU.text('🚣 選擇比賽方式', W / 2, 170, { size: 28, color: '#fff' });
  LIYU.text('（按鍵盤 1 或 2 也可以）', W / 2, 206, { size: 14, color: '#eef7fb' });
  for (const o of MENU) {
    const on = o.m === mode;
    LIYU.rrect(o.x, o.y, o.w, o.h, 22, on ? '#fff8ec' : 'rgba(255,248,236,.8)', on ? '#e8762b' : '#b34a10', on ? 5 : 3);
    LIYU.text(o.t, W / 2, o.y + 36, { size: 24 });
    LIYU.text(o.m === 1 ? '自己一個人，跟電腦比快' : '兩個人同一台：左邊 P1、右邊 P2', W / 2, o.y + 66, { size: 13, color: '#6a5a4a', weight: 600 });
  }
}

LIYU.loop((dt) => {
  for (const k in lit) lit[k] -= dt;
  for (const r of ripples) r.r += dt;
  if (phase === 'menu') { drawMenu(); return; }
  if (phase === 'count') {
    const before = Math.ceil(count); count -= dt;
    if (Math.ceil(count) !== before && count > 0) LIYU.sfx('tap');
    if (count <= 0) { phase = 'race'; clock = 0; LIYU.sfx('throw'); LIYU.toast('出發！左右輪流划！', 1200); }
  }
  if (phase === 'race') {
    clock += dt;
    for (const b of boats) stepBoat(b, dt);
    if (boats.some((b) => b.done != null)) {
      endWait += dt;
      if (boats.every((b) => b.done != null) || endWait > 12) finishRace();
    } else if (clock > 180) finishRace();
  } else if (phase === 'done') for (const b of boats) stepBoat(b, dt);
  for (const b of boats) drawLane(b);
  drawHud();
  if (phase === 'count') {
    LIYU.rrect(W / 2 - 70, 210, 140, 120, 30, 'rgba(255,248,236,.94)', '#e8762b', 5);
    LIYU.text(count > .2 ? String(Math.ceil(count - .2)) : '划！', W / 2, 272, { size: 64, color: '#b34a10', weight: 900 });
  }
});

LIYU.setup({ ...CONFIG, start });
