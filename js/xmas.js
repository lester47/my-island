// 🎅 耶誕夜（12 月的晚上限定）：聖誕老公公駕著麋鹿雪橇從天上飛過（像海鳥飛過一樣，免費、不用操作），天上慢慢飄雪。
// 雪橇用「網路時間」排班：每 80 秒飛過一趟、一趟 34 秒，路線每趟換方向，所有裝置看到同一台雪橇在同一個位置。
import * as THREE from 'three';
import { TAU, clamp } from './kit.js?v=20261208f';

const CYCLE = 80, PASS = 34, ALT = 19;            // 每趟間隔、飛過的秒數、飛行高度（熱氣球 13 公尺，飛在它上面）
const SIZE = 2.4;                                 // 整組雪橇放大倍數（地上看得清楚）
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// 季節：台灣時間 12 月（網址加 ?xmas 強制打開，測試用）
export function xmasSeason(nowMs) {
  if (/[?&]xmas\b/.test(location.search)) return true;
  const d = new Date(nowMs + 8 * 3600e3); return d.getUTCMonth() === 11;
}

export function createXmas(W, opts = {}) {
  const now = opts.now || (() => Date.now()), low = !!opts.low;
  const root = new THREE.Group(); root.name = '耶誕夜'; root.visible = false; W.scene.add(root);
  const MATS = new Map();
  // 夜裡自己微微發亮（不然黑漆漆的天空看不到）：每個材質加一點同色的自發光
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .6, emissive: c, emissiveIntensity: .35, ...o })); return MATS.get(k); };
  const G = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 12, 9), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 10) };
  const add = (p, g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, typeof m === 'string' ? M(m) : m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };
  function stick(p, a, b, r, m) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b), d = e.clone().sub(s);
    const o = add(p, G.cyl, m, 0, 0, 0, r, d.length(), r); o.position.copy(s).lerp(e, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
  }
  const glow = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
  const GOLD = M('#f2c14e', { metalness: .6, roughness: .3 });

  // ------------------------------------------------ 雪橇＋聖誕老公公（往 +z 飛）
  const team = new THREE.Group(); team.scale.setScalar(SIZE); root.add(team);
  const sleigh = new THREE.Group(); team.add(sleigh);
  add(sleigh, G.box, '#c8202a', 0, .42, 0, .9, .38, 1.25);                         // 車身
  add(sleigh, G.box, '#c8202a', 0, .72, -.5, .9, .5, .3);                          // 高高的椅背
  add(sleigh, G.sph, '#c8202a', 0, .55, .62, .45, .28, .2);                        // 圓圓的車頭
  for (const y of [.62, .24]) add(sleigh, G.box, GOLD, 0, y, 0, .94, .05, 1.28);   // 金邊
  add(sleigh, G.box, GOLD, 0, .98, -.5, .94, .05, .34);
  for (const s of [-1, 1]) {                                                         // 金色滑板（前端捲起來）
    const pts = [[-.05, .9], [-.05, .02], [.6, .02], [.85, .2], [.82, .42], [.68, .44]].map(([z, y]) => new THREE.Vector3(s * .38, y, z - .1));
    pts.unshift(new THREE.Vector3(s * .38, .02, -.75));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .035, 6, false), GOLD); sleigh.add(tube);
    for (const z of [-.45, .35]) stick(sleigh, [s * .38, .03, z], [s * .32, .24, z], .025, GOLD);
  }
  // 禮物袋＋露出來的禮物
  add(sleigh, G.sph, '#7a4a2a', 0, .8, -.42, .28, .3, .24);
  add(sleigh, G.box, '#2f9e5a', .1, 1.05, -.42, .14, .14, .14); add(sleigh, G.box, '#f2c14e', -.1, 1.07, -.36, .12, .12, .12); add(sleigh, G.box, '#2f7fd1', 0, 1.12, -.5, .11, .11, .11);
  // 聖誕老公公（坐前座左邊，右邊空一個位子給買票的小朋友；外側那隻手揮）
  const santa = new THREE.Group(); santa.position.set(-.2, .58, .15); santa.scale.setScalar(.66); sleigh.add(santa);   // 縮小一點：跟坐在旁邊的小朋友比例比較像大人和小孩
  add(sleigh, G.box, '#2f9e5a', .22, .63, .12, .34, .04, .4);                          // 乘客座的綠色坐墊
  add(santa, G.sph, '#d62630', 0, .32, 0, .3, .32, .26);                           // 身體
  add(santa, G.box, '#1b1b1b', 0, .22, 0, .62, .07, .54); add(santa, G.box, GOLD, 0, .22, .27, .1, .08, .02);   // 腰帶
  add(santa, G.sph, '#ffd9b8', 0, .74, .02, .16, .16, .15);                        // 臉
  add(santa, G.sph, '#ffffff', 0, .64, .1, .17, .17, .12);                         // 白鬍子
  add(santa, G.sph, '#ff9a8a', 0, .74, .16, .04, .04, .04);                        // 紅鼻子
  for (const s of [-1, 1]) add(santa, G.sph, '#222', s * .06, .79, .14, .02, .025, .02);
  const hat = add(santa, G.cone, '#d62630', .03, 1.0, -.02, .16, .32, .16); hat.rotation.x = -.35;
  add(santa, G.cyl, '#ffffff', 0, .86, 0, .17, .06, .17); add(santa, G.sph, '#ffffff', .03, 1.15, -.09, .05, .05, .05);
  add(santa, G.sph, '#d62630', .2, .4, .16, .08, .2, .08).rotation.x = -.9;        // 拉韁繩的手
  const wave = new THREE.Group(); wave.position.set(-.25, .5, 0); santa.add(wave);  // 揮手的手（外側）
  add(wave, G.sph, '#d62630', 0, .16, 0, .08, .2, .08); add(wave, G.sph, '#ffffff', 0, .36, 0, .06, .06, .06);
  const lamp = add(sleigh, G.sph, glow('#ffd77a', 2.5), .42, .7, .62, .06, .06, .06);   // 車頭小燈

  // ------------------------------------------------ 麋鹿：兩排各兩隻，最前面是紅鼻子魯道夫
  const deer = [], legs = [];
  function reindeer(x, z, rudolph) {
    const g = new THREE.Group(); g.position.set(x, .38, z); team.add(g);
    const fur = M(rudolph ? '#8a5a34' : '#7a4e2c'), belly = M('#d9b48a');
    add(g, G.sph, fur, 0, .3, 0, .17, .16, .34);                                    // 身體
    add(g, G.sph, belly, 0, .22, .02, .13, .1, .26);
    stick(g, [0, .38, .24], [0, .6, .38], .07, fur);                                 // 脖子
    add(g, G.sph, fur, 0, .66, .44, .09, .09, .14);                                  // 頭
    add(g, G.sph, rudolph ? glow('#ff2a2a', 3) : M('#2a1a12'), 0, .64, .58, .04, .04, .04);   // 鼻子（魯道夫會發紅光）
    for (const s of [-1, 1]) {
      add(g, G.sph, '#111', s * .055, .7, .52, .015, .015, .015);
      stick(g, [s * .04, .74, .42], [s * .14, .92, .36], .012, '#e9d7b0');            // 鹿角
      stick(g, [s * .1, .85, .38], [s * .2, .9, .46], .01, '#e9d7b0'); stick(g, [s * .13, .9, .37], [s * .12, 1.0, .3], .01, '#e9d7b0');
      add(g, G.sph, fur, s * .07, .76, .4, .02, .05, .03);                            // 耳朵
    }
    add(g, G.box, '#c8202a', 0, .4, .12, .36, .05, .06);                             // 紅色背帶＋金鈴鐺
    add(g, G.sph, GOLD, 0, .34, .2, .035, .035, .035);
    for (const [lx, lz, ph] of [[-.08, .2, 0], [.08, .2, Math.PI], [-.08, -.2, Math.PI], [.08, -.2, 0]]) {   // 四條腿：奔跑擺動
      const pv = new THREE.Group(); pv.position.set(lx, .22, lz); g.add(pv);
      add(pv, G.cyl, fur, 0, -.13, 0, .025, .26, .025); add(pv, G.box, '#2a1a12', 0, -.27, .01, .035, .03, .05);
      legs.push({ pv, ph: ph + (z * 3) });
    }
    deer.push(g); return g;
  }
  reindeer(-.2, 1.55, false); reindeer(.2, 1.55, false); reindeer(-.2, 2.35, false); reindeer(.2, 2.35, false); reindeer(0, 3.15, true);
  // 韁繩：從雪橇拉到每一隻麋鹿
  for (const d of deer) stick(team, [d.position.x * .5, .75, .7], [d.position.x, .78, d.position.z - .1], .008, '#c8202a');
  // 夜裡的光暈（讓地上看得到：一團暖黃色的光跟著雪橇）
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(.35, 'rgba(255,215,120,.45)'); g.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .8 }));
  halo.scale.set(4.4, 4.4, 1); halo.position.set(0, .7, 1.4); team.add(halo);
  const nose = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#ff4040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  nose.scale.set(.7, .7, 1); nose.position.set(0, 1.02, 3.73); team.add(nose);

  // ------------------------------------------------ 金色亮粉尾巴
  const NTRAIL = low ? 70 : 140;
  const tPos = new Float32Array(NTRAIL * 3), tAge = new Float32Array(NTRAIL).fill(99), tCol = new Float32Array(NTRAIL * 3);
  const tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  const trail = new THREE.Points(tGeo, new THREE.PointsMaterial({ size: .5, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true }));
  trail.frustumCulled = false; root.add(trail);
  let tNext = 0; const tmpV = new THREE.Vector3(), sparkC = new THREE.Color();

  // ------------------------------------------------ 飄雪：鏡頭附近的一大團雪花慢慢落下
  const NSNOW = low ? 260 : 700, SR = 34, SH = 24;
  const sPos = new Float32Array(NSNOW * 3), sSpd = new Float32Array(NSNOW);
  for (let i = 0; i < NSNOW; i++) { sPos[i * 3] = (Math.random() * 2 - 1) * SR; sPos[i * 3 + 1] = Math.random() * SH; sPos[i * 3 + 2] = (Math.random() * 2 - 1) * SR; sSpd[i] = .6 + Math.random() * .7; }
  const snowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); return t; })();
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const snow = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: .34, map: snowTex, transparent: true, depthWrite: false, opacity: .85, fog: true, sizeAttenuation: true }));
  snow.frustumCulled = false; root.add(snow);

  // ------------------------------------------------ 路線：每趟從遠方飛進來，弧線飛過五座島上空，再飛到另一邊消失
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3();
  function route(k) {
    const r = Math.sin(k * 12.9898) * 43758.5453, f = r - Math.floor(r), a = f * TAU;     // 用趟數算出方向（大家一樣）
    const side = (Math.floor(f * 1000) % 2) ? 1 : -1, ca = Math.cos(a), sa = Math.sin(a);
    P0.set(ca * 95, ALT + 6, sa * 95); P3.set(-ca * 95, ALT + 4, -sa * 95);
    P1.set(ca * 30 - sa * 22 * side, ALT, sa * 30 + ca * 22 * side); P2.set(-ca * 30 + sa * 18 * side, ALT - 3, -sa * 30 - ca * 18 * side);
  }
  const bez = (u, out) => { const v = 1 - u; return out.set(0, 0, 0).addScaledVector(P0, v * v * v).addScaledVector(P1, 3 * v * v * u).addScaledVector(P2, 3 * v * u * u).addScaledVector(P3, u * u * u); };
  const cur = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
  let flying = false, routeK = -1, onShow = null;

  let showN = 0;
  function update(dt, n, camPos) {
    const season = xmasSeason(now());
    const want = season && n > .45;
    showN = clamp(showN + (want ? dt : -dt) * .8, 0, 1);                               // 天黑慢慢出現、天亮慢慢消失
    root.visible = showN > .01;
    if (!root.visible) { flying = false; return; }
    const tt = performance.now() / 1000;
    // 飄雪：跟著鏡頭，落到底再回到上面
    snow.material.opacity = .85 * showN;
    if (camPos) snow.position.set(Math.round(camPos.x / 4) * 4, Math.max(0, camPos.y - SH * .55), Math.round(camPos.z / 4) * 4);
    for (let i = 0; i < NSNOW; i++) {
      let y = sPos[i * 3 + 1] - sSpd[i] * dt; if (y < 0) y += SH;
      sPos[i * 3 + 1] = y; sPos[i * 3] += Math.sin(tt * .7 + i) * .15 * dt;
    }
    sGeo.attributes.position.needsUpdate = true;
    // 雪橇
    const sec = now() / 1000, k = Math.floor(sec / CYCLE), tc = sec - k * CYCLE;
    const fly = tc < PASS;
    if (fly && !flying && onShow) onShow();
    flying = fly; team.visible = fly;
    if (fly) {
      if (k !== routeK) { route(k); routeK = k; }
      const u = tc / PASS, e = u * .1 + ease(u) * .9;
      bez(e, cur); bez(Math.min(1, e + .01), ahead);
      cur.y += Math.sin(tt * 1.6) * .35;
      team.position.copy(cur);
      mtx.lookAt(ahead, cur, up); q.setFromRotationMatrix(mtx); team.quaternion.slerp(q, Math.min(1, dt * 4) || 1);   // 往前飛，轉彎時慢慢轉
      for (const l of legs) l.pv.rotation.x = Math.sin(tt * 9 + l.ph) * .7;          // 麋鹿在空中奔跑
      deer.forEach((d, i) => { d.position.y = .38 + Math.sin(tt * 9 + i) * .04; });
      wave.rotation.z = .4 - Math.sin(tt * 5) * .5;                                    // 聖誕老公公揮手
      lamp.material.emissiveIntensity = 1.5 + Math.sin(tt * 6) * .8;
      nose.material.opacity = .7 + Math.sin(tt * 4) * .3;
      // 亮粉：從雪橇後面一直撒
      if (tt > tNext) {
        tNext = tt + (low ? .06 : .03);
        let j = 0, oldest = -1; for (let i = 0; i < NTRAIL; i++) if (tAge[i] > oldest) { oldest = tAge[i]; j = i; }
        tmpV.set((Math.random() - .5) * .8, .2 + Math.random() * .5, -.9).multiplyScalar(SIZE).applyQuaternion(team.quaternion).add(team.position);
        tPos[j * 3] = tmpV.x; tPos[j * 3 + 1] = tmpV.y; tPos[j * 3 + 2] = tmpV.z; tAge[j] = 0;
      }
    }
    for (let i = 0; i < NTRAIL; i++) {
      tAge[i] += dt; const life = 2.4, a = clamp(1 - tAge[i] / life, 0, 1);
      tPos[i * 3 + 1] -= dt * .5;
      sparkC.setHSL(.11 + (i % 5) * .02, 1, .55 + (i % 3) * .1).multiplyScalar(a * showN);
      tCol[i * 3] = sparkC.r; tCol[i * 3 + 1] = sparkC.g; tCol[i * 3 + 2] = sparkC.b;
    }
    tGeo.attributes.position.needsUpdate = true; tGeo.attributes.color.needsUpdate = true;
  }
  const pickBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 4.4), new THREE.MeshBasicMaterial({ visible: false })); pickBox.position.set(0, .7, 1.5); team.add(pickBox);
  // 🎫 乘客座（聖誕老公公右邊）：給 main.js 放自己的人偶、鏡頭
  const seatL = new THREE.Vector3(.2, .52, .1), _q = new THREE.Quaternion();
  function seatPose() { team.updateMatrixWorld(); const pos = team.localToWorld(seatL.clone()); team.getWorldQuaternion(_q); return { pos, q: _q.clone(), up: false }; }
  const passLeft = () => { const sec = now() / 1000, tc = sec - Math.floor(sec / CYCLE) * CYCLE; return tc < PASS ? PASS - tc : -1; };
  return {
    root, update, seatPose, price: 30, pass: PASS, cycle: CYCLE,
    night: () => showN > .5,
    passElapsed: () => { const l = passLeft(); return l < 0 ? -1 : PASS - l; },
    flying: () => flying && root.visible,
    pick: (ray) => root.visible && team.visible && ray.intersectObject(pickBox, false).length > 0,
    pos: () => team.position,
    onShow: (f) => { onShow = f; },
    status: () => { const sec = now() / 1000, tc = sec - Math.floor(sec / CYCLE) * CYCLE; return tc < PASS ? { flying: true, left: Math.ceil(PASS - tc), next: Math.ceil(CYCLE - tc) } : { flying: false, next: Math.ceil(CYCLE - tc) }; },
    season: () => xmasSeason(now()),
  };
}
