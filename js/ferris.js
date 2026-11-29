// 🎡 鯉魚摩天輪（第一版，願望「我想要一座摩天輪」）：
// 從服務台島東南邊拉一條木棧道到海上的圓形平台，平台上立一座彩色摩天輪，8 個車廂一直保持水平。
// 轉的角度用「網路時間」算（所有裝置看到的摩天輪都轉到同一個位置）。
// 搭乘：鏡頭坐進最低的那個車廂，跟著轉一整圈看風景（第一版只有自己看得到自己在車廂裡）。
// 平台入口旁有一個 🎯 射氣球攤（小遊戲在 shoot.js）。
import * as THREE from 'three';
import { TAU, batchStatic } from './kit.js?v=20261129e';
import { H } from './world.js?v=20261129e';

// 像真的摩天輪：每轉 1/8 圈就停下來，讓最下面（貼著平台）的那個車廂上下客，再轉到下一個車廂
const DWELL = 5, MOVE = 7, STEP = DWELL + MOVE;  // 停幾秒（車廂在地面、門打開）、轉幾秒
export const FERRIS_PERIOD = STEP * 8;         // 轉一圈幾秒（96 秒；坐一圈＝從地面回到地面）
const PAD_R = 3.4, WK_W = 1.8;                 // 平台半徑、木棧道寬
const WR = 5.2, HUB = 6.8, CABS = 8;           // 輪子半徑、輪軸高度（從平台算）、車廂數
const HANG = .95;                              // 車廂掛在輪子邊緣下面多少
const COLORS = ['#ff4d6d', '#ff8a3d', '#ffd23a', '#5ed37a', '#3fa7ff', '#7a6cff', '#ff6fd0', '#2fd6c8'];

