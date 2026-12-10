// 🎠 鯉魚旋轉木馬（老師問「旋轉木馬有機會打造出來嗎」）：
// 趣味遊戲島西北邊外海的空地（摩天輪那種做法）：木棧道走到海上的圓形平台，平台中間是一座旋轉木馬。
// - 8 個座位：4 匹彩色木馬＋4 條鯉魚，跟著轉盤繞圈，一邊上下起伏
// - 時程用「網路時間」排班：停 20 秒上下客 → 轉 45 秒（慢慢加速、慢慢停下），大家看到同一個角度
// - 停下來時才能上下；轉動中不能下來，停好會自動讓你下來
// - 轉動時有音樂盒的音樂（自己寫的小曲子，用 WebAudio 現場合成，不用下載音檔）
import * as THREE from 'three';
import { TAU, clamp } from './kit.js?v=20261210a';
import { H } from './world.js?v=20261210a';

export const CAROUSEL_CAP = 8;
const DOCK = 20, RUN = 45, RAMP = 6, CYCLE = DOCK + RUN;   // 停靠秒數、轉動秒數、加速／減速秒數
const WMAX = .42;                                            // 最快角速度（弧度／秒）：外圈約 1.1 公尺／秒，大概 15 秒轉一圈
const PER = WMAX * (RUN - RAMP);                             // 每一趟轉的角度
const PAD_R = 5.0, WK_W = 1.8;                               // 平台半徑、木棧道寬
const DR = 3.75, DECK_Y = .42;                               // 轉盤半徑、轉盤地板高度
const RING = 2.65, BODY_Y = 1.32, BOB = .22;                 // 木馬繞的半徑、身體中心高度、上下起伏
const CEIL = 4.55;                                           // 頂棚下緣高度
const FONT = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";
export const CAROUSEL_SEATS = ['白色木馬', '金色鯉魚', '粉紅木馬', '紅白鯉魚', '天藍木馬', '橘色鯉魚', '紫色木馬', '黑白紅三色鯉魚'];

// 轉盤角度（只跟時間有關）：停靠 → 加速 → 等速 → 減速
export function carouselTimeline(sec) {
  const k = Math.floor(sec / CYCLE), tc = sec - k * CYCLE, base = (k * PER) % TAU;
  if (tc < DOCK) return { phase: 'dock', left: DOCK - tc, eta: 0, theta: base, w: 0 };
  const tr = tc - DOCK; let a, w;
  if (tr < RAMP) { a = WMAX * tr * tr / (2 * RAMP); w = WMAX * tr / RAMP; }
  else if (tr < RUN - RAMP) { a = WMAX * RAMP / 2 + WMAX * (tr - RAMP); w = WMAX; }
  else { const r = RUN - tr; a = PER - WMAX * r * r / (2 * RAMP); w = WMAX * r / RAMP; }
  return { phase: tr < RAMP ? 'up' : tr > RUN - RAMP ? 'down' : 'run', left: 0, eta: RUN - tr, theta: base + a, w };
}

