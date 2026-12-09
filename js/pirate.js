// 🏴‍☠️ 鯉魚海盜船：服務台島北邊海上的大平台，兩座 A 字鋼架吊著一艘彩繪海盜船，前後大擺盪。
// 跟雲霄飛車一樣：時程用「網路時間」排班（所有裝置看到同一艘船在同一個角度），停靠時才能上下船；
// 12 個座位（6 排 × 每排 2 位），乘客面向船的中間坐；船頭、船尾那兩排盪得最高。
import * as THREE from 'three';
import { TAU, clamp } from './kit.js?v=20261209a';
import { H } from './world.js?v=20261209a';

export const PIRATE_CAP = 12;
const DOCK = 25, SWING = 40;                  // 停靠秒數、一趟擺盪秒數
const RAMP = 12;                              // 起擺、減速各幾秒（中間 16 秒是大擺盪）
const PERIOD = 4.6;                           // 來回一次幾秒（像真的鐘擺：吊臂約 5 公尺）
const AMP = 55 * Math.PI / 180;               // 最大擺動角度
const CYCLE = DOCK + SWING;
const PY = 6.3;                               // 轉軸高度（平台上方）
const L2 = 4.25, W0 = 1.32;                   // 船身半長、半寬
const ROW_X = [-3.0, -1.95, -.85, .85, 1.95, 3.0];   // 6 排座位的位置（船頭在 -x）
const ROW_F = [-4.27, -4.62, -4.88, -4.88, -4.62, -4.27];   // 每排的地板高度（往兩端一階一階升高）
const SEAT_Z = .43;
const FONT = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";
const smooth = (t) => t * t * (3 - 2 * t);

// 船身的形狀（以轉軸為原點）：中間寬、兩端收窄翹高
const hullW = (x) => W0 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / L2, 2.2)), .55);
const hullBot = (x) => -5.6 + .62 * Math.pow(Math.abs(x) / L2, 2);
const hullTop = (x) => -4.08 + 1.15 * Math.pow(Math.abs(x) / L2, 2.4);

// 擺盪角度：起擺 → 大擺盪 → 減速停下（一趟結束剛好回到 0 度）
export function piratePose(tr) {
  if (tr <= 0 || tr >= SWING) return 0;
  const env = smooth(clamp(tr / RAMP, 0, 1)) * smooth(clamp((SWING - tr) / RAMP, 0, 1));
  return AMP * env * Math.sin(tr * TAU / PERIOD);
}