export function createFerris(W, opts = {}) {
  const { scene } = W, now = opts.now || (() => Date.now());
  const I = W.islands[opts.island || 'center'], ang = (opts.angle ?? 50) * Math.PI / 180, edge = I.top(ang);
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x), UP = new THREE.Vector3(0, 1, 0);
  const a = I.pos.clone().addScaledVector(dir, edge - 1.1).setY(H);
  const pad = I.pos.clone().addScaledVector(dir, edge + (opts.out ?? 2.4) + PAD_R + .55).setY(H);
  const len = a.distanceTo(pad) - PAD_R - .3;
  // 漫遊時可以走：圓平台＋棧道（輪子的腳旁邊不能走）
  const PRw = PAD_R + .45, WL = len + .4;
  W.surfaces.push((x, z) => {
    if (Math.hypot(x - pad.x, z - pad.z) < PRw) return H;
    const dx = x - a.x, dz = z - a.z, u = dx * dir.x + dz * dir.z, v = dx * side.x + dz * side.z;
    return u > -.2 && u < WL && Math.abs(v) < WK_W / 2 - .12 ? H : null;
  });

  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, flatShading: true, ...o });
  const box = (p, mat, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const rod = (p, mat, A, B, r = .07) => { const d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.castShadow = true; p.add(o); return o; };

  // ------------------------------------------------ 平台＋木棧道（跟熱氣球起降坪同一種做法）
  const base = new THREE.Group(); base.position.copy(pad); base.rotation.y = Math.atan2(side.x, side.z); scene.add(base);   // 本地 +z＝輪子平面方向（side），+x＝往外（dir）
  const wood = m('#a07448'), woodD = m('#6e4b2c'), rail = m('#f2efe6');
  const PR = PAD_R + .55;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, .3, 40), wood); deck.position.y = -.15; deck.receiveShadow = true; base.add(deck);
  const rim0 = new THREE.Mesh(new THREE.TorusGeometry(PR, .07, 6, 48), woodD); rim0.rotation.x = Math.PI / 2; rim0.position.y = -.02; base.add(rim0);
  for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; const c = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, 3, 7), woodD); c.position.set(Math.cos(t) * (PR - .35), -1.6, Math.sin(t) * (PR - .35)); base.add(c); }
  // 欄杆：朝島（本地 -x）留開口
  for (let i = 0; i < 32; i++) {
    const t = i / 32 * TAU, da = Math.atan2(Math.sin(t - Math.PI), Math.cos(t - Math.PI)); if (Math.abs(da) < .36) continue;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .7, 5), rail); c.position.set(Math.cos(t) * (PR - .08), .35, Math.sin(t) * (PR - .08)); base.add(c);
  }
  { const L = len, wk = new THREE.Group(); wk.position.copy(a); wk.rotation.y = Math.atan2(dir.x, dir.z); scene.add(wk);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(WK_W, .2, L), wood); plank.position.set(0, -.1, L / 2); plank.receiveShadow = true; wk.add(plank);
    for (let k = 0; k < Math.floor(L / .5); k++) box(wk, woodD, WK_W + .02, .02, .05, 0, .005, k * .5 + .25);
    for (let k = 1; k < L / 1.6; k++) for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, 3, 6), woodD); c.position.set(sx * (WK_W / 2 - .1), -1.5, k * 1.6); wk.add(c); }
    for (const sx of [-1, 1]) { box(wk, rail, .06, .06, L - 1.2, sx * (WK_W / 2 - .05), .7, (L - 1.2) / 2 + 1.2); for (let z = 1.2; z <= L + .01; z += .9) box(wk, rail, .05, .7, .05, sx * (WK_W / 2 - .05), .35, z); }
    batchStatic(wk, []); }

  // ------------------------------------------------ 支架：兩組 A 字腳（在輪子前後），中間是輪軸
  const steel = m('#f4f1ea', { metalness: .3, roughness: .5 }), steelD = m('#c9c3b5', { metalness: .3 });
  const hub = new THREE.Vector3(0, HUB, 0);
  for (const sx of [-.75, .75]) {
    const top = new THREE.Vector3(sx, HUB, 0);
    for (const sz of [-1, 1]) rod(base, steel, new THREE.Vector3(sx * 1.9, 0, sz * 2.4), top, .12);
    rod(base, steelD, new THREE.Vector3(sx * 1.4, 2.2, -1.6), new THREE.Vector3(sx * 1.4, 2.2, 1.6), .06);
  }
  rod(base, steelD, new THREE.Vector3(-.85, HUB, 0), new THREE.Vector3(.85, HUB, 0), .18);
  // 🎯 射氣球攤：平台入口旁（願望「槍械道具」老師改成射氣球）——櫃台、紅白條紋遮雨棚、後面一排彩色氣球
  const booth = new THREE.Group(); booth.position.set(-PAD_R + 1.15, 0, -PAD_R + 1.15); booth.rotation.y = Math.PI * .75; base.add(booth);   // 面向平台中間偏棧道
  box(booth, m('#2f7fd1'), 1.5, .85, .5, 0, .43, .35);                                  // 櫃台
  box(booth, m('#ffffff'), 1.6, .08, .6, 0, .89, .35);
  for (const x of [-.72, .72]) box(booth, woodD, .08, 2, .08, x, 1, -.3);
  for (let k = 0; k < 6; k++) box(booth, k % 2 ? m('#ffffff') : m('#e8473f'), .27, .06, .9, -.68 + k * .27, 2.02, 0);
  box(booth, m('#f6e7c8'), 1.5, 1.3, .06, 0, 1.15, -.32);                                 // 後牆
  const bcol = ['#ff4d6d', '#ffd23a', '#3fa7ff', '#5ed37a', '#ff8a3d', '#7a6cff'];
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), m(bcol[i])); b.scale.y = 1.2; b.position.set(-.55 + (i % 3) * .55, 1.05 + Math.floor(i / 3) * .42, -.22); booth.add(b); }
  const gunM = m('#ffcc33'); box(booth, gunM, .32, .1, .08, -.35, .97, .45); box(booth, gunM, .08, .16, .08, -.45, .9, .45);   // 櫃台上的水槍
  const sign = (() => { const c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const paint = () => { x.fillStyle = '#e8473f'; x.beginPath(); x.roundRect(4, 4, 312, 88, 20); x.fill(); x.fillStyle = '#fff'; x.font = "900 42px 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🎯 射氣球', 160, 52); t.needsUpdate = true; };
    paint(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.scale.set(1.5, .45, 1); s.position.set(0, 2.5, 0); booth.add(s); return s; })();
  const boothHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 1.2), new THREE.MeshBasicMaterial({ visible: false })); boothHit.position.y = 1.2; booth.add(boothHit);

  // ------------------------------------------------ 會轉的輪子（在平台本地的 yz 平面；繞本地 x 軸轉）
  const wheel = new THREE.Group(); wheel.position.copy(hub); base.add(wheel);
  const spokeM = m('#ffffff', { metalness: .2 }), rimM = m('#ff8fb3', { emissive: '#ff5c95', emissiveIntensity: 0 });
  for (const sx of [-.45, .45]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(WR, .1, 6, 48), rimM); r.rotation.y = Math.PI / 2; r.position.x = sx; r.castShadow = true; wheel.add(r);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(WR * .55, .06, 5, 32), spokeM); r2.rotation.y = Math.PI / 2; r2.position.x = sx; wheel.add(r2);
    for (let k = 0; k < 16; k++) { const t = k / 16 * TAU; rod(wheel, spokeM, new THREE.Vector3(sx, 0, 0), new THREE.Vector3(sx, Math.sin(t) * WR, Math.cos(t) * WR), .035); }
  }
  for (let k = 0; k < CABS; k++) { const t = k / CABS * TAU; rod(wheel, spokeM, new THREE.Vector3(-.5, Math.sin(t) * WR, Math.cos(t) * WR), new THREE.Vector3(.5, Math.sin(t) * WR, Math.cos(t) * WR), .05); }
  const hubM = m('#ffd23a', { metalness: .4 }); const hb = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.1, 12), hubM); hb.rotation.z = Math.PI / 2; wheel.add(hb);
  // 輪子邊緣的小燈（晚上亮）
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffd27a', emissiveIntensity: .1 });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), bulbM, 64);
  { const M = new THREE.Matrix4(); for (let i = 0; i < 64; i++) { const t = i / 32 * TAU, sx = i < 32 ? -.45 : .45; bulbs.setMatrixAt(i, M.makeTranslation(sx, Math.sin(t) * (WR + .14), Math.cos(t) * (WR + .14))); } }
  wheel.add(bulbs);

  // ------------------------------------------------ 車廂：掛在輪子邊緣，永遠保持水平（不跟著輪子轉）
  const cabs = [];
  for (let k = 0; k < CABS; k++) {
    const c = new THREE.Group(), col = m(COLORS[k]), roof = m('#ffffff');
    box(c, col, 1.3, .1, 1.1, 0, -HANG - .55, 0);                                       // 地板
    for (const [x, z, w, d] of [[0, -.55, 1.3, .06], [0, .55, 1.3, .06], [-.65, 0, .06, 1.1], [.65, 0, .06, 1.1]]) box(c, col, w, .55, d, x, -HANG - .25, z);   // 矮牆（上面空著看風景）
    for (const [x, z] of [[-.6, -.5], [.6, -.5], [-.6, .5], [.6, .5]]) box(c, roof, .05, .75, .05, x, -HANG + .38, z);
    box(c, col, 1.4, .1, 1.2, 0, -HANG + .8, 0);                                         // 屋頂
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.75, .35, 4), roof); cone.rotation.y = Math.PI / 4; cone.position.y = -HANG + 1.02; c.add(cone);
    rod(c, steelD, new THREE.Vector3(0, -HANG + .85, 0), new THREE.Vector3(0, 0, 0), .04);
    base.add(c); cabs.push(c);
  }
  // 車廂位置：輪子轉 rot 角度後，第 k 個車廂掛點（本地）
  const cabLocal = (k, rot, out = new THREE.Vector3()) => { const t = k / CABS * TAU + rot; return out.set(0, HUB + Math.sin(t) * WR, Math.cos(t) * WR); };
  // 時程（用網路時間算，大家看到的一樣）：第 n 步＝先停 DWELL 秒（第 n%8 個車廂在地面），再轉 MOVE 秒到下一個
  const ease = (k) => k * k * (3 - 2 * k);
  const stepAt = (sec) => { const n = Math.floor(sec / STEP), w = sec - n * STEP; return { n, w, p: n + (w < DWELL ? 0 : ease((w - DWELL) / MOVE)) }; };
  const rotAt = (sec) => -Math.PI / 2 - (stepAt(sec).p % CABS) / CABS * TAU;   // 往前轉（靠島的那邊往上）；p 是整數時第 p%8 個車廂剛好在最下面
  if (opts.low) base.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  // 上車口的燈號：綠燈＝車廂停在地面可以上下，紅燈＝在轉
  const lampM = new THREE.MeshStandardMaterial({ color: '#4caf50', emissive: '#2e9e3a', emissiveIntensity: 1.2 });
  { const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.3, 6), woodD); post.position.set(-1.4, .65, 1.1); base.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), lampM); lamp.position.set(-1.4, 1.38, 1.1); base.add(lamp); }
  let rot = rotAt(now() / 1000), glowN = -1, st = stepAt(now() / 1000);
  function update(dt, n) {
    st = stepAt(now() / 1000);
    rot = rotAt(now() / 1000);
    const c = st.w < DWELL ? '#4caf50' : '#e8473f'; if (lampM.userData.c !== c) { lampM.userData.c = c; lampM.color.set(c); lampM.emissive.set(c); }
    wheel.rotation.x = rot;
    for (let k = 0; k < CABS; k++) cabLocal(k, rot, cabs[k].position);
    const gi = n || 0;
    if (Math.abs(gi - glowN) > .01) { glowN = gi; bulbM.emissiveIntensity = .1 + gi * 2.4; rimM.emissiveIntensity = gi * .5; }
  }
  update(0, 0);
  // 現在最低（快到平台）的車廂：搭乘就坐這一個
  function lowestCab() { let best = 0, by = 1e9; for (let k = 0; k < CABS; k++) { const y = cabLocal(k, rot).y; if (y < by) { by = y; best = k; } } return best; }
  // 車廂地板（世界座標）上方 eye 公尺：鏡頭的位置
  const _v = new THREE.Vector3();
  function cabWorld(k, eye = 0) { base.updateMatrixWorld(true); return base.localToWorld(cabLocal(k, rot, _v).add(new THREE.Vector3(0, -HANG - .5 + eye, 0))).clone(); }
  const pick = [wheel, ...cabs, base];
  const boothPick = [boothHit, sign];   // 點射氣球攤（比摩天輪優先）
  return {
    pad, dir, side, base, wheel, cabs, pick, boothPick, period: FERRIS_PERIOD, update, lowestCab, cabWorld,
    // dwell：車廂停在地面（門開著）；bottom：在地面的是第幾個車廂；left：還能上車幾秒；next：下一個車廂幾秒後到地面；n：第幾步
    status: () => ({ dwell: st.w < DWELL, bottom: ((st.n % CABS) + CABS) % CABS, left: Math.max(0, DWELL - st.w), next: st.w < DWELL ? 0 : STEP - st.w, n: st.n, cabs: CABS, period: FERRIS_PERIOD }),
    anchor: () => pad.clone().setY(H + HUB),
    avoid: [pad, pad.clone().addScaledVector(side, 2), pad.clone().addScaledVector(side, -2), pad.clone().addScaledVector(dir, 2), pad.clone().addScaledVector(dir, -2)],
  };
}
