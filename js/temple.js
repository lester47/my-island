// 🏛️ 福德祠（土地公廟）（願望「蓋一座宮廟」「在市集裡面建一間大廟」「擲筊」；老師決定蓋土地公廟、叫「福德祠」）：
// 從服務台島西南邊拉一條木棧道，到外圍空曠海面上新開的一片「廟埕」（圓形石板廣場）。
// 廣場後面是一座小小的土地公廟：石台基、紅磚牆、紅柱、燕尾脊屋頂、「福德祠」匾額、紅燈籠，裡面供奉土地公（福德正神），旁邊陪祀玄天上帝（上帝公）；
// 前面有天公爐（拿香拜拜，插好的香會冒煙），旁邊有廟公。點廟或香爐打開面板：🙏 拿香拜拜、🥢 擲筊。
import * as THREE from 'three';
import { TAU, batchStatic } from './kit.js?v=20261210b';
import { H } from './world.js?v=20261210b';

const PLAZA_R = 5.4, WK_W = 2.0;              // 廟埕半徑、木棧道寬
const FONT = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";

export function createTemple(W, opts = {}) {
  const { scene } = W;
  const I = W.islands[opts.island || 'center'], ang = (opts.angle ?? 205) * Math.PI / 180, edge = I.top(ang);
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x), UP = new THREE.Vector3(0, 1, 0);
  const a = I.pos.clone().addScaledVector(dir, edge - 1.1).setY(H);
  const pad = I.pos.clone().addScaledVector(dir, edge + (opts.out ?? 3.2) + PLAZA_R).setY(H);
  const len = a.distanceTo(pad) - PLAZA_R + .3;

  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, flatShading: true, ...o });
  const box = (p, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const cyl = (p, mat, rt, rb, h, x, y, z, seg = 10) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const sph = (p, mat, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const textTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const paint = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; paint(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint); return t; };

  // 本地座標：+z 朝服務台島（廟的正面、木棧道那一邊），-z 是廟的後面
  const base = new THREE.Group(); base.position.copy(pad); base.rotation.y = Math.atan2(-dir.x, -dir.z); scene.add(base);
  const toLocal = (x, z) => { const dx = x - pad.x, dz = z - pad.z, c = Math.cos(base.rotation.y), s = Math.sin(base.rotation.y); return { x: dx * c - dz * s, z: dx * s + dz * c }; };

  // ------------------------------------------------ 廟埕：圓形石板廣場＋木樁，外圈石欄杆（朝木棧道留開口）
  const stone = m('#d9d2c3'), stoneD = m('#a79f90'), woodD = m('#6e4b2c'), wood = m('#a07448');
  const PR = PLAZA_R + .5;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, .4, 48), stone); deck.position.y = -.2; deck.receiveShadow = true; base.add(deck);
  for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; cyl(base, woodD, .16, .18, 3, Math.cos(t) * (PR - .4), -1.7, Math.sin(t) * (PR - .4), 7); }
  // 石板的格線
  const tileM = new THREE.MeshStandardMaterial({ color: '#c9c1b0', roughness: .9 });
  for (let r = 1.4; r < PR; r += 1.4) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .03, 4, 48), tileM); ring.rotation.x = Math.PI / 2; ring.position.y = .01; base.add(ring); }
  for (let i = 0; i < 28; i++) {
    const t = i / 28 * TAU; if (Math.abs(Math.atan2(Math.sin(t - Math.PI / 2), Math.cos(t - Math.PI / 2))) < .3) continue;   // +z（木棧道）留開口
    cyl(base, stoneD, .09, .11, .75, Math.cos(t) * (PR - .15), .37, Math.sin(t) * (PR - .15), 6);
    const t2 = t + TAU / 28; if (Math.abs(Math.atan2(Math.sin(t2 - Math.PI / 2), Math.cos(t2 - Math.PI / 2))) < .3) continue;
    const mid = (t + t2) / 2, L = 2 * (PR - .15) * Math.sin(TAU / 56);
    box(base, stone, .12, .1, L, Math.cos(mid) * (PR - .15) * Math.cos(TAU / 56), .72, Math.sin(mid) * (PR - .15) * Math.cos(TAU / 56), 0, -mid, 0);
  }
  // 木棧道：從服務台島邊到廟埕
  { const wk = new THREE.Group(); wk.position.copy(a); wk.rotation.y = Math.atan2(dir.x, dir.z); scene.add(wk);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(WK_W, .2, len), wood); plank.position.set(0, -.112, len / 2); plank.receiveShadow = true; wk.add(plank);   // 木板面比平台／島面低 1.2 公分：重疊的地方藏在下面，不會兩個面搶著畫而閃爍
    for (let k = 0; k < Math.floor(len / .5); k++) { const z = k * .5 + .25; if (z < 1.2 || z > len - .8 - .05) continue; box(wk, woodD, WK_W + .02, .02, .05, 0, -.008, z); }   // 木板的縫：只畫在島和平台中間
    for (let k = 1; k < len / 1.6; k++) for (const sx of [-1, 1]) cyl(wk, woodD, .09, .1, 3, sx * (WK_W / 2 - .1), -1.5, k * 1.6, 6);
    const rail = m('#c23a1c');   // 紅色欄杆，一看就知道往廟去
    for (const sx of [-1, 1]) { box(wk, rail, .07, .07, len - 1.2, sx * (WK_W / 2 - .05), .72, (len - 1.2) / 2 + 1.2); for (let z = 1.2; z <= len + .01; z += 1) box(wk, rail, .06, .72, .06, sx * (WK_W / 2 - .05), .36, z); }
    batchStatic(wk, []); }
  // 牌樓：木棧道進廟埕的入口（兩根紅柱＋小屋頂＋「福德祠」）
  const gate = new THREE.Group(); gate.position.set(0, 0, PR - .3); base.add(gate);
  const red = m('#c23a1c'), redD = m('#8e2414'), gold = m('#e8b53a', { metalness: .4, roughness: .45 }), tileG = m('#2f7a5a'), tileO = m('#e07a2a');
  for (const sx of [-1, 1]) { cyl(gate, red, .13, .15, 3.4, sx * 1.15, 1.7, 0); cyl(gate, stoneD, .22, .24, .25, sx * 1.15, .12, 0); }
  box(gate, redD, 2.7, .22, .3, 0, 3.3, 0); box(gate, tileO, 3.1, .12, .8, 0, 3.52, 0); box(gate, tileO, 2.6, .18, .5, 0, 3.66, 0);   // 牌樓做高一點：漫遊的鏡頭從下面穿過，不會被招牌擋住
  for (const sx of [-1, 1]) box(gate, tileO, .45, .08, .3, sx * 1.6, 3.66, 0, 0, 0, sx * .45);   // 翹起來的角
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .42), new THREE.MeshStandardMaterial({ map: textTex(512, 136, (x, w, h) => { x.fillStyle = '#1e3a6e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8b53a'; x.lineWidth = 10; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#f5d36b'; x.font = `900 80px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福德祠', w / 2, h / 2 + 4); }) }));
  gateSign.position.set(0, 3.05, .17); gate.add(gateSign);
  const gateBack = gateSign.clone(); gateBack.rotation.y = Math.PI; gateBack.position.z = -.17; gate.add(gateBack);

  // ------------------------------------------------ 土地公廟：小小一間，石台基、三階石階、紅磚牆、兩根紅柱、燕尾脊屋頂
  const T = new THREE.Group(); T.position.set(0, 0, -2.6); base.add(T);
  const BW = 3.4, BD = 2.6, BH = .4;                                     // 台基寬、深、高
  box(T, stoneD, BW + .3, BH, BD + .3, 0, BH / 2, 0);
  for (let k = 0; k < 3; k++) box(T, stone, 1.7, BH / 3, .3, 0, BH / 6 + k * BH / 3, BD / 2 + .45 - k * .22);   // 前面的石階
  const wallM = m('#b9482e'), wallIn = m('#f0d9b5');   // 紅磚色
  const Y = BH, WH = 2.0;                                                 // 牆從台基上面開始，牆高
  box(T, wallM, BW - .4, WH, .2, 0, Y + WH / 2, -BD / 2 + .3);            // 後牆
  for (const sx of [-1, 1]) box(T, wallM, .2, WH, BD - .8, sx * (BW / 2 - .3), Y + WH / 2, -.1);   // 兩邊的牆
  // 正面：中間是大門（開著，看得到神明），兩邊是有圓窗的牆
  for (const sx of [-1, 1]) {
    box(T, wallM, .7, WH, .2, sx * 1.05, Y + WH / 2, .9);
    const win = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 6, 20), gold); win.position.set(sx * 1.05, Y + 1.2, 1.01); T.add(win);
    for (let i = -1; i <= 1; i++) box(T, gold, .035, .38, .03, sx * 1.05 + i * .1, Y + 1.2, 1.0);   // 窗格
    // 開著的門板（往裡面推開）
    const dr = new THREE.Group(); dr.position.set(sx * .7, Y, .9); dr.rotation.y = sx * -1.2; T.add(dr);
    box(dr, redD, .55, 1.65, .07, -sx * .28, .83, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) sph(dr, gold, .03, -sx * (.15 + c * .22), .35 + r * .38, .05);   // 門釘
  }
  box(T, wallM, 1.4, WH - 1.65, .2, 0, Y + 1.65 + (WH - 1.65) / 2, .9);     // 門楣上方的牆
  box(T, wallIn, BW - .8, .02, BD - 1, 0, Y + .02, -.2);                  // 地板
  // 前面的廊柱（2 根紅柱，石柱珠）
  for (const x of [-1.45, 1.45]) { cyl(T, red, .12, .13, WH + .3, x, Y + (WH + .3) / 2, 1.55); cyl(T, stoneD, .2, .22, .2, x, Y + .1, 1.55); }
  box(T, redD, BW, .22, .28, 0, Y + WH + .32, 1.55);                     // 廊簷的橫樑
  // 匾額「福德祠」
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .4), new THREE.MeshStandardMaterial({ map: textTex(512, 136, (x, w, h) => { x.fillStyle = '#1e3a6e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8b53a'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#f5d36b'; x.font = `900 80px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福德祠', w / 2, h / 2 + 4); }), emissive: '#ffffff', emissiveIntensity: 0 }));
  plaque.material.emissiveMap = plaque.material.map; plaque.position.set(0, Y + 1.83, 1.02); T.add(plaque);
  // 屋頂：前後兩片斜屋瓦（綠色琉璃瓦）＋正脊＋燕尾（兩端往上翹）＋脊上的寶塔和雙龍（簡化）
  const RY = Y + WH + .45, RW = BW + 1.1, RD = BD + 1.6, slope = .42;
  for (const sz of [-1, 1]) box(T, tileG, RW, .16, RD / 2 + .15, 0, RY + .45, sz * (RD / 4) + .25, sz * slope);
  box(T, m('#1f5a40'), RW + .1, .06, .1, 0, RY + .02, RD / 2 + .2);       // 屋簷邊
  box(T, tileO, RW - .6, .22, .26, 0, RY + .95, .25);                    // 正脊
  for (const sx of [-1, 1]) {                                             // 燕尾：脊的兩端分岔往上翹
    const sw = new THREE.Group(); sw.position.set(sx * (RW / 2 - .3), RY + .95, .25); T.add(sw);
    box(sw, tileO, .7, .14, .12, sx * .3, .12, .07, 0, sx * .18, sx * .5);
    box(sw, tileO, .7, .14, .12, sx * .3, .12, -.07, 0, -sx * .18, sx * .5);
  }
  // 屋脊上的雙龍搶珠（簡化：兩條綠黃色的龍身弧線＋中間的火珠寶塔）
  cyl(T, gold, .05, .14, .35, 0, RY + 1.25, .25, 8); sph(T, m('#ff5a3c', { emissive: '#ff5a3c', emissiveIntensity: .3 }), .13, 0, RY + 1.5, .25);
  for (const sx of [-1, 1]) {
    const dragon = new THREE.Group(); dragon.position.set(sx * .85, RY + 1.08, .25); dragon.scale.setScalar(.8); T.add(dragon);
    const dm = m(sx < 0 ? '#3faa5a' : '#e8b53a');
    for (let i = 0; i < 6; i++) sph(dragon, dm, .09 - i * .008, sx * -(i * .14), Math.sin(i * 1.1) * .12 + .05, 0);
    sph(dragon, dm, .12, sx * .12, .1, 0); sph(dragon, m('#ffffff'), .03, sx * .2, .15, .07);   // 龍頭、眼睛
  }
  // 屋簷四個角往上翹
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(T, tileO, .5, .1, .14, sx * (RW / 2 + .05), RY + .18, sz * (RD / 2 - .1) + .25, 0, sz * sx * .6, sx * .5);

  // ------------------------------------------------ 神龕：土地公（福德正神）：笑咪咪、白眉白長鬚、紅袍金邊、黑色員外帽，右手拄拐杖、左手捧金元寶；前面是供桌
  const shrine = new THREE.Group(); shrine.position.set(0, Y, -.6); T.add(shrine);
  box(shrine, m('#7a1e12'), 1.5, 1.6, .4, 0, .8 + .25, -.3);              // 神龕背板
  box(shrine, gold, 1.6, .1, .5, 0, 1.9, -.25); box(shrine, tileO, 1.75, .08, .6, 0, 1.98, -.25);
  for (const sx of [-1, 1]) cyl(shrine, gold, .045, .045, 1.6, sx * .72, 1.05, -.05, 8);
  box(shrine, m('#5a1a10'), 1.0, .45, .45, 0, .5, -.2);                   // 神座
  const god = new THREE.Group(); god.position.set(-.2, .73, -.2); shrine.add(god);   // 往左挪一點，右邊留給玄天上帝
  const robe = m('#c8372a'), robeG = m('#e8b53a', { metalness: .3 }), face = m('#f2cfa6'), hair = m('#f7f4ee'), hat = m('#1d1a22');
  cyl(god, robe, .22, .32, .55, 0, .27, 0, 12);                           // 身體（紅袍）
  box(god, robeG, .44, .05, .05, 0, .42, .18); box(god, robeG, .05, .36, .05, 0, .24, .23);   // 金邊
  box(god, robe, .44, .16, .32, 0, .05, .18);                             // 坐著的腿
  for (const sx of [-1, 1]) sph(god, robe, .09, sx * .24, .4, .06, 1, 1.5, 1);   // 肩膀
  sph(god, face, .15, 0, .7, .02);                                        // 臉
  sph(god, hair, .11, 0, .55, .1, 1.05, 1.5, .6);                         // 白色長鬍子
  for (const sx of [-1, 1]) { sph(god, hair, .035, sx * .065, .78, .13, 1.5, .6, .6); sph(god, m('#2a1d18'), .02, sx * .055, .73, .15); sph(god, m('#ff9e9e'), .03, sx * .1, .67, .13, 1, .6, .5); }   // 白眉、笑瞇瞇的眼睛、紅臉頰
  cyl(god, hat, .14, .15, .16, 0, .86, -.01, 10);                         // 員外帽
  for (const sx of [-1, 1]) box(god, hat, .16, .05, .02, sx * .2, .88, -.06, 0, 0, sx * .2);   // 帽翅
  // 左手捧金元寶（放在膝上）
  const ingot = new THREE.Group(); ingot.position.set(-.1, .17, .3); god.add(ingot);
  box(ingot, gold, .16, .05, .08, 0, 0, 0); for (const sx of [-1, 1]) box(ingot, gold, .05, .06, .08, sx * .07, .04, 0, 0, 0, sx * -.4); sph(ingot, gold, .035, 0, .04, 0);
  sph(god, face, .05, -.1, .16, .26); sph(god, face, .05, .2, .3, .22);   // 兩隻手
  // 右手的拐杖（頂端有葫蘆）
  cyl(god, m('#8a5a2b'), .02, .02, 1.0, .22, .3, .25, 6); sph(god, m('#d9a531'), .045, .22, .82, .25); sph(god, m('#d9a531'), .035, .22, .89, .25);
  // 供桌
  const table = new THREE.Group(); table.position.set(0, 0, .5); shrine.add(table);
  box(table, m('#9b2a1a'), 1.3, .08, .5, 0, .82, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(table, m('#7a1e12'), .07, .8, .07, sx * .58, .4, sz * .2);
  box(table, gold, 1.3, .3, .02, 0, .65, .26);                            // 桌裙
  cyl(table, m('#8a6a2a', { metalness: .5, roughness: .4 }), .12, .1, .14, 0, .93, 0, 12);   // 小香爐
  const candleM = m('#ff3b2e', { emissive: '#ff3b2e', emissiveIntensity: .4 }), flameM = new THREE.MeshStandardMaterial({ color: '#ffcc55', emissive: '#ffaa33', emissiveIntensity: 1.5 });
  const flames = [];
  for (const sx of [-1, 1]) { cyl(table, candleM, .035, .04, .22, sx * .5, .97, 0, 8); const f = sph(table, flameM, .03, sx * .5, 1.11, 0, 1, 1.8, 1); flames.push(f); }
  for (const sx of [-1, 1]) { cyl(table, m('#ffffff'), .06, .05, .14, sx * .25, .93, -.05, 8); for (let i = 0; i < 3; i++) sph(table, m(['#ff6f9a', '#ffd23a', '#ff9a3d'][i]), .05, sx * .25 + (i - 1) * .05, 1.05, -.05); }   // 花瓶和花
  for (let i = 0; i < 3; i++) sph(table, m(['#ff8a3d', '#e8473f', '#ffd23a'][i]), .05, -.08 + i * .08, .91, .15);   // 水果

  // ------------------------------------------------ 陪祀：玄天上帝（上帝公）（願望「廟裡面要有玄天上帝」）
  // 在神龕裡、土地公的左手邊（從廟門看是右邊），站在自己比較高的小神座上；從廟門口看得到兩位神明
  // 樣子：黑臉、披著長黑髮、黑鬍子，黑袍金甲，右手拿七星劍、左手比劍指，腳踩烏龜和蛇
  const xtA = new THREE.Group(); xtA.position.set(.34, 0, .02); shrine.add(xtA);
  box(xtA, m('#5a1a10'), .24, .96, .26, 0, .48, 0);                         // 小神座（比較高：從供桌後面看得到）
  box(xtA, gold, .26, .04, .28, 0, .98, 0);
  { const xt = new THREE.Group(); xt.position.set(0, 1.0, 0); xt.scale.setScalar(.55); xtA.add(xt);
    const blk = m('#26222e'), armor = m('#d9a531', { metalness: .45, roughness: .4 }), skin = m('#4a3a33'), hairB = m('#141216');
    cyl(xt, blk, .2, .28, .55, 0, .34, 0, 12);                            // 身體（黑袍）
    box(xt, armor, .36, .2, .06, 0, .42, .2); sph(xt, armor, .07, 0, .36, .23, 1, 1, .5);   // 金甲護胸、護心鏡
    box(xt, armor, .42, .05, .3, 0, .2, .05);                             // 金腰帶
    for (const sx of [-1, 1]) sph(xt, armor, .09, sx * .23, .5, .04, 1, 1.3, 1);   // 金色護肩
    sph(xt, skin, .14, 0, .76, .02);                                      // 黑臉
    sph(xt, hairB, .15, 0, .76, -.05, 1.05, 1.1, 1); box(xt, hairB, .3, .55, .08, 0, .52, -.13);   // 披髮（長黑髮披在背後）
    sph(xt, hairB, .08, 0, .62, .1, 1, 1.4, .6);                          // 黑鬍子
    for (const sx of [-1, 1]) sph(xt, m('#f5f0e0'), .025, sx * .05, .79, .13);   // 眼睛
    // 右手（廟門看是左邊）拿七星劍、左手比劍指
    sph(xt, skin, .045, -.22, .36, .2); box(xt, m('#cfd6dc', { metalness: .6, roughness: .3 }), .03, .55, .015, -.22, .62, .2); box(xt, armor, .1, .03, .04, -.22, .37, .2);
    sph(xt, skin, .045, .2, .52, .18); box(xt, skin, .02, .09, .02, .2, .59, .18);
    // 腳下：烏龜（左腳）和蛇（右腳）
    const turtle = new THREE.Group(); turtle.position.set(.1, .02, .22); xt.add(turtle);
    sph(turtle, m('#3d6b3a'), .09, 0, 0, 0, 1, .5, 1.2); sph(turtle, m('#6f9a54'), .035, 0, 0, .12);
    const snake = m('#5b8a3a'); for (let i = 0; i < 5; i++) sph(xt, snake, .03, -.16 + Math.sin(i * 1.3) * .05, .02, .14 + i * .03);
    for (const sx of [-1, 1]) box(xt, blk, .09, .05, .13, sx * .1, .06, .2);   // 赤腳踩著（黑靴簡化）
  }
  // 頭上的小紅匾：玄天上帝
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.3, .09), new THREE.MeshStandardMaterial({ map: textTex(256, 76, (x, w, h) => { x.fillStyle = '#c8372a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8b53a'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#f5d36b'; x.font = `900 50px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('玄天上帝', w / 2, h / 2 + 2); }) }));
  tag.position.set(0, 1.62, -.02); xtA.add(tag);

  // ------------------------------------------------ 紅燈籠（廊簷下兩顆，晚上會亮）
  const lantM = new THREE.MeshStandardMaterial({ color: '#e8352a', emissive: '#ff4a2a', emissiveIntensity: .15, roughness: .6 });
  const lanterns = [];
  for (const sx of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(sx * 1.05, Y + WH - .1, 1.55); T.add(L);
    cyl(L, gold, .01, .01, .3, 0, .05, 0, 4); sph(L, lantM, .26, 0, -.3, 0, 1, 1.15, 1);
    cyl(L, gold, .13, .13, .06, 0, -.03, 0, 10); cyl(L, gold, .13, .13, .06, 0, -.6, 0, 10);
    for (let i = 0; i < 5; i++) cyl(L, m('#e8b53a'), .006, .006, .22, -.06 + i * .03, -.74, 0, 3);   // 流蘇
    lanterns.push(L);
  }
  // 石獅（台階兩邊）
  for (const sx of [-1, 1]) {
    const lion = new THREE.Group(); lion.position.set(sx * 1.25, BH, BD / 2 + .3); lion.scale.setScalar(.85); T.add(lion);
    box(lion, stoneD, .45, .3, .45, 0, .15, 0);
    sph(lion, stone, .2, 0, .5, -.02, 1, 1.15, 1); sph(lion, stone, .17, 0, .78, .06); sph(lion, stoneD, .19, 0, .82, .0, 1, .9, .7);   // 身體、頭、鬃毛
    for (const ex of [-1, 1]) sph(lion, m('#333333'), .025, ex * .06, .83, .2);
    sph(lion, stone, .07, sx * -.12, .36, .2);                            // 腳踩繡球
  }

  // ------------------------------------------------ 天公爐（廟埕中間）：三腳銅爐，插好的香會冒煙
  const burnerM = m('#8a6a2a', { metalness: .55, roughness: .35 });
  const burner = new THREE.Group(); burner.position.set(0, 0, 1.1); base.add(burner);
  cyl(burner, stoneD, .55, .6, .3, 0, .15, 0, 16);                        // 石座
  for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + .5; cyl(burner, burnerM, .05, .07, .5, Math.cos(t) * .3, .5, Math.sin(t) * .3, 6); }
  cyl(burner, burnerM, .5, .36, .45, 0, .95, 0, 16);                      // 爐身
  const ash = cyl(burner, m('#b8b0a0'), .45, .45, .04, 0, 1.15, 0, 16);   // 香灰
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.TorusGeometry(.12, .035, 6, 12), burnerM); ear.position.set(sx * .55, 1.12, 0); ear.rotation.y = Math.PI / 2; burner.add(ear); }   // 爐耳
  cyl(burner, burnerM, .02, .02, .9, -.25, 1.6, 0, 4); cyl(burner, burnerM, .02, .02, .9, .25, 1.6, 0, 4);   // 爐上的小頂架
  box(burner, burnerM, .7, .06, .5, 0, 2.05, 0); box(burner, burnerM, .5, .1, .35, 0, 2.13, 0);
  // 香（每支：細竹棒＋紅色香腳＋發亮的香頭）：拜完插進香爐，60 秒後慢慢燒完
  const stickM = m('#c8a06a'), footM = m('#e8352a'), tipM = new THREE.MeshStandardMaterial({ color: '#ff5a2a', emissive: '#ff3a10', emissiveIntensity: 1.6 });
  const sticks = [];
  const addIncense = (n = 3) => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(), t = Math.random() * TAU, r = Math.random() * .3;
      g.position.set(Math.cos(t) * r, 1.16, Math.sin(t) * r); g.rotation.set((Math.random() - .5) * .25, 0, (Math.random() - .5) * .25); burner.add(g);
      const sk = cyl(g, stickM, .012, .012, .55, 0, .27, 0, 4); cyl(g, footM, .014, .014, .12, 0, .06, 0, 4); const tip = sph(g, tipM, .018, 0, .55, 0);
      sticks.push({ g, sk, tip, life: 60 });
    }
    while (sticks.length > 24) { const s = sticks.shift(); burner.remove(s.g); }
  };
  addIncense(6);                                                          // 平常就有幾支香在燒
  // 煙：幾片會往上飄、慢慢變大變淡的煙
  const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(235,235,235,.8)'); g.addColorStop(1, 'rgba(235,235,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const puffs = [];
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); burner.add(s); puffs.push({ s, t: i / 10 }); }

  // ------------------------------------------------ 廟公（站在香爐旁邊）
  let keeper = null;
  if (opts.makePerson) {
    const r = (() => { let i = 0; const v = [.6, .2, .9, .4, .1, .8, .3, .5]; return () => v[i++ % v.length]; })();
    const P = opts.makePerson(r, false, { shirt: '#6b4b2a', hat: false });
    if (P.hit) P.g.remove(P.hit);
    P.g.position.set(1.6, 0, .6); P.g.rotation.y = -Math.PI * .6; base.add(P.g);
    keeper = P;
  }

  // ------------------------------------------------ 🍗 廟口雞排攤（願望「可以去買雞排」：一塊 5 枚）：廟埕左前方的小推車，攤位朝廟埕中間
  const CK = { x: -3.3, z: 1.5 };                                         // 推車在廟埕的位置（本地座標）
  const cart = new THREE.Group(); cart.position.set(CK.x, 0, CK.z); cart.rotation.y = Math.PI / 2; base.add(cart);   // 推車正面（+z）朝廟埕中間（+x）
  const cartRed = m('#d8402a'), cartW = m('#f4ead7'), steel = m('#b9bec4', { metalness: .6, roughness: .35 }), oil = new THREE.MeshStandardMaterial({ color: '#d9a531', emissive: '#7a4a00', emissiveIntensity: .25, roughness: .3 });
  box(cart, cartRed, 1.7, .75, .8, 0, .62, 0);                            // 車身
  box(cart, cartW, 1.72, .14, .82, 0, 1.02, 0);                           // 檯面
  box(cart, cartW, 1.5, .26, .02, 0, .7, .41);                            // 車身前面的白色招牌底
  for (const sx of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 6, 14), m('#333333')); wh.position.set(sx * .62, .2, .42); cart.add(wh); const wh2 = wh.clone(); wh2.position.z = -.42; cart.add(wh2); }   // 輪子
  cyl(cart, steel, .26, .22, .22, -.45, 1.2, .05, 14); cyl(cart, oil, .23, .23, .02, -.45, 1.31, .05, 14);   // 油鍋
  for (let i = 0; i < 3; i++) { const ck = box(cart, m('#c9822e'), .28, .04, .36, .25 + i * .22, 1.12, .12 - i * .04, 0, .2 * (i - 1), 0); ck.rotation.x = -.05; }   // 炸好的雞排（金黃色大片）
  for (const sx of [-1, 1]) cyl(cart, steel, .03, .03, 1.3, sx * .8, 1.75, -.35, 6);   // 遮陽棚的柱子
  const awn = new THREE.Group(); awn.position.set(0, 2.42, -.05); cart.add(awn);
  for (let i = 0; i < 6; i++) box(awn, i % 2 ? cartW : m('#f2b632'), .3, .05, 1.1, -.75 + i * .3, 0, 0, -.12, 0, 0);   // 紅黃條紋遮陽棚
  const ckSign = new THREE.Mesh(new THREE.PlaneGeometry(1.45, .42), new THREE.MeshStandardMaterial({ map: textTex(512, 148, (x, w, h) => { x.fillStyle = '#fff8e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8402a'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#c0311c'; x.font = `900 76px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍗 廟口雞排', w / 2, h * .42); x.fillStyle = '#6b3a12'; x.font = `700 34px ${FONT}`; x.fillText('一塊 5 枚', w / 2, h * .8); }) }));
  ckSign.position.set(0, 2.15, .52); cart.add(ckSign);
  { const back = ckSign.clone(); back.rotation.y = Math.PI; back.position.z = -.6; cart.add(back); }
  const ckFront = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .24), new THREE.MeshStandardMaterial({ map: textTex(512, 88, (x, w, h) => { x.fillStyle = '#f4ead7'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0311c'; x.font = `900 60px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('香酥雞排', w / 2, h / 2 + 3); }) }));
  ckFront.position.set(0, .7, .425); cart.add(ckFront);
  let cook = null;                                                        // 老闆（站在推車後面）
  if (opts.makePerson) {
    const r = (() => { let i = 0; const v = [.3, .7, .15, .55, .9, .25, .6, .4]; return () => v[i++ % v.length]; })();
    const P = opts.makePerson(r, false, { shirt: '#f2f2f2', hat: false });
    if (P.hit) P.g.remove(P.hit);
    P.g.position.set(0, 0, -.75); cart.add(P.g);
    cook = P;
  }
  // 油鍋冒的小熱氣
  const steam = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.position.set(-.45, 1.4, .05); cart.add(s); steam.push({ s, t: i / 4 }); }
  const cartHit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 1.9), new THREE.MeshBasicMaterial({ visible: false })); cartHit.position.set(0, 1.4, -.2); cart.add(cartHit);
  // 買雞排的時候站的地方：推車正前方（面向推車）
  const chickenSpot = () => { base.updateMatrixWorld(true); const p = base.localToWorld(new THREE.Vector3(CK.x + 1.5, 0, CK.z)), c = base.localToWorld(new THREE.Vector3(CK.x, 0, CK.z)); return { pos: p.setY(H), yaw: Math.atan2(c.x - p.x, c.z - p.z) }; };

  // 點選：廟、牌樓、香爐、廟公
  const pickHit = new THREE.Mesh(new THREE.BoxGeometry(BW + 1, 4.5, BD + 1.5), new THREE.MeshBasicMaterial({ visible: false })); pickHit.position.set(0, 2.2, -2.6); base.add(pickHit);
  const burnHit = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 2.4, 8), new THREE.MeshBasicMaterial({ visible: false })); burnHit.position.set(0, 1.2, 1.1); base.add(burnHit);
  const gateHit = new THREE.Mesh(new THREE.BoxGeometry(3, 3, .6), new THREE.MeshBasicMaterial({ visible: false })); gateHit.position.set(0, 2.0, PR - .3); base.add(gateHit);
  const pick = [pickHit, burnHit, gateHit];

  if (opts.low) base.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  batchStatic(gate, []);

  // 漫遊時可以走：廟埕＋木棧道；廟的建築本身（台基以內）走不進去，香爐也繞開
  W.surfaces.push((x, z) => {
    const dx = x - pad.x, dz = z - pad.z;
    if (Math.hypot(dx, dz) < PR - .3) {
      const q = toLocal(x, z);
      if (Math.abs(q.x) < BW / 2 + .2 && q.z < -2.6 + BD / 2 + .35 && q.z > -2.6 - BD / 2 - .2) return null;   // 廟（含台基、石階）
      if (Math.hypot(q.x, q.z - 1.1) < .65) return null;                                                     // 天公爐
      if (Math.abs(q.x - CK.x) < .65 && Math.abs(q.z - CK.z) < 1.15) return null;                             // 🍗 雞排推車（含後面的老闆）
      return H;
    }
    const ua = (x - a.x) * dir.x + (z - a.z) * dir.z, va = (x - a.x) * side.x + (z - a.z) * side.z;   // 木棧道
    return ua > -.2 && ua < len + .5 && Math.abs(va) < WK_W / 2 - .12 ? H : null;
  });

  let glowN = -1;
  function update(dt, t, n) {
    // 香慢慢燒短，燒完就拿掉（平常的 6 支會一直補）
    for (let i = sticks.length - 1; i >= 0; i--) {
      const s = sticks[i]; s.life -= dt; const k = Math.max(.15, s.life / 60);
      s.sk.scale.y = k; s.sk.position.y = .27 * k + .02; s.tip.position.y = .55 * k + .02;
      if (s.life <= 0) { burner.remove(s.g); sticks.splice(i, 1); }
    }
    if (sticks.length < 6) addIncense(1);
    // 煙：越多香、煙越濃
    const dens = Math.min(1, sticks.length / 10);
    for (const p of puffs) {
      p.t = (p.t + dt * .18) % 1;
      const k = p.t; p.s.position.set(Math.sin(t * .7 + k * 9) * .25 * k, 1.5 + k * 3.2, Math.cos(t * .5 + k * 7) * .2 * k);
      const sc = .4 + k * 1.6; p.s.scale.set(sc, sc, 1); p.s.material.opacity = (k < .15 ? k / .15 : 1 - (k - .15) / .85) * .55 * (.4 + dens * .6);
    }
    for (const f of flames) f.scale.set(1, 1.8 + Math.sin(t * 13 + f.position.x * 9) * .3, 1);
    for (const L of lanterns) L.rotation.z = Math.sin(t * 1.2 + L.position.x) * .04;
    if (keeper) { const k = Math.sin(t * .8); keeper.head.rotation.y = k * .35; }
    if (cook) cook.head.rotation.y = Math.sin(t * .6 + 1) * .3;
    for (const p of steam) { p.t = (p.t + dt * .35) % 1; const k = p.t; p.s.position.set(-.45 + Math.sin(t + k * 8) * .06, 1.35 + k * .9, .05); const sc = .25 + k * .5; p.s.scale.set(sc, sc, 1); p.s.material.opacity = (k < .2 ? k / .2 : 1 - (k - .2) / .8) * .45; }
    const gi = n || 0;
    if (Math.abs(gi - glowN) > .01) { glowN = gi; lantM.emissiveIntensity = .15 + gi * 1.8; plaque.material.emissiveIntensity = gi * .35; }
  }

  return {
    pad, dir, side, base, pick, update, addIncense,
    chickenPick: [cartHit], chickenSpot,
    // 拜拜的時候站的地方：香爐前面（面向廟）
    prayerSpot: () => { base.updateMatrixWorld(true); const p = base.localToWorld(new THREE.Vector3(0, 0, 2.0)); return { pos: p.setY(H), yaw: Math.atan2(dir.x, dir.z) }; },
    anchor: () => pad.clone().setY(H + 2),
    avoid: [pad, pad.clone().addScaledVector(side, 3), pad.clone().addScaledVector(side, -3), pad.clone().addScaledVector(dir, 3), pad.clone().addScaledVector(dir, -3), (() => { base.updateMatrixWorld(true); return base.localToWorld(new THREE.Vector3(CK.x, 0, CK.z)); })()],
  };
}