export function createCarousel(W, opts = {}) {
  const { scene } = W, now = opts.now || (() => Date.now()), low = !!opts.low;
  const I = W.islands[opts.island || 'sport'], ang = (opts.angle ?? 251) * Math.PI / 180, edge = I.top(ang);
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x), UP = new THREE.Vector3(0, 1, 0);
  const a = I.pos.clone().addScaledVector(dir, edge - 1.1).setY(H);
  const pad = I.pos.clone().addScaledVector(dir, edge + (opts.out ?? 1.8) + PAD_R + .3).setY(H);
  const len = a.distanceTo(pad) - PAD_R - .3;

  // 漫遊時可以走：棧道＋平台上轉盤外圍的一圈走道（轉盤本身不能走上去，要按「上馬」）
  W.surfaces.push((x, z) => {
    const r = Math.hypot(x - pad.x, z - pad.z);
    if (r < PAD_R - .2 && r > DR + .35) return H;
    const dx = x - a.x, dz = z - a.z, u = dx * dir.x + dz * dir.z, v = dx * side.x + dz * side.z;
    return u > -.2 && u < len + .6 && Math.abs(v) < WK_W / 2 - .12 ? H : null;
  });

  // 🌙 夜間發光材質
  const NIGHT = [];
  const night = (m, max, color) => { if (color) m.emissive = new THREE.Color(color); m.emissiveIntensity = 0; NIGHT.push({ m, max }); return m; };
  const MATS = new Map();
  const M = (color, o = {}) => { const k = color + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness: .7, flatShading: true, ...o })); return MATS.get(k); };
  const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), sph: new THREE.SphereGeometry(1, 14, 10), cone: new THREE.ConeGeometry(1, 1, 8) };
  const shadow = (o) => { if (!low) { o.castShadow = true; o.receiveShadow = true; } return o; };
  function add(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const o = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return shadow(o);
  }
  const GOLD = '#f2b84b', RED = '#e2483d', CREAM = '#fff4dc', PINK = '#ff8fb3', SKY = '#7cc8f2';
  const goldM = M(GOLD, { metalness: .55, roughness: .35, flatShading: false });

  // ------------------------------------------------ 平台＋木棧道
  const base = new THREE.Group(); base.name = '旋轉木馬'; base.position.copy(pad); base.rotation.y = Math.atan2(side.x, side.z); scene.add(base);   // 本地 +x＝往外（dir），-x＝朝島
  const wood = M('#a07448'), woodD = M('#6e4b2c'), railM = M('#f6efe0'), railTop = M(RED);
  const PR = PAD_R + .3;
  { const deck = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, .3, 44), wood); deck.position.y = -.15; deck.receiveShadow = true; base.add(deck); }
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(PR, .07, 6, 52), woodD); rim.rotation.x = Math.PI / 2; rim.position.y = -.02; base.add(rim); }
  for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; add(base, GEO.cyl6, woodD, Math.cos(t) * (PR - .4), -1.6, Math.sin(t) * (PR - .4), .15, 3, .15); }
  // 欄杆：朝島（本地 -x）留出入口
  for (let i = 0; i < 40; i++) {
    const t = i / 40 * TAU, da = Math.atan2(Math.sin(t - Math.PI), Math.cos(t - Math.PI)); if (Math.abs(da) < .2) continue;
    add(base, GEO.box, railM, Math.cos(t) * (PR - .08), .4, Math.sin(t) * (PR - .08), .07, .8, .07);
  }
  { const g = new THREE.TorusGeometry(PR - .08, .045, 5, 60, TAU - .4); const tr = new THREE.Mesh(g, railTop); tr.rotation.x = Math.PI / 2; tr.rotation.z = Math.PI + .2; tr.position.y = .8; base.add(tr); }
  // 地上一圈彩色安全線（轉盤外面）
  { const ring = new THREE.Mesh(new THREE.RingGeometry(DR + .18, DR + .3, 48), M('#ffd23a')); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; base.add(ring); }
  { const wk = new THREE.Group(); wk.position.copy(a); wk.rotation.y = Math.atan2(dir.x, dir.z); scene.add(wk);
    const L = len + .3;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(WK_W, .2, L), wood); plank.position.set(0, -.112, L / 2); plank.receiveShadow = true; wk.add(plank);   // 比島面低 1.2 公分，重疊的地方不會閃爍
    for (let k = 0; k < Math.floor(L / .5); k++) { const z = k * .5 + .25; if (z < 1.2 || z > L - .3) continue; add(wk, GEO.box, woodD, 0, -.008, z, WK_W + .02, .02, .05); }
    for (let k = 1; k < L / 1.6; k++) for (const sx of [-1, 1]) add(wk, GEO.cyl6, woodD, sx * (WK_W / 2 - .1), -1.5, k * 1.6, .1, 3, .1);
    for (const sx of [-1, 1]) { add(wk, GEO.box, railM, sx * (WK_W / 2 - .05), .7, (L - 1.2) / 2 + 1.2, .06, .06, L - 1.2); for (let z = 1.2; z <= L + .01; z += .9) add(wk, GEO.box, railM, sx * (WK_W / 2 - .05), .35, z, .05, .7, .05); }
  }

  // ------------------------------------------------ 入口拱門：「🎠 鯉魚旋轉木馬」
  const arch = new THREE.Group(); arch.position.set(-PR + .25, 0, 0); arch.rotation.y = Math.PI / 2; base.add(arch);   // 面向島
  for (const s of [-1, 1]) { add(arch, GEO.cyl, M(PINK), s * 1.0, 1.25, 0, .09, 2.5, .09); add(arch, GEO.sph, goldM, s * 1.0, 2.58, 0, .15, .15, .15); }
  const archCv = document.createElement('canvas'); archCv.width = 512; archCv.height = 128;
  const archTex = new THREE.CanvasTexture(archCv); archTex.colorSpace = THREE.SRGBColorSpace;
  const paintArch = () => {
    const x = archCv.getContext('2d'); x.fillStyle = '#7b2d6b'; x.fillRect(0, 0, 512, 128);
    x.strokeStyle = GOLD; x.lineWidth = 10; x.strokeRect(6, 6, 500, 116);
    x.fillStyle = '#fff4dc'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 62px ${FONT}`; x.fillText('🎠 鯉魚旋轉木馬', 256, 68); archTex.needsUpdate = true;
  };
  paintArch(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintArch);
  const sign = add(arch, GEO.box, M('#7b2d6b'), 0, 2.28, 0, 2.3, .58, .1);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.24, .56), night(new THREE.MeshStandardMaterial({ map: archTex, emissiveMap: archTex, emissive: '#ffffff' }), .9, '#ffffff'));
  signFace.position.set(0, 2.28, -.056); signFace.rotation.y = Math.PI; arch.add(signFace);   // 拱門的 -z 面朝島
  const signBack = signFace.clone(); signBack.position.z = .056; signBack.rotation.y = 0; arch.add(signBack);

  // ------------------------------------------------ 轉盤（整座一起轉）
  const rot = new THREE.Group(); base.add(rot);
  // 底座：不轉的外圈（彩色裙邊）＋會轉的地板
  { const skirt = new THREE.Mesh(new THREE.CylinderGeometry(DR + .08, DR + .14, DECK_Y - .02, 32), M('#7b2d6b')); skirt.position.y = (DECK_Y - .02) / 2; shadow(skirt); base.add(skirt);
    for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; const b = add(base, GEO.sph, night(new THREE.MeshStandardMaterial({ color: '#ffe9a8' }), 1.6, '#ffd36b'), Math.cos(t) * (DR + .15), DECK_Y * .5, Math.sin(t) * (DR + .15), .05, .05, .05); b.castShadow = false; }
    { const st = add(base, GEO.box, M('#c9a26b'), -DR - .32, DECK_Y * .3, 0, .5, DECK_Y * .6, 1.3); st.castShadow = false; }   // 上下的小台階（朝島）
  }
  { const fl = new THREE.Mesh(new THREE.CylinderGeometry(DR, DR, .06, 40), M('#d9b383')); fl.position.y = DECK_Y - .03; fl.receiveShadow = true; rot.add(fl);
    // 地板上的放射狀木板線
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, l = add(rot, GEO.box, '#a77c50', Math.cos(t) * DR / 2, DECK_Y + .002, Math.sin(t) * DR / 2, DR, .01, .03); l.rotation.y = -t; l.castShadow = false; } }
  // 中柱：八角形，金框＋鏡面
  { const col = new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, CEIL - DECK_Y, 8), M('#4c2a5e')); col.position.y = (DECK_Y + CEIL) / 2; shadow(col); rot.add(col);
    const mir = night(new THREE.MeshStandardMaterial({ color: '#bfe6ff', metalness: .6, roughness: .15, flatShading: true }), .55, '#bfe6ff');
    for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * TAU, p = add(rot, GEO.box, mir, Math.cos(t) * .74, 2.45, Math.sin(t) * .74, .5, 2.3, .04); p.rotation.y = -t + Math.PI / 2; p.castShadow = false;
      const f = add(rot, GEO.box, goldM, Math.cos(t) * .75, 2.45, Math.sin(t) * .75, .58, 2.42, .02); f.rotation.y = -t + Math.PI / 2; f.castShadow = false; }
    add(rot, GEO.cyl, goldM, 0, DECK_Y + .1, 0, .92, .2, .92); add(rot, GEO.cyl, goldM, 0, CEIL - .1, 0, .92, .2, .92); }
  // 頂棚：天花板＋紅白條紋大傘＋荷葉邊＋燈泡＋頂上的金球和旗子
  { const ceil = new THREE.Mesh(new THREE.CylinderGeometry(DR + .35, DR + .35, .12, 32), M(CREAM)); ceil.position.y = CEIL; shadow(ceil); rot.add(ceil);
    const cone = new THREE.ConeGeometry(DR + .45, 1.7, 16, 1, true).toNonIndexed(), pos = cone.attributes.position, col = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(RED), c2 = new THREE.Color('#fffaf0');
    for (let f = 0; f < pos.count; f += 3) {
      const cx = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, cz = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
      const seg = Math.floor(((Math.atan2(cz, cx) + TAU) % TAU) / (TAU / 16)), c = seg % 2 ? c1 : c2;
      for (let k = 0; k < 3; k++) c.toArray(col, (f + k) * 3);
    }
    cone.setAttribute('color', new THREE.BufferAttribute(col, 3)); cone.computeVertexNormals();
    const roof = new THREE.Mesh(cone, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, flatShading: true, side: THREE.DoubleSide })); roof.position.y = CEIL + .06 + .85; shadow(roof); rot.add(roof);
    // 荷葉邊：一圈半圓小布片，紅金交錯
    const scal = new THREE.CircleGeometry(.36, 10, 0, Math.PI);
    for (let i = 0; i < 32; i++) { const t = (i + .5) / 32 * TAU, s = new THREE.Mesh(scal, M(i % 2 ? GOLD : RED, { side: THREE.DoubleSide })); s.position.set(Math.cos(t) * (DR + .46), CEIL + .06, Math.sin(t) * (DR + .46)); s.rotation.set(Math.PI, -t + Math.PI / 2, 0); rot.add(s); }
    add(rot, GEO.cyl, goldM, 0, CEIL + .06, 0, DR + .48, .1, DR + .48).castShadow = false;
    add(rot, GEO.sph, goldM, 0, CEIL + 1.82, 0, .24, .24, .24);
    add(rot, GEO.cyl, M('#f6efe0'), 0, CEIL + 2.3, 0, .03, 1, .03);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(.7, .38), M(PINK, { side: THREE.DoubleSide })); flag.position.set(.36, CEIL + 2.6, 0); rot.add(flag);
  }
  // 燈泡：頂棚邊緣一圈＋天花板內圈（晚上會亮、顏色跑馬）
  const bulbs = [];
  for (let i = 0; i < 36; i++) { const t = i / 36 * TAU; bulbs.push([Math.cos(t) * (DR + .46), CEIL - .02, Math.sin(t) * (DR + .46)]); }
  for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * TAU; bulbs.push([Math.cos(t) * 1.9, CEIL - .08, Math.sin(t) * 1.9]); }
  const bulbsI = new THREE.InstancedMesh(new THREE.SphereGeometry(.065, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0 }), bulbs.length);
  { const m4 = new THREE.Matrix4(), c = new THREE.Color('#ffe9a8'); bulbs.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); bulbsI.setMatrixAt(i, m4); bulbsI.setColorAt(i, c); }); }
  rot.add(bulbsI);
  const bulbCol = new THREE.Color();

  // ------------------------------------------------ 8 個座位：木馬、鯉魚交錯
  const sph = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = add(p, GEO.sph, mat, x, y, z, sx, sy, sz); o.rotation.set(rx, ry, rz); return o; };
  const bx = (p, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = add(p, GEO.box, mat, x, y, z, w, h, d); o.rotation.set(rx, ry, rz); return o; };
  function horse(body, mane, saddle) {
    const g = new THREE.Group(), B = M(body), MN = M(mane), SD = M(saddle), hoof = M('#3b2a22'), eye = M('#1a1a1a');
    sph(g, B, 0, 0, 0, .25, .27, .6);                                       // 身體（頭朝 +z）
    bx(g, B, .2, .56, .24, 0, .38, .42, -.38);                              // 脖子（往上抬）
    bx(g, B, .19, .2, .38, 0, .68, .6, .35);                                // 頭（往前往下）
    bx(g, M('#2b2b33'), .15, .12, .07, 0, .58, .78, .35);                   // 鼻子
    for (const s of [-1, 1]) { sph(g, eye, s * .1, .73, .6, .03, .04, .04); add(g, GEO.cone, B, s * .06, .86, .48, .04, .12, .04); }   // 眼睛、耳朵
    bx(g, MN, .06, .62, .13, 0, .46, .31, -.38);                            // 鬃毛
    for (const [sx, sz, rx] of [[-1, .34, -.65], [1, .34, -.3], [-1, -.36, .3], [1, -.36, .15]]) {   // 前腳抬起（奔跑的姿勢）、後腳
      const l = new THREE.Group(); l.position.set(sx * .13, -.12, sz); l.rotation.x = rx; g.add(l);
      bx(l, B, .09, .52, .1, 0, -.26, 0); bx(l, hoof, .1, .08, .11, 0, -.53, 0);
    }
    const tail = bx(g, MN, .08, .5, .1, 0, -.05, -.66, .5);  tail.castShadow = false;   // 尾巴
    bx(g, SD, .42, .05, .4, 0, .26, -.02);                                  // 鞍
    bx(g, M(GOLD), .44, .2, .03, 0, .15, -.02);                             // 鞍下的金色流蘇
    sph(g, SD, 0, .3, -.24, .2, .07, .06);                                   // 鞍後翹
    return g;
  }
  function koi(body, spot) {
    const g = new THREE.Group(), B = M(body), SP = M(spot), eye = M('#1a1a1a'), white = M('#ffffff');
    sph(g, B, 0, 0, .05, .28, .3, .66);                                      // 身體（頭朝 +z）
    for (const [x, y, z, s] of [[.12, .14, .3, .12], [-.1, .2, -.05, .14], [.08, .1, -.32, .1], [-.16, 0, .22, .09]]) sph(g, SP, x, y, z, s, s * .45, s * 1.2);   // 斑點
    for (const s of [-1, 1]) { sph(g, white, s * .17, .12, .52, .07, .07, .07); sph(g, eye, s * .2, .12, .56, .04, .04, .04); }   // 眼睛
    { const mouth = new THREE.Mesh(new THREE.TorusGeometry(.07, .03, 6, 12), M('#c23a2c')); mouth.position.set(0, .0, .7); g.add(mouth); }
    for (const s of [-1, 1]) bx(g, B, .03, .36, .3, s * .1, .05, -.75, .4, 0, s * .45);   // 尾鰭（V 字）
    bx(g, SP, .03, .26, .4, 0, .3, -.05, -.3);                               // 背鰭
    for (const s of [-1, 1]) bx(g, B, .2, .03, .14, s * .3, -.12, .25, 0, s * .4, s * -.4);   // 胸鰭
    bx(g, M('#2f7fd1'), .44, .05, .38, 0, .3, -.02);                         // 鞍
    bx(g, M(GOLD), .46, .18, .03, 0, .19, -.02);
    return g;
  }
  const RIDES = [
    () => horse('#fffaf2', '#f2b84b', '#e2483d'), () => koi('#ffd23a', '#ff8a3d'), () => horse(PINK, '#ffffff', '#7b2d6b'), () => koi('#fffaf2', '#ff4d3a'),
    () => horse(SKY, '#fff4dc', '#f2b84b'), () => koi('#ff9a3d', '#ffffff'), () => horse('#b58be8', '#ffd23a', '#2f7fd1'), () => koi('#fffaf2', '#2b2b33'),
  ];
  const seats = [];
  for (let i = 0; i < CAROUSEL_CAP; i++) {
    const phi = i / CAROUSEL_CAP * TAU, x = RING * Math.sin(phi), z = RING * Math.cos(phi);
    const holder = new THREE.Group(); holder.position.set(x, 0, z); holder.rotation.y = Math.atan2(Math.cos(phi), -Math.sin(phi)); rot.add(holder);   // 面向轉的方向
    add(holder, GEO.cyl, goldM, 0, (DECK_Y + CEIL) / 2, 0, .045, CEIL - DECK_Y, .045);   // 金色桿子
    for (const y of [DECK_Y + .05, CEIL - .05]) add(holder, GEO.cyl, goldM, 0, y, 0, .09, .1, .09);
    const ani = RIDES[i](); ani.position.y = BODY_Y; holder.add(ani);
    seats.push({ holder, ani, phi });
  }
  // 每個座位的上下起伏（只跟轉盤角度有關：停下來時就停在那個高度）
  const bobOf = (i, theta) => BOB * Math.sin(theta * 4 + i * Math.PI / 2);

  // ------------------------------------------------ 「點我上馬」大按鈕（飄在入口旁的售票機上方）
  const kiosk = new THREE.Group(); kiosk.position.set(-PR + 1.1, 0, 1.55); base.add(kiosk);
  const kCv = document.createElement('canvas'); kCv.width = 512; kCv.height = 176;
  const kTex = new THREE.CanvasTexture(kCv); kTex.colorSpace = THREE.SRGBColorSpace;
  const kTxt = { a: '🎠 點我上馬', b: '', c: '#2e9e3a' };
  const kPaint = () => {
    const x = kCv.getContext('2d'); x.clearRect(0, 0, 512, 176);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.roundRect(10, 14, 492, 156, 40); x.fill();
    x.fillStyle = kTxt.c; x.beginPath(); x.roundRect(6, 6, 496, 150, 40); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.stroke();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${kTxt.b ? 58 : 68}px ${FONT}`; x.fillText(kTxt.a, 256, kTxt.b ? 62 : 82);
    if (kTxt.b) { x.font = `800 34px ${FONT}`; x.fillText(kTxt.b, 256, 122); }
    kTex.needsUpdate = true;
  };
  kPaint(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(kPaint);
  add(kiosk, GEO.cyl, M('#f3f0e6'), 0, 1.2, 0, .06, 2.4, .06);
  add(kiosk, GEO.box, M('#7b2d6b'), 0, .55, 0, .7, .9, .45);
  const lampMat = new THREE.MeshStandardMaterial({ color: '#4caf50', emissive: '#4caf50', emissiveIntensity: .8 });
  add(kiosk, GEO.sph, lampMat, 0, 1.08, 0, .12, .12, .12);
  const kSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kTex, depthTest: false, fog: false })); kSp.renderOrder = 6; kSp.position.y = 2.2; kiosk.add(kSp);
  const kHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.1), new THREE.MeshBasicMaterial({ visible: false })); kHit.position.y = .5; kiosk.add(kHit);
  const kWorld = new THREE.Vector3();
  function kioskTick() {
    kSp.getWorldPosition(kWorld);
    const d = W.camera ? W.camera.position.distanceTo(kWorld) : 10, k = clamp(d / 10, 1, 4);
    kSp.scale.set(2.2 * k, .76 * k, 1); kSp.position.y = 3.0 + .3 * k + Math.sin(performance.now() / 400) * .05;
  }

  // ------------------------------------------------ 狀態
  let cur = carouselTimeline(now() / 1000), nightN = -1;
  function update(n = 0) {
    if (Math.abs(n - nightN) > .01) { nightN = n; for (const e of NIGHT) e.m.emissiveIntensity = e.max * n; bulbsI.material.emissiveIntensity = .2 + 1.4 * n; }
    cur = carouselTimeline(now() / 1000);
    rot.rotation.y = cur.theta;
    for (let i = 0; i < seats.length; i++) { const s = seats[i]; s.ani.position.y = BODY_Y + bobOf(i, cur.theta); s.ani.rotation.x = -Math.cos(cur.theta * 4 + i * Math.PI / 2) * .08 * (cur.w / WMAX); }
    const tt = performance.now() / 1000;
    for (let i = 0; i < bulbs.length; i++) { bulbCol.setHSL(n > .05 ? ((i / 12 - tt * .35) % 1 + 1) % 1 : .13, n > .05 ? .9 : .7, n > .05 ? .62 : .82); bulbsI.setColorAt(i, bulbCol); }
    bulbsI.instanceColor.needsUpdate = true;
    const c = cur.phase !== 'dock' ? '#e8473f' : cur.left < 5 ? '#ffc23a' : '#4caf50';
    if (lampMat.userData.c !== c) { lampMat.userData.c = c; lampMat.color.set(c); lampMat.emissive.set(c); }
    kioskTick();
  }
  update(0);

  // 座位的位置與方向：坐在鞍上，面向轉的方向
  const _q = new THREE.Quaternion();
  const SEAT_L = new THREE.Vector3(0, -.12, -.06);       // 人物原點（屁股下面一點）放在鞍上
  function seatPose(i) {
    const s = seats[((i % CAROUSEL_CAP) + CAROUSEL_CAP) % CAROUSEL_CAP]; s.ani.updateMatrixWorld(true);
    const pos = s.ani.localToWorld(SEAT_L.clone()); s.holder.getWorldQuaternion(_q);
    return { pos, q: _q.clone(), seat: i };
  }
  const hashSeat = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % CAROUSEL_CAP; };
  let seatFor = () => null;
  const seatOf = (id) => { const v = seatFor(id); return Number.isInteger(v) && v >= 0 && v < CAROUSEL_CAP ? v : hashSeat(id); };
  // 其他登入者：在轉盤上面、離地板有一點高度，就排進座位（網路位置有延遲，不然會飄在木馬外面）
  function riderSpot(p, id) {
    if (!p) return null;
    const r = Math.hypot(p.x - pad.x, p.z - pad.z);
    if (r > DR - .2 || r < 1.4 || (p.y ?? 0) < H + DECK_Y + .3) return null;
    return seatPose(seatOf(id));
  }
  const exitSpot = base.localToWorld(new THREE.Vector3(-DR - .8, 0, 0)).setY(H);
  const anchorV = new THREE.Vector3();
  const pickList = [];
  rot.traverse((o) => { if (o.isMesh) pickList.push(o); }); pickList.push(sign, signFace, signBack);
  return {
    root: base, cap: CAROUSEL_CAP, cycle: CYCLE, ride: RUN, dock: DOCK, pad, dir, side,
    seatNames: CAROUSEL_SEATS,
    station: { pos: pad.clone(), exit: exitSpot },
    update, seatPose, riderSpot, hashSeat, seatOf, setSeatFor: (f) => { seatFor = f; },
    docked: () => cur.phase === 'dock',
    boardOpen: () => cur.phase === 'dock' && cur.left > 3,
    status: () => ({ phase: cur.phase, docked: cur.phase === 'dock', left: Math.ceil(cur.left), eta: Math.ceil(cur.eta), w: cur.w }),
    speed: () => cur.w,
    anchor: () => anchorV.copy(pad).setY(H + 2.6),
    pick: (ray) => ray.intersectObjects(pickList, false).length > 0,
    kioskPick: (ray) => ray.intersectObjects([kSp, kHit], false).length > 0,
    setKiosk(a, b, c) { if (a === kTxt.a && b === kTxt.b && c === kTxt.c) return; kTxt.a = a; kTxt.b = b || ''; kTxt.c = c; kPaint(); },
    kioskPos: () => kiosk.getWorldPosition(new THREE.Vector3()),
    kioskShow: (v) => { kSp.visible = v; },
    avoid: [a.clone(), a.clone().addScaledVector(dir, 1.2)],
  };
}