export function createPirateShip(W, opts = {}) {
  const now = opts.now || (() => Date.now()), low = !!opts.low;
  const island = W.islands.center;
  const base = new THREE.Group(); base.name = '擺盪海盜船';
  const CZ = island.pos.z - island.top(-Math.PI / 2) - 7.3;           // 平台中心：服務台島北邊外海（兩座橋中間最寬的地方）
  base.position.set(island.pos.x, H, CZ); W.scene.add(base);
  const pivot = new THREE.Group(); pivot.position.y = PY; base.add(pivot);

  // 🌙 夜間發光材質（不用真的光源，手機也跑得動）
  const NIGHT = [];
  const night = (m, max, color) => { if (color) m.emissive = new THREE.Color(color); m.emissiveIntensity = 0; NIGHT.push({ m, max }); return m; };
  const MATS = new Map();
  const M = (color, o = {}) => { const k = color + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness: .7, ...o })); return MATS.get(k); };
  const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), sph: new THREE.SphereGeometry(1, 14, 10) };
  const shadow = (o) => { if (!low) { o.castShadow = true; o.receiveShadow = true; } return o; };
  function add(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const o = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return shadow(o);
  }
  const box = (p, w, h, d, m, x, y, z) => add(p, GEO.box, m, x, y, z, w, h, d);
  function beam(parent, a, b, r, m, geo = GEO.cyl) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b), d = e.clone().sub(s);
    const o = add(parent, geo, m, 0, 0, 0, r, d.length(), r);
    o.position.copy(s).lerp(e, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
  }
  // 木紋貼圖：一條一條的木板
  function plankTex(c1, c2, n = 8, seam = '#3a2414') {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d');
    for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c1 : c2; x.fillRect(0, i * 256 / n, 256, 256 / n); x.fillStyle = seam; x.fillRect(0, i * 256 / n, 256, 2); x.fillRect(((i * 97) % 200) + 20, i * 256 / n, 2, 256 / n); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const TEAL = '#1d5b66', NAVY = '#1b2f4a', GOLD = '#f2b84b', RED = '#b3261e', CREAM = '#fff1cf';
  const goldM = M(GOLD, { metalness: .55, roughness: .35 }), steelM = M(TEAL, { metalness: .35, roughness: .45 });

  // ------------------------------------------------ 平台（木棧台、柱子、欄杆）＋連回島的棧道
  const PX = 4.9, PZ = 3.0;                    // 平台半寬（x）、半深（z）
  const deckTex = plankTex('#b07a4c', '#a36f43', 10); deckTex.repeat.set(4, 3);
  const deck = box(base, PX * 2, .26, PZ * 2, new THREE.MeshStandardMaterial({ map: deckTex, roughness: .85 }), 0, -.13, 0);
  deck.castShadow = false;
  box(base, PX * 2 + .1, .1, PZ * 2 + .1, '#6e4528', 0, -.3, 0);                 // 平台邊框
  for (const x of [-PX + .2, -PX / 2, 0, PX / 2, PX - .2]) for (const z of [-PZ + .2, PZ - .2]) add(base, GEO.cyl6, '#5a3a22', x, -1.3, z, .16, 2.2, .16);   // 插進海裡的木樁
  // 平台中間的「擺盪區」：深藍色地板＋金色安全線（看起來比較像遊樂設施）
  box(base, 8.6, .02, 3.2, NAVY, 0, .01, -.3);
  for (const z of [-1.9, 1.3]) box(base, 8.6, .025, .08, GOLD, 0, .02, z);
  // 欄杆：平台外圍一圈（靠島那一邊中間留棧道出入口）；擺盪區前面一道矮圍欄，中間是上船閘門
  const railM = M('#f6efe0'), railTopM = M(RED);
  function rail(x1, z1, x2, z2, h = .9) {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 1.1));
    for (let i = 0; i <= n; i++) add(base, GEO.box, railM, x1 + (x2 - x1) * i / n, h / 2, z1 + (z2 - z1) * i / n, .09, h, .09);
    beam(base, [x1, h, z1], [x2, h, z2], .05, railTopM); beam(base, [x1, h * .5, z1], [x2, h * .5, z2], .03, railM);
  }
  rail(-PX + .05, -PZ + .05, PX - .05, -PZ + .05); rail(-PX + .05, -PZ + .05, -PX + .05, PZ - .05); rail(PX - .05, -PZ + .05, PX - .05, PZ - .05);
  rail(-PX + .05, PZ - .05, -.8, PZ - .05); rail(.8, PZ - .05, PX - .05, PZ - .05);
  rail(-4.6, 1.95, -.7, 1.95, .75); rail(.7, 1.95, 4.6, 1.95, .75);
  // 棧道：平台出入口 → 服務台島
  const WLEN = (island.pos.z - island.top(-Math.PI / 2) - CZ) - PZ + 1.2;   // 從平台接到島邊，再伸進島裡一點
  const wTex = plankTex('#b58553', '#a7774a', 6); wTex.repeat.set(1, 4);
  box(base, 1.5, .2, WLEN, new THREE.MeshStandardMaterial({ map: wTex, roughness: .85 }), 0, -.1, PZ + WLEN / 2 - .1);
  for (let z = PZ + .9; z < PZ + WLEN - 1.4; z += 1.6) for (const x of [-.7, .7]) add(base, GEO.cyl6, '#5a3a22', x, -1.2, z, .12, 2.2, .12);
  for (const s of [-1, 1]) { const z1 = PZ, z2 = PZ + WLEN - 1.4; const n = Math.round((z2 - z1) / 1.1); for (let i = 0; i <= n; i++) add(base, GEO.box, railM, s * .74, .42, z1 + (z2 - z1) * i / n, .08, .84, .08); beam(base, [s * .74, .84, z1], [s * .74, .84, z2], .045, railTopM); }
  // 漫遊時可以走：棧道＋平台上靠島那一條觀賞走道（擺盪區不能走進去）
  W.surfaces.push((x, z) => {
    const dx = x - base.position.x, dz = z - base.position.z;
    if (Math.abs(dx) < .68 && dz >= PZ - .2 && dz < PZ + WLEN) return H;
    if (Math.abs(dx) < PX - .25 && dz > 2.1 && dz < PZ - .15) return H;
    return null;
  });

  // ------------------------------------------------ 兩座 A 字鋼架＋轉軸
  const AZ = 1.95, LEGX = 3.9;
  for (const z of [-AZ, AZ]) {
    for (const s of [-1, 1]) {
      beam(base, [s * LEGX, 0, z], [s * .28, PY, z], .2, steelM);                 // 主腳
      add(base, GEO.cyl, goldM, s * LEGX, .12, z, .36, .24, .36);                 // 腳座
      add(base, GEO.box, M('#2b2f36'), s * LEGX, .04, z, .9, .08, .9);
      for (const k of [.3, .55, .8]) { const y = PY * k, x = s * (LEGX + (.28 - LEGX) * k); add(base, GEO.cyl, goldM, x, y, z, .23, .07, .23); }   // 金色環帶
    }
    beam(base, [-LEGX * .62, PY * .38, z], [LEGX * .62, PY * .38, z], .1, steelM);   // 橫樑
    beam(base, [-LEGX * .62, PY * .38, z], [0, PY * .78, z], .07, steelM); beam(base, [LEGX * .62, PY * .38, z], [0, PY * .78, z], .07, steelM);   // 斜撐
    add(base, GEO.box, goldM, 0, PY, z, .7, .62, .5);                             // 軸承座
    add(base, GEO.sph, M(RED, { metalness: .3, roughness: .4 }), 0, PY + .42, z, .26, .26, .26);
  }
  beam(base, [0, PY, -AZ - .3], [0, PY, AZ + .3], .17, goldM);                    // 轉軸
  for (const z of [-AZ - .32, AZ + .32]) { const cap = add(base, GEO.cyl, M(RED), 0, PY, z, .3, .12, .3); cap.rotation.x = Math.PI / 2; }

  // ------------------------------------------------ 吊臂（跟著船一起擺）
  const AZA = 1.38, HZ = 1.17;
  for (const z of [-AZA, AZA]) {
    const zh = Math.sign(z) * HZ;
    beam(pivot, [0, 0, z], [-1.9, hullTop(-1.9) + .05, zh], .085, goldM);
    beam(pivot, [0, 0, z], [1.9, hullTop(1.9) + .05, zh], .085, goldM);
    beam(pivot, [0, 0, z], [0, hullTop(0) + .05, zh], .1, goldM);
    beam(pivot, [-1.25, -2.75, z * .97], [1.25, -2.75, z * .97], .05, goldM);     // 橫拉桿
    add(pivot, GEO.cyl, M(RED), 0, 0, z, .24, .2, .24).rotation.x = Math.PI / 2;  // 吊臂上方的輪轂
  }

  // ------------------------------------------------ 船身：自己算的曲面，用頂點顏色畫出木板、金邊、紅色腰帶
  function hullGeometry(scaleW, dy, inner) {
    const NX = 36, NS = 18, pos = [], col = [], idx = [];
    const cBrown = [new THREE.Color('#5d3520'), new THREE.Color('#6b3e26')], cGold = new THREE.Color(GOLD), cRed = new THREE.Color(RED), cTeal = new THREE.Color('#14505a'), cWood = new THREE.Color('#9b6a42'), cWood2 = new THREE.Color('#8a5c38');
    for (let i = 0; i <= NX; i++) {
      const x = -L2 + 2 * L2 * i / NX, w = Math.max(.1, hullW(x)) * scaleW, b = hullBot(x) + dy, t = hullTop(x) + (inner ? -.04 : 0);
      for (let j = 0; j <= NS; j++) {
        const th = (j / NS * 2 - 1) * Math.PI / 2, z = w * Math.sin(th), y = b + (t - b) * (1 - Math.cos(th));
        pos.push(x, y, z);
        const h = (y - b) / (t - b);
        let c;
        if (inner) c = Math.floor(h * 7) % 2 ? cWood : cWood2;
        else if (h > .955) c = cGold; else if (h > .78) c = cRed; else if (h > .72) c = cGold; else if (h > .6) c = cTeal; else c = cBrown[Math.floor(h * 9) % 2];
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; if (inner) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hullM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(hullGeometry(1, 0, false), hullM); shadow(hull); pivot.add(hull);
  const hullIn = new THREE.Mesh(hullGeometry(.93, .06, true), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); pivot.add(hullIn);
  // 船緣：金色扶手（沿著船邊的曲線）
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 24; i++) { const x = -L2 + .08 + (2 * L2 - .16) * i / 24; pts.push(new THREE.Vector3(x, hullTop(x) + .03, s * Math.max(.1, hullW(x)))); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .07, 8, false), goldM); pivot.add(shadow(tube));
  }
  // 船頭、船尾的封板
  for (const s of [-1, 1]) { const x = s * (L2 - .03); add(pivot, GEO.box, M('#5d3520'), x, (hullBot(x) + hullTop(x)) / 2, 0, .08, hullTop(x) - hullBot(x) + .1, .3); }
  // 圓盾：兩邊各一排，紅金藍輪流（掛在紅色腰帶上）
  const shieldCols = [GOLD, '#2a7fb8', '#e9e2cf', '#2a7fb8'];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const x = -2.55 + k * .85, w = hullW(x), b = hullBot(x), t = hullTop(x), h = .86, th = Math.acos(1 - h);
      const y = b + (t - b) * h, z = s * w * Math.sin(th) + s * .03;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = s > 0 ? 0 : Math.PI; g.rotation.x = s * .12; pivot.add(g);
      const d = add(g, GEO.cyl, M(shieldCols[k % 4], { metalness: .25, roughness: .45 }), 0, 0, 0, .22, .05, .22); d.rotation.x = Math.PI / 2;
      const rim = add(g, new THREE.TorusGeometry(.22, .03, 6, 18), goldM, 0, 0, .02); rim.rotation.set(0, 0, 0);
      add(g, GEO.sph, goldM, 0, 0, .04, .06, .06, .04);
    }
    // 炮門：圓盾下面一排黑色小圓窗，金框
    for (let k = 0; k < 5; k++) {
      const x = -2.1 + k * 1.05, w = hullW(x), b = hullBot(x), t = hullTop(x), h = .47, th = Math.acos(1 - h);
      const y = b + (t - b) * h, z = s * w * Math.sin(th) + s * .02;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = s > 0 ? 0 : Math.PI; g.rotation.x = s * .5; pivot.add(g);
      add(g, GEO.cyl, M('#16120e'), 0, 0, 0, .11, .03, .11).rotation.x = Math.PI / 2;
      add(g, new THREE.TorusGeometry(.115, .022, 6, 14), goldM, 0, 0, .01);
    }
  }
  // 🐟 船頭雕像：金色鯉魚往前躍（鯉魚市集的海盜船）
  {
    const g = new THREE.Group(); g.position.set(-L2 - .05, hullTop(-L2) - .35, 0); g.rotation.z = -.55; pivot.add(g);
    const fishM = M('#f4a52a', { metalness: .55, roughness: .3 });
    add(g, GEO.sph, fishM, -.35, 0, 0, .55, .3, .26);                             // 身體
    add(g, GEO.sph, M('#ffffff', { roughness: .4 }), -.62, -.04, 0, .26, .2, .22);   // 白色魚頭
    add(g, GEO.sph, M(RED), -.3, .17, 0, .3, .1, .16);                            // 紅斑
    for (const s of [-1, 1]) { add(g, GEO.sph, M('#111'), -.75, .04, s * .15, .05, .05, .05); beam(g, [-.82, -.08, s * .1], [-1.05, -.22, s * .22], .012, fishM); }
    const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.lineTo(.42, .28); tail.lineTo(.3, 0); tail.lineTo(.42, -.28); tail.closePath();
    const tm = new THREE.Mesh(new THREE.ShapeGeometry(tail), M(GOLD, { metalness: .5, roughness: .35, side: THREE.DoubleSide })); tm.position.set(.12, 0, 0); g.add(tm);
    const fin = new THREE.Mesh(new THREE.ShapeGeometry(tail), M(RED, { side: THREE.DoubleSide })); fin.position.set(-.35, .22, 0); fin.scale.set(.6, .6, .6); fin.rotation.z = 1.9; g.add(fin);
  }
  // 船尾：雕花尾樓板（有亮燈的小窗）＋船尾燈
  const winM = night(new THREE.MeshStandardMaterial({ color: '#ffd77a' }), 2.2, '#ffc04a');
  {
    const x = L2 - .12, t = hullTop(L2);
    box(pivot, .14, 1.0, 1.0, M('#5d3520'), x, t + .25, 0);
    box(pivot, .16, .1, 1.08, goldM, x, t + .78, 0); box(pivot, .16, .1, 1.08, goldM, x, t - .22, 0);
    for (const z of [-.28, 0, .28]) { box(pivot, .17, .3, .18, winM, x + .01, t + .32, z); box(pivot, .18, .04, .22, goldM, x + .01, t + .5, z); }
    add(pivot, GEO.sph, goldM, x, t + .92, 0, .12, .12, .12);
    beam(pivot, [x - .1, t + .7, 0], [x + .55, t + 1.3, 0], .03, M('#2b2f36'));
    const lantern = add(pivot, GEO.cyl6, night(new THREE.MeshStandardMaterial({ color: '#ffcf5a' }), 3, '#ffb020'), x + .55, t + 1.12, 0, .12, .26, .12);
    lantern.userData.lamp = true;
  }
  // 桅杆＋帆＋海盜旗（在船中間、兩排吊臂之間）
  {
    const mastM = M('#6b4024');
    beam(pivot, [0, hullBot(0) + .3, 0], [0, -.75, 0], .08, mastM);
    add(pivot, GEO.cyl, mastM, 0, -1.55, 0, .26, .12, .26);                       // 瞭望台
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; add(pivot, GEO.box, mastM, Math.cos(a) * .25, -1.43, Math.sin(a) * .25, .03, .2, .03); }
    beam(pivot, [0, -2.0, -1.0], [0, -2.0, 1.0], .035, mastM); beam(pivot, [0, -3.3, -1.05], [0, -3.3, 1.05], .035, mastM);   // 帆桁
    // 帆：微微鼓起的曲面，紅白條紋＋金色鯉魚圖案
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d');
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#fff4dc' : '#c8322a'; x.fillRect(0, i * 256 / 6, 256, 256 / 6); }
    x.fillStyle = '#f2b84b'; x.beginPath(); x.ellipse(118, 128, 58, 30, -.25, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(168, 112); x.lineTo(214, 84); x.lineTo(200, 128); x.lineTo(214, 170); x.closePath(); x.fill();
    x.fillStyle = '#1b2f4a'; x.beginPath(); x.arc(80, 120, 6, 0, TAU); x.fill();
    const sTex = new THREE.CanvasTexture(cv); sTex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.PlaneGeometry(1.9, 1.2, 8, 4), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / .95; sp.setZ(i, .22 * (1 - u * u)); }
    sg.computeVertexNormals();
    const sail = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: sTex, side: THREE.DoubleSide, roughness: .85 }));
    sail.position.set(.02, -2.65, 0); sail.rotation.y = Math.PI / 2; pivot.add(sail);
  }
  // 海盜旗（黑底、笑咪咪的骷髏戴眼罩）會飄
  const flagCv = document.createElement('canvas'); flagCv.width = 192; flagCv.height = 128;
  { const x = flagCv.getContext('2d'); x.fillStyle = '#16181d'; x.fillRect(0, 0, 192, 128); x.strokeStyle = '#f6efe0'; x.lineWidth = 10; x.lineCap = 'round';
    x.beginPath(); x.moveTo(60, 98); x.lineTo(132, 112); x.moveTo(132, 98); x.lineTo(60, 112); x.stroke();
    x.fillStyle = '#f6efe0'; x.beginPath(); x.arc(96, 56, 30, 0, TAU); x.fill(); x.fillRect(80, 74, 32, 18);
    x.fillStyle = '#16181d'; x.beginPath(); x.arc(108, 52, 7, 0, TAU); x.fill(); x.fillRect(74, 44, 20, 14); x.fillRect(66, 40, 60, 4);
    x.lineWidth = 4; x.strokeStyle = '#16181d'; x.beginPath(); x.arc(96, 66, 12, .2, Math.PI - .2); x.stroke(); }
  const fTex = new THREE.CanvasTexture(flagCv); fTex.colorSpace = THREE.SRGBColorSpace;
  const flagG = new THREE.PlaneGeometry(.95, .62, 10, 1); flagG.translate(.475, 0, 0);
  const flag = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ map: fTex, side: THREE.DoubleSide, roughness: .9 }));
  flag.position.set(0, -1.05, 0); flag.rotation.y = Math.PI / 2; pivot.add(flag);
  const flagBase = Float32Array.from(flagG.attributes.position.array);

  // ------------------------------------------------ 船艙：一階一階的地板、長椅、扶手
  const benchM = M(RED, { roughness: .55 }), cushM = M('#e8473f', { roughness: .5 }), floorTex = plankTex('#a7754b', '#966843', 6), floorM = new THREE.MeshStandardMaterial({ map: floorTex, roughness: .85 });
  const tiers = [[-1.42, 1.42, -4.88], [1.42, 2.48, -4.62], [-2.48, -1.42, -4.62], [2.48, 3.55, -4.27], [-3.55, -2.48, -4.27]];
  const floorHalf = (x, y) => { const w = hullW(x) * .93, b = hullBot(x) + .06, t = hullTop(x); const f = clamp((y - b) / (t - b), 0, 1); return w * Math.sin(Math.acos(1 - f)) - .04; };
  for (const [x1, x2, y] of tiers) {
    const xm = (x1 + x2) / 2, zh = Math.min(floorHalf(x1, y), floorHalf(x2, y));
    box(pivot, x2 - x1, .1, zh * 2, floorM, xm, y - .05, 0);
    box(pivot, x2 - x1, .55, zh * 2 * .96, M('#6b4024'), xm, y - .38, 0);
  }
  ROW_X.forEach((rx, r) => {
    const s = Math.sign(rx), f = ROW_F[r], bx = rx + s * .2, zh = floorHalf(rx + s * .3, f + .45) - .02;
    box(pivot, .42, .12, zh * 2, cushM, bx, f + .42, 0);                          // 坐墊
    box(pivot, .36, .42, zh * 2 * .95, benchM, bx, f + .2, 0);                     // 椅座
    box(pivot, .1, .55, zh * 2, benchM, bx + s * .22, f + .72, 0);                // 椅背
    box(pivot, .12, .06, zh * 2 + .02, goldM, bx + s * .22, f + 1.02, 0);
    beam(pivot, [rx - s * .32, f + .66, -zh + .05], [rx - s * .32, f + .66, zh - .05], .035, goldM);   // 安全扶手
    for (const z of [-zh + .08, zh - .08]) beam(pivot, [rx - s * .32, f + .66, z], [bx, f + .45, z], .03, goldM);
  });

  // ------------------------------------------------ 夜間燈：船緣、吊臂上一串彩色小燈（會跑馬）
  const bulbs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const x = -L2 + .35 + (2 * L2 - .7) * i / 17; bulbs.push([x, hullTop(x) + .12, s * Math.max(.1, hullW(x))]); }
  for (const z of [-AZA, AZA]) for (const xe of [-1.9, 0, 1.9]) for (let i = 1; i <= 5; i++) { const k = i / 6, ye = hullTop(xe) + .05; bulbs.push([xe * k, ye * k, z + (Math.sign(z) * HZ - z) * k]); }
  const bulbM = new THREE.MeshBasicMaterial({ color: '#ffffff' });                // 不受光：小燈自己的顏色（白天暖黃、天黑跑馬換色）
  const bulbsI = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 6, 4), bulbM, bulbs.length);
  { const m4 = new THREE.Matrix4(); bulbs.forEach((p, i) => { bulbsI.setMatrixAt(i, m4.makeTranslation(...p)); bulbsI.setColorAt(i, new THREE.Color('#ffd27a')); }); }
  pivot.add(bulbsI);
  const frameBulbs = [];
  for (const z of [-AZ, AZ]) for (const s of [-1, 1]) for (let i = 1; i <= 8; i++) { const k = i / 9; frameBulbs.push([s * (LEGX + (.28 - LEGX) * k) + s * .02, PY * k, z + Math.sign(z) * .21]); }
  const fBulbsI = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 4), bulbM, frameBulbs.length);
  { const m4 = new THREE.Matrix4(); frameBulbs.forEach((p, i) => { fBulbsI.setMatrixAt(i, m4.makeTranslation(...p)); fBulbsI.setColorAt(i, new THREE.Color('#ffd27a')); }); }
  base.add(fBulbsI);
  const bulbCol = new THREE.Color();

  // ------------------------------------------------ 入口拱門招牌（棧道接到平台的地方）
  const archCv = document.createElement('canvas'); archCv.width = 512; archCv.height = 128;
  function paintArch() {
    const x = archCv.getContext('2d'); x.clearRect(0, 0, 512, 128);
    x.fillStyle = NAVY; x.beginPath(); x.roundRect(4, 4, 504, 120, 30); x.fill(); x.lineWidth = 8; x.strokeStyle = GOLD; x.stroke();
    x.fillStyle = '#fff1cf'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 64px ${FONT}`; x.fillText('🏴‍☠️ 鯉魚海盜船', 256, 66); archTex.needsUpdate = true;
  }
  const archTex = new THREE.CanvasTexture(archCv); archTex.colorSpace = THREE.SRGBColorSpace;
  const arch = new THREE.Group(); arch.position.set(0, 0, PZ - .05); base.add(arch);
  for (const s of [-1, 1]) { add(arch, GEO.cyl, M(RED), s * .95, 1.25, 0, .09, 2.5, .09); add(arch, GEO.sph, goldM, s * .95, 2.55, 0, .14, .14, .14); }
  const sign = box(arch, 2.3, .58, .1, M(NAVY), 0, 2.25, 0);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.24, .56), night(new THREE.MeshStandardMaterial({ map: archTex, emissiveMap: archTex, emissive: '#ffffff' }), .9, '#ffffff'));
  signFace.position.set(0, 2.25, .056); arch.add(signFace);
  const signBack = signFace.clone(); signBack.position.z = -.056; signBack.rotation.y = Math.PI; arch.add(signBack);
  paintArch(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintArch);

  // ------------------------------------------------ 「點我上船」大按鈕（跟雲霄飛車一樣：飄在售票機上方）
  const kiosk = new THREE.Group(); kiosk.position.set(2.0, 0, 2.5); base.add(kiosk);
  const kCv = document.createElement('canvas'); kCv.width = 512; kCv.height = 176;
  const kTex = new THREE.CanvasTexture(kCv); kTex.colorSpace = THREE.SRGBColorSpace;
  const kTxt = { a: '🏴‍☠️ 點我上船', b: '', c: '#2e9e3a' };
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
  add(kiosk, GEO.box, M(NAVY), 0, .55, 0, .7, .9, .45);
  const kFace = new THREE.Mesh(new THREE.PlaneGeometry(.6, .2), night(new THREE.MeshStandardMaterial({ map: kTex, emissiveMap: kTex, emissive: '#ffffff', emissiveIntensity: .25 }), 1, '#ffffff'));
  kFace.position.set(0, .75, .23); kiosk.add(kFace);
  const kBtn = add(kiosk, GEO.cyl, night(new THREE.MeshStandardMaterial({ color: '#ffd23a' }), 1.5, '#ffd23a'), 0, .45, .25, .11, .06, .11); kBtn.rotation.x = Math.PI / 2;
  const lampMat = new THREE.MeshStandardMaterial({ color: '#4caf50', emissive: '#4caf50', emissiveIntensity: .8 });
  const lamp = add(kiosk, GEO.sph, lampMat, 0, 1.08, 0, .12, .12, .12);
  const kSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kTex, depthTest: false, fog: false })); kSp.renderOrder = 6; kSp.position.y = 2.2; kiosk.add(kSp);
  const kHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.1), new THREE.MeshBasicMaterial({ visible: false })); kHit.position.y = .5; kiosk.add(kHit);
  const kWorld = new THREE.Vector3();
  function kioskTick() {
    kSp.getWorldPosition(kWorld);
    const d = W.camera ? W.camera.position.distanceTo(kWorld) : 10, k = clamp(d / 10, 1, 4);
    kSp.scale.set(2.2 * k, .76 * k, 1); kSp.position.y = 3.0 + .3 * k + Math.sin(performance.now() / 400) * .05;
  }

  // ------------------------------------------------ 狀態
  let cur = { phase: 'dock', left: DOCK, eta: 0, tr: 0, a: 0, w: 0 }, nightN = -1;
  function timeline(sec) {
    const tc = ((sec % CYCLE) + CYCLE) % CYCLE;
    if (tc < DOCK) return { phase: 'dock', left: DOCK - tc, eta: 0, tr: 0, a: 0, w: 0 };
    const tr = tc - DOCK, a = piratePose(tr), w = (piratePose(tr + .02) - piratePose(tr - .02)) / .04;
    return { phase: tr < RAMP ? 'up' : tr > SWING - RAMP ? 'down' : 'swing', left: 0, eta: SWING - tr, tr, a, w };
  }
  const flagPos = flagG.attributes.position;
  function update(n = 0) {
    if (Math.abs(n - nightN) > .01) {
      nightN = n;
      for (const e of NIGHT) e.m.emissiveIntensity = e.max * n;
    }
    const tt = performance.now() / 1000;
    if (n > .05) {   // 小燈跑馬：顏色一顆一顆往前推
      for (let i = 0; i < bulbs.length; i++) { bulbCol.setHSL(((i / 12 - tt * .4) % 1 + 1) % 1, .9, .62); bulbsI.setColorAt(i, bulbCol); }
      for (let i = 0; i < frameBulbs.length; i++) { bulbCol.setHSL(((i / 8 + tt * .25) % 1 + 1) % 1, .9, .6); fBulbsI.setColorAt(i, bulbCol); }
      bulbsI.instanceColor.needsUpdate = true; fBulbsI.instanceColor.needsUpdate = true;
    }
    for (let i = 0; i < flagPos.count; i++) { const x0 = flagBase[i * 3]; flagPos.setZ(i, Math.sin(tt * 5 + x0 * 6) * .07 * x0); }
    flagPos.needsUpdate = true;
    cur = timeline(now() / 1000);
    pivot.rotation.z = cur.a;
    const c = cur.phase !== 'dock' ? '#e8473f' : cur.left < 6 ? '#ffc23a' : '#4caf50';
    if (lamp.userData.c !== c) { lamp.userData.c = c; lampMat.color.set(c); lampMat.emissive.set(c); }
    kioskTick();
  }
  update(0);

  // 座位：第 i 位 → 第 floor(i/2) 排；單數靠島（+z）、雙數靠海（-z）；乘客面向船的中間
  const _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  function seatPose(i) {
    const r = Math.floor(i / 2) % 6, rx = ROW_X[r], s = Math.sign(rx), z = (i % 2 ? 1 : -1) * SEAT_Z;
    pivot.updateMatrixWorld();
    const pos = pivot.localToWorld(new THREE.Vector3(rx + s * .1, ROW_F[r] + .2, z));
    pivot.getWorldQuaternion(_q);
    _qy.setFromAxisAngle(Y, -s * Math.PI / 2);                                    // 車廂的「前面」是 +z：轉成面向船中間
    return { pos, q: _q.clone().multiply(_qy), row: r, up: thrill() };
  }
  const hashSeat = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % PIRATE_CAP; };
  let seatFor = () => null;
  const seatOf = (id) => { const v = seatFor(id); return Number.isInteger(v) && v >= 0 && v < PIRATE_CAP ? v : hashSeat(id); };
  const center = () => base.position;
  function riderSpot(p, id) {
    if (!p) return null;
    const i = seatOf(id), sp = seatPose(i);
    const d = Math.hypot(p.x - sp.pos.x, p.z - sp.pos.z), dy = Math.abs((p.y ?? 0) - sp.pos.y);
    let near;
    if (cur.phase === 'dock') near = d < .5 && dy < .5;
    else near = Math.abs(p.x - base.position.x) < 7 && Math.abs(p.z - base.position.z) < 2 && (p.y ?? 0) > H + .3;   // 擺盪中：網路位置落後，在船附近半空中就排進座位
    return near ? { ...sp, seat: i } : null;
  }
  function thrill() { return cur.phase !== 'dock' && Math.abs(cur.a) > AMP * .55; }
  const exitSpot = base.localToWorld(new THREE.Vector3(0, 0, 2.55));
  const landSpot = base.localToWorld(new THREE.Vector3(0, 0, PZ + WLEN - 1.6));
  const anchorV = new THREE.Vector3();
  const pickList = [hull, hullIn, sign, signFace];
  return {
    root: base, cap: PIRATE_CAP, cycle: CYCLE, ride: SWING, dock: DOCK, rows: 6,
    station: { pos: base.position.clone(), exit: exitSpot, land: landSpot, u: new THREE.Vector3(0, 0, 1) },
    update, seatPose, riderSpot, hashSeat, seatOf, setSeatFor: (f) => { seatFor = f; },
    docked: () => cur.phase === 'dock',
    boardOpen: () => cur.phase === 'dock' && cur.left > 3,
    thrill,
    angle: () => cur.a,
    speed: () => Math.abs(cur.w) * 5,                                             // 船身中間的速度（公尺／秒）
    status: () => ({ phase: cur.phase, docked: cur.phase === 'dock', left: Math.ceil(cur.left), eta: Math.ceil(cur.eta), a: cur.a }),
    anchor: () => anchorV.copy(base.position).setY(H + 2.4),
    pick: (ray) => ray.intersectObjects(pickList, false).length > 0,
    kioskPick: (ray) => ray.intersectObjects([kSp, kHit], false).length > 0,
    setKiosk(a, b, c) { if (a === kTxt.a && b === kTxt.b && c === kTxt.c) return; kTxt.a = a; kTxt.b = b || ''; kTxt.c = c; kPaint(); },
    kioskPos: () => kiosk.getWorldPosition(new THREE.Vector3()),
    kioskShow: (v) => { kSp.visible = v; },
    entryAngle: -Math.PI / 2,
  };
}