// ------------------------------------------------------------------ 🎶 音樂盒：轉動時播放（原創的小圓舞曲，3/4 拍，用 WebAudio 現場合成）
// 曲子是為這座旋轉木馬寫的（不是任何現成的歌）。音量會依照離旋轉木馬的距離調整，坐在上面最大聲。
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// 旋律：每個是 [MIDI 音高, 拍數]；0 = 休止
const MEL = [
  [72, 1], [76, 1], [79, 1], [84, 2], [79, 1], [77, 1], [76, 1], [74, 1], [72, 3],
  [74, 1], [77, 1], [81, 1], [79, 2], [77, 1], [76, 1], [74, 1], [72, 1], [74, 3],
  [72, 1], [76, 1], [79, 1], [84, 2], [83, 1], [81, 1], [79, 1], [77, 1], [76, 2], [79, 1],
  [77, 1], [76, 1], [74, 1], [71, 1], [74, 1], [79, 1], [72, 3], [0, 3],
];
// 伴奏：每小節的根音（C、F、G、C…），用「蹦-恰-恰」
const BASS = [48, 48, 53, 53, 55, 55, 48, 48, 48, 48, 53, 53, 55, 55, 48, 48];
export function createOrgan() {
  let ctx = null, master = null, timer = 0, on = false, nextT = 0, mi = 0, beat = 0, vol = 0;
  const BEAT = .3;   // 一拍幾秒
  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); return ctx;
  }
  function tone(f, t, d, type, g) {
    const o = ctx.createOscillator(), e = ctx.createGain(); o.type = type; o.frequency.value = f;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .015); e.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(e); e.connect(master); o.start(t); o.stop(t + d + .05);
  }
  function schedule() {
    if (!ctx) return;
    while (nextT < ctx.currentTime + .4) {
      const [n, len] = MEL[mi];
      if (n) { tone(NOTE(n), nextT, len * BEAT * .95, 'triangle', .16); tone(NOTE(n + 12), nextT, len * BEAT * .5, 'sine', .05); }   // 音樂盒的叮叮聲：基音＋高八度
      // 伴奏跟著拍子走：每小節第 1 拍低音，第 2、3 拍和弦
      for (let b = 0; b < len; b++) {
        const t = nextT + b * BEAT, bar = Math.floor(beat / 3) % BASS.length, inBar = beat % 3, r = BASS[bar];
        if (inBar === 0) tone(NOTE(r), t, BEAT * .9, 'square', .035);
        else { tone(NOTE(r + 16), t, BEAT * .5, 'square', .018); tone(NOTE(r + 19), t, BEAT * .5, 'square', .018); }
        beat++;
      }
      nextT += len * BEAT; mi = (mi + 1) % MEL.length;
    }
  }
  return {
    unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    // v：0～1 音量（0 就停）
    set(v) {
      v = clamp(v || 0, 0, 1);
      if (v > 0 && !on) {
        const c = ensure(); if (!c) return; if (c.state === 'suspended') c.resume();
        on = true; nextT = c.currentTime + .05; mi = 0; beat = 0; schedule(); timer = setInterval(schedule, 120);
      }
      if (ctx && Math.abs(v - vol) > .01) { master.gain.setTargetAtTime(v * .9, ctx.currentTime, .25); vol = v; }
      if (v === 0 && on) { on = false; clearInterval(timer); }
    },
    playing: () => on,
  };
}
