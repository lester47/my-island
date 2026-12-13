// 👕 服飾店、💃 閃身步、🐾 寵物：
// - 配件（皇冠、蝴蝶結、墨鏡、兔耳朵、披風、花圈）：掛在人物身上（人物座標：腳底 0、頭中心 1.16）
// - 閃身步：雙腳輪流往外踢、身體左右滑、手臂擺動，跳 4 秒
// - 寵物：小狗、小兔、小雞，走在主人旁邊，走路時一跳一跳
import * as THREE from 'three';
import { TAU } from './kit.js?v=20261213a';
import { H } from './world.js?v=20261213a';

const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, flatShading: true, ...o });
const part = (g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
const G = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(.5, 12, 8), cone: new THREE.ConeGeometry(.5, 1, 8), cyl: new THREE.CylinderGeometry(.5, .5, 1, 10), tor: new THREE.TorusGeometry(.5, .12, 6, 16) };

// ------------------------------------------------ 配件
export const ACCS = {
  crown: { name: '皇冠', icon: '👑', price: 20 },
  bow: { name: '蝴蝶結', icon: '🎀', price: 10 },
  shades: { name: '墨鏡', icon: '🕶️', price: 15 },
  bunny: { name: '兔耳朵', icon: '🐰', price: 15 },
  cape: { name: '披風', icon: '🦸', price: 25 },
  flower: { name: '花圈', icon: '🌸', price: 10 },
};
export function makeAcc(kind) {
  const g = new THREE.Group(); g.userData.kind = kind;
  if (kind === 'crown') {
    const gold = m('#f2c230', { metalness: .4, roughness: .35 });
    part(g, G.cyl, gold, 0, 1.43, 0, .42, .1, .42);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; part(g, G.cone, gold, Math.cos(a) * .17, 1.53, Math.sin(a) * .17, .1, .16, .1); }
    part(g, G.sph, m('#e4532c'), 0, 1.44, .21, .07, .07, .05);
  } else if (kind === 'bow') {
    const pink = m('#ff6fa5');
    part(g, G.cone, pink, -.1, 1.42, -.05, .16, .16, .1, 0, 0, Math.PI / 2); part(g, G.cone, pink, .1, 1.42, -.05, .16, .16, .1, 0, 0, -Math.PI / 2); part(g, G.sph, pink, 0, 1.42, -.05, .07, .07, .07);
    g.position.set(.12, 0, 0);
  } else if (kind === 'shades') {
    const blk = m('#1a1a1a', { roughness: .3, metalness: .3 });
    part(g, G.box, blk, -.09, 1.19, .24, .13, .08, .02); part(g, G.box, blk, .09, 1.19, .24, .13, .08, .02); part(g, G.box, blk, 0, 1.21, .24, .32, .02, .02);
  } else if (kind === 'bunny') {
    const w = m('#ffffff'), p = m('#ffb3c7');
    for (const s of [-1, 1]) { part(g, G.sph, w, s * .1, 1.56, 0, .1, .34, .06, 0, 0, s * -.15); part(g, G.sph, p, s * .1, 1.56, .025, .05, .24, .02, 0, 0, s * -.15); }
  } else if (kind === 'cape') {
    const red = m('#d23b3b', { side: THREE.DoubleSide });
    const c = part(g, new THREE.PlaneGeometry(.44, .55), red, 0, .66, -.24, 1, 1, 1, .12); c.userData.cape = true;
    part(g, G.box, m('#f2c230'), 0, .93, -.2, .3, .04, .04);
  } else if (kind === 'flower') {
    const cols = ['#ff6fa5', '#ffd23a', '#ffffff', '#ff8a3d', '#b07cff'];
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; part(g, G.sph, m(cols[k % cols.length]), Math.cos(a) * .2, 1.36, Math.sin(a) * .2, .09, .07, .09); }
  }
  return g;
}

// ------------------------------------------------ 寵物
export const PETS = {
  dog: { name: '小狗', icon: '🐶' },
  bunny: { name: '小兔', icon: '🐰' },
  chick: { name: '小雞', icon: '🐥' },
};
export function makePet(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  let tail = null;
  if (kind === 'dog') {
    const fur = m('#c98a4a'), dark = m('#6b4423'), w = m('#fff3e0');
    part(body, G.sph, fur, 0, .2, 0, .26, .22, .4);
    part(body, G.sph, fur, 0, .36, .2, .24, .22, .22); part(body, G.sph, w, 0, .32, .3, .12, .09, .1); part(body, G.sph, m('#1a1a1a'), 0, .35, .36, .05, .04, .04);
    for (const s of [-1, 1]) { part(body, G.sph, dark, s * .1, .45, .17, .07, .14, .05, 0, 0, s * .4); part(body, G.sph, m('#1a1a1a'), s * .06, .4, .3, .03, .04, .02); }
    for (const [x, z] of [[-.08, .12], [.08, .12], [-.08, -.12], [.08, -.12]]) part(body, G.cyl, fur, x, .07, z, .06, .14, .06);
    tail = part(body, G.cone, fur, 0, .28, -.2, .05, .16, .05, -.8);
  } else if (kind === 'bunny') {
    const w = m('#f7f3ee'), p = m('#ffb3c7');
    part(body, G.sph, w, 0, .16, 0, .26, .24, .32);
    part(body, G.sph, w, 0, .3, .14, .2, .19, .19);
    for (const s of [-1, 1]) { part(body, G.sph, w, s * .05, .46, .12, .05, .18, .04, 0, 0, s * .15); part(body, G.sph, p, s * .05, .46, .135, .025, .12, .01, 0, 0, s * .15); part(body, G.sph, m('#1a1a1a'), s * .06, .33, .23, .03, .03, .02); }
    tail = part(body, G.sph, w, 0, .2, -.16, .1, .1, .1);
  } else {
    const y = m('#ffd23a'), o = m('#ff8a2a');
    part(body, G.sph, y, 0, .14, 0, .24, .24, .26);
    part(body, G.sph, y, 0, .3, .05, .18, .18, .18);
    part(body, G.cone, o, 0, .29, .16, .06, .08, .06, Math.PI / 2);
    for (const s of [-1, 1]) { part(body, G.sph, m('#1a1a1a'), s * .05, .33, .12, .025, .03, .02); part(body, G.sph, y, s * .12, .16, -.02, .05, .12, .14, 0, 0, s * .4); part(body, G.cyl, o, s * .05, .03, 0, .02, .06, .02); }
    tail = part(body, G.cone, y, 0, .2, -.13, .06, .1, .06, -1.2);
  }
  g.scale.setScalar(1.1);
  return { g, body, tail, pos: new THREE.Vector3(), yaw: 0, hop: 0 };
}
// 寵物跟著主人：走在主人左後方，主人在走就跟著一跳一跳
export function stepPet(pet, owner, ownerYaw, t, dt, groundAt) {
  const side = ownerYaw + Math.PI * .75, want = new THREE.Vector3(owner.x + Math.sin(side) * .75, owner.y, owner.z + Math.cos(side) * .75);
  if (!pet.ready) { pet.pos.copy(want); pet.ready = true; }
  const d = want.clone().sub(pet.pos); d.y = 0; const dist = d.length();
  if (dist > 8) { pet.pos.copy(want); }                               // 太遠（例如主人坐船、瞬間移動）直接跳過去
  else if (dist > .12) { const sp = Math.min(dist, dt * Math.max(2.5, dist * 3.2)); pet.pos.addScaledVector(d.normalize(), sp); pet.yaw = Math.atan2(d.x, d.z); }
  const gy = groundAt ? groundAt(pet.pos.x, pet.pos.z) : null;
  pet.pos.y = gy != null ? gy : owner.y;
  const moving = dist > .2;
  pet.hop = moving ? Math.abs(Math.sin(t * 11)) * .1 : Math.max(0, pet.hop - dt);
  pet.g.position.set(pet.pos.x, pet.pos.y + pet.hop, pet.pos.z);
  let dy = pet.yaw - pet.g.rotation.y; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; pet.g.rotation.y += dy * Math.min(1, dt * 8);
  if (pet.tail) pet.tail.rotation.z = Math.sin(t * (moving ? 14 : 6)) * .5;
}

// ------------------------------------------------ 💃 跳舞：每支舞 4 秒（閃身步以外的舞是願望「可以有更多舞」加的）
export const DANCE_SEC = 4;
// 舞的種類：key 是送到 market/fx 的舞步代號開頭（例如 "w:abc123"）；舊版網頁看不懂代號，會跳閃身步
export const DANCES = {
  s: { icon: '🕺', name: '閃身步', tip: '腳往外踢、身體左右滑' },
  w: { icon: '🙌', name: '揮手舞', tip: '雙手舉高左右揮' },
  r: { icon: '🤖', name: '機器人舞', tip: '手臂一格一格動' },
  t: { icon: '🌀', name: '轉圈圈', tip: '張開雙手轉兩圈' },
  j: { icon: '⭐', name: '開合跳', tip: '跳起來手腳張開' },
  c: { icon: '🐔', name: '小雞舞', tip: '手肘拍拍像翅膀、蹲低搖屁股' },
  // 以下是願望「希望新增更多角色動作」加的（舊版網頁看不懂，會跳閃身步）
  a: { icon: '🫡', name: '敬禮', tip: '站好、右手舉到額頭' },
  b: { icon: '🙇', name: '鞠躬', tip: '彎腰說謝謝' },
  h: { icon: '🐰', name: '兔子跳', tip: '縮起腳一直跳跳跳' },
  d: { icon: '🧘', name: '坐下休息', tip: '坐在地上、手放膝蓋' },
  g: { icon: '👋', name: '揮手打招呼', tip: '右手舉高左右揮' },
  l: { icon: '🛌', name: '躺下', tip: '往後躺在地上看天空' },
  f: { icon: '🤸', name: '後空翻', tip: '蹲下、跳起來往後翻一圈' },
  // 第 3 批
  p: { icon: '👏', name: '拍手', tip: '雙手在胸前拍拍拍' },
  e: { icon: '🙆', name: '伸懶腰', tip: '雙手往上伸、踮腳尖' },
  o: { icon: '🔄', name: '前滾翻', tip: '蹲下、往前翻一圈再站起來' },
  // 第 4 批
  q: { icon: '🧎', name: '蹲下', tip: '蹲低、雙手往前平衡，再站起來' },
  m: { icon: '🐛', name: '爬行', tip: '趴在地上，手腳輪流往前爬' },
  x: { icon: '💫', name: '空中旋轉', tip: '蹲下、跳高高在空中轉一圈' },
  v: { icon: '🏆', name: '勝利姿勢', tip: '握拳跳兩下，最後一手舉高' },
  // 第 5 批
  y: { icon: '🧗', name: '攀爬', tip: '抓著看不見的繩梯往上爬，最後跳下來' },
};
export const danceKind = (key) => { const m = /^([a-z]):/.exec(String(key || '')); return m && DANCES[m[1]] ? m[1] : 's'; };
export function poseDance(P, k, kind = 's') {
  const L0 = P.legs[0].rotation, L1 = P.legs[1].rotation, A0 = P.arms[0].rotation, A1 = P.arms[1].rotation;
  if (kind === 'w') {   // 🙌 揮手舞：雙手舉高，跟著拍子左右揮，膝蓋一彈一彈
    const s = Math.sin(k * 6);
    L0.set(-.15 - Math.abs(s) * .2, 0, 0); L1.set(-.15 - Math.abs(s) * .2, 0, 0);
    A0.set(Math.PI * .92, 0, -.25 + s * .45); A1.set(Math.PI * .92, 0, .25 + s * .45);
    return { slide: s * .06, bounce: Math.abs(Math.sin(k * 12)) * .04, twist: s * .15 };
  }
  if (kind === 'r') {   // 🤖 機器人舞：每半拍換一個姿勢，動作一格一格
    const step = Math.floor(k * 4) % 4, poses = [[-1.57, 0, 0, -.3], [0, -1.57, .3, 0], [-1.57, -1.57, 0, 0], [-.4, -.4, .9, -.9]];
    const [a, b, za, zb] = poses[step];
    A0.set(a, 0, .1 + za); A1.set(b, 0, -.1 + zb); L0.set(step === 1 ? -.35 : 0, 0, 0); L1.set(step === 3 ? -.35 : 0, 0, 0);
    return { slide: 0, bounce: 0, twist: [0, .5, 0, -.5][step] };
  }
  if (kind === 't') {   // 🌀 轉圈圈：張開雙手，4 秒轉兩圈，最後停回原本的方向
    const e = Math.min(1, k / DANCE_SEC), turn = (e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2) * Math.PI * 4;
    A0.set(0, 0, -1.45); A1.set(0, 0, 1.45); L0.set(Math.sin(k * 10) * .25, 0, 0); L1.set(-Math.sin(k * 10) * .25, 0, 0);
    return { slide: 0, bounce: Math.abs(Math.sin(k * 10)) * .03, twist: turn };
  }
  if (kind === 'j') {   // ⭐ 開合跳：跳起來手腳張開，落地合起來
    const s = Math.max(0, Math.sin(k * 7));
    L0.set(0, 0, -s * .4); L1.set(0, 0, s * .4); A0.set(0, 0, -.2 - s * 2.6); A1.set(0, 0, .2 + s * 2.6);
    return { slide: 0, bounce: s * .28, twist: 0 };
  }
  if (kind === 'c') {   // 🐔 小雞舞：手肘往外拍拍像翅膀，蹲低左右搖
    const s = Math.sin(k * 14), sway = Math.sin(k * 5);
    A0.set(-.3, 0, -.9 - s * .45); A1.set(-.3, 0, .9 + s * .45); L0.set(-.5, 0, -.15); L1.set(-.5, 0, .15);
    return { slide: sway * .08, bounce: -.08 + Math.abs(s) * .02, twist: sway * .3 };
  }
  // 回傳的 tilt：身體往前彎（鞠躬用），players.js 會轉回來
  if (kind === 'a') {   // 🫡 敬禮：立正，右手舉到額頭，最後半秒放下
    const up = k < DANCE_SEC - .5 ? Math.min(1, k * 3) : Math.max(0, (DANCE_SEC - k) * 2);
    L0.set(0, 0, 0); L1.set(0, 0, 0); A0.set(-up * 2.4, 0, up * .8); A1.set(0, 0, 0);
    return { slide: 0, bounce: 0, twist: 0 };
  }
  if (kind === 'b') {   // 🙇 鞠躬：慢慢彎腰、停一下、再站直
    const e = Math.min(1, k / DANCE_SEC), bow = Math.sin(Math.min(1, e * 1.25) * Math.PI) * .75;
    L0.set(0, 0, 0); L1.set(0, 0, 0); A0.set(-bow * .3, 0, -.05); A1.set(-bow * .3, 0, .05);
    return { slide: 0, bounce: 0, twist: 0, tilt: bow };
  }
  if (kind === 'h') {   // 🐰 兔子跳：縮腳跳起來，雙手放在頭上當耳朵
    const s = Math.abs(Math.sin(k * 6));
    L0.set(-.3 - s * .6, 0, 0); L1.set(-.3 - s * .6, 0, 0); A0.set(Math.PI * .95, 0, .15); A1.set(Math.PI * .95, 0, -.15);
    return { slide: 0, bounce: s * .32, twist: 0 };
  }
  if (kind === 'd') {   // 🧘 坐下休息：坐在地上，腳往前伸，手放膝蓋，輕輕晃
    const sw = Math.sin(k * 2) * .06;
    L0.set(-Math.PI / 2 + .1, 0, 0); L1.set(-Math.PI / 2 + .1, 0, 0); A0.set(-.9, 0, 0); A1.set(-.9, 0, 0);
    return { slide: 0, bounce: -.2, twist: sw };
  }
  // 回傳的 fwd：人物往前（負的往後）挪多少（人物本身的大小），翻筋斗時繞著腰轉用
  if (kind === 'g') {   // 👋 揮手打招呼：右手舉高、手掌左右揮，左手自然垂下
    const s = Math.sin(k * 9), up = Math.min(1, k * 4) * (k < DANCE_SEC - .4 ? 1 : Math.max(0, (DANCE_SEC - k) / .4));
    L0.set(0, 0, 0); L1.set(0, 0, 0); A0.set(-up * 2.7, 0, up * (.35 + s * .45)); A1.set(0, 0, -.08);
    return { slide: 0, bounce: 0, twist: s * .05 };
  }
  if (kind === 'l') {   // 🛌 躺下：慢慢往後躺平，雙手枕在頭後面看天空，最後坐起來
    const e = Math.min(1, k / .7) * Math.min(1, Math.max(0, (DANCE_SEC - k) / .7)), lie = e * e * (3 - 2 * e);
    L0.set(-lie * .15, 0, 0); L1.set(-lie * .05 + Math.sin(k * 2) * .05 * lie, 0, 0); A0.set(lie * 2.8, 0, -lie * .5); A1.set(lie * 2.8, 0, lie * .5);
    return { slide: 0, bounce: lie * .1, twist: 0, tilt: -lie * Math.PI / 2 };
  }
  if (kind === 'f') {   // 🤸 後空翻：蹲下準備 → 跳起來往後翻一整圈 → 落地雙手舉高
    const C = .5;                                                     // 繞著腰（人物大小的 0.5 高）轉
    if (k < .7) { const c = Math.sin(k / .7 * Math.PI / 2); L0.set(-c * .9, 0, 0); L1.set(-c * .9, 0, 0); A0.set(c * .9, 0, 0); A1.set(c * .9, 0, 0); return { slide: 0, bounce: -c * .12, twist: 0 }; }
    if (k < 1.9) {
      const e = (k - .7) / 1.2, th = -(e * e * (3 - 2 * e)) * Math.PI * 2, tuck = Math.sin(e * Math.PI);
      L0.set(-tuck * 1.6, 0, 0); L1.set(-tuck * 1.6, 0, 0); A0.set(-tuck * 1.2, 0, -.2); A1.set(-tuck * 1.2, 0, .2);
      return { slide: 0, bounce: Math.sin(e * Math.PI) * .75 + C * (1 - Math.cos(th)) * .66, twist: 0, tilt: th, fwd: -C * Math.sin(th) };
    }
    const r = Math.min(1, (k - 1.9) / .3), ta = k < DANCE_SEC - .5 ? r : Math.max(0, (DANCE_SEC - k) * 2);
    L0.set(-(1 - r) * .5, 0, 0); L1.set(-(1 - r) * .5, 0, 0); A0.set(-ta * 2.9, 0, -ta * .3); A1.set(-ta * 2.9, 0, ta * .3);   // 落地：雙手舉高「噠啦！」
    return { slide: 0, bounce: -(1 - r) * .1, twist: 0 };
  }
  if (kind === 'p') {   // 👏 拍手：雙手伸到胸前，一開一合拍拍拍，膝蓋跟著拍子彈
    const s = Math.abs(Math.sin(k * 8)), up = Math.min(1, k * 4) * (k < DANCE_SEC - .4 ? 1 : Math.max(0, (DANCE_SEC - k) / .4));
    L0.set(-Math.abs(Math.sin(k * 4)) * .15, 0, 0); L1.set(-Math.abs(Math.sin(k * 4)) * .15, 0, 0);
    A0.set(-up * 1.35, 0, up * (.55 - s * .55)); A1.set(-up * 1.35, 0, -up * (.55 - s * .55));
    return { slide: 0, bounce: Math.abs(Math.sin(k * 4)) * .03, twist: 0 };
  }
  if (kind === 'e') {   // 🙆 伸懶腰：雙手慢慢往上伸、踮腳尖，左右彎一下，最後放下
    const up = Math.min(1, k / .8) * Math.min(1, Math.max(0, (DANCE_SEC - k) / .6)), u = up * up * (3 - 2 * up), lean = Math.sin(Math.max(0, k - .8) * 1.6) * .25 * u;
    L0.set(0, 0, 0); L1.set(0, 0, 0); A0.set(u * 2.85, 0, -u * .3); A1.set(u * 2.85, 0, u * .3);
    return { slide: lean * .2, bounce: u * .06, twist: lean };
  }
  if (kind === 'o') {   // 🔄 前滾翻：蹲下 → 縮成一團往前翻一整圈 → 站起來雙手打開
    const C = .55;                                                    // 縮成一團，繞著身體中間轉
    if (k < .6) { const c = Math.sin(k / .6 * Math.PI / 2); L0.set(-c * 1.1, 0, 0); L1.set(-c * 1.1, 0, 0); A0.set(-c * 1.2, 0, 0); A1.set(-c * 1.2, 0, 0); return { slide: 0, bounce: -c * .15, twist: 0, tilt: c * .3 }; }
    if (k < 2.2) {
      const e = (k - .6) / 1.6, th = .3 + (e * e * (3 - 2 * e)) * (Math.PI * 2 - .3), tuck = Math.min(1, Math.sin(e * Math.PI) * 1.5);
      L0.set(-1.1 - tuck * .6, 0, 0); L1.set(-1.1 - tuck * .6, 0, 0); A0.set(-1.2 - tuck * .4, 0, -.15); A1.set(-1.2 - tuck * .4, 0, .15);
      return { slide: 0, bounce: -.15 * (1 - e) + C * (1 - Math.cos(th)) * .66 + Math.sin(e * Math.PI) * .12, twist: 0, tilt: th, fwd: -C * Math.sin(th) };
    }
    const r = Math.min(1, (k - 2.2) / .5), ta = k < DANCE_SEC - .5 ? r : Math.max(0, (DANCE_SEC - k) * 2);
    L0.set(-(1 - r) * 1.1, 0, 0); L1.set(-(1 - r) * 1.1, 0, 0); A0.set(0, 0, -ta * 1.3); A1.set(0, 0, ta * 1.3);   // 站起來：雙手往兩邊打開
    return { slide: 0, bounce: -(1 - r) * .15, twist: 0 };
  }
  if (kind === 'q') {   // 🧎 蹲下：慢慢蹲低、雙手往前伸平衡，停一下再站起來
    const e = Math.min(1, k / .6) * Math.min(1, Math.max(0, (DANCE_SEC - k) / .6)), u = e * e * (3 - 2 * e), sw = Math.sin(k * 3) * .04 * u;
    L0.set(-u * 1.25, 0, -u * .12); L1.set(-u * 1.25, 0, u * .12); A0.set(-u * 1.45, 0, .05); A1.set(-u * 1.45, 0, -.05);
    return { slide: 0, bounce: -u * .3, twist: sw, tilt: u * .35 };
  }
  if (kind === 'm') {   // 🐛 爬行：趴到地上，手腳輪流往前爬，最後站起來
    const e = Math.min(1, k / .7) * Math.min(1, Math.max(0, (DANCE_SEC - k) / .7)), u = e * e * (3 - 2 * e), s = Math.sin(k * 7) * u;
    L0.set(-u * .5 + s * .35, 0, 0); L1.set(-u * .5 - s * .35, 0, 0); A0.set(-u * (2.2 + s * .45), 0, -.1); A1.set(-u * (2.2 - s * .45), 0, .1);
    return { slide: 0, bounce: u * .14, twist: s * .06, tilt: u * Math.PI * .47, fwd: u * Math.min(1, k / 3) * .25 };
  }
  if (kind === 'x') {   // 💫 空中旋轉：蹲下準備 → 跳高高、在空中轉一整圈 → 落地張開雙手
    if (k < .6) { const c = Math.sin(k / .6 * Math.PI / 2); L0.set(-c * .8, 0, 0); L1.set(-c * .8, 0, 0); A0.set(c * .7, 0, -.1); A1.set(c * .7, 0, .1); return { slide: 0, bounce: -c * .12, twist: 0 }; }
    if (k < 1.9) {
      const e = (k - .6) / 1.3, sp = e * e * (3 - 2 * e) * Math.PI * 2, tuck = Math.sin(e * Math.PI);
      L0.set(-tuck * .3, 0, -.05); L1.set(-tuck * .3, 0, .05); A0.set(Math.PI * .95 * tuck, 0, -.1); A1.set(Math.PI * .95 * tuck, 0, .1);
      return { slide: 0, bounce: Math.sin(e * Math.PI) * 1.1, twist: sp };
    }
    const r = Math.min(1, (k - 1.9) / .3), ta = k < DANCE_SEC - .5 ? r : Math.max(0, (DANCE_SEC - k) * 2);
    L0.set(-(1 - r) * .5, 0, -ta * .15); L1.set(-(1 - r) * .5, 0, ta * .15); A0.set(0, 0, -ta * 1.4); A1.set(0, 0, ta * 1.4);
    return { slide: 0, bounce: -(1 - r) * .1, twist: 0 };
  }
  if (kind === 'v') {   // 🏆 勝利姿勢：握拳往上跳兩下「耶！耶！」，最後右手高舉、左手放旁邊
    if (k < 2) { const s = Math.max(0, Math.sin(k * Math.PI * 2)); L0.set(-s * .3, 0, 0); L1.set(-s * .3, 0, 0); A0.set(-.6 - s * 2.3, 0, .1); A1.set(-.6 - s * 2.3, 0, -.1); return { slide: 0, bounce: s * .3, twist: 0 }; }
    const r = Math.min(1, (k - 2) / .3), ta = k < DANCE_SEC - .4 ? r : Math.max(0, (DANCE_SEC - k) / .4);
    L0.set(0, 0, -ta * .12); L1.set(0, 0, ta * .12); A0.set(-ta * 2.9, 0, ta * .2); A1.set(-ta * .15, 0, ta * .3);
    return { slide: 0, bounce: 0, twist: Math.sin(k * 3) * .08 * ta };
  }
  if (kind === 'y') {   // 🧗 攀爬：雙手輪流往上抓、腳輪流往上踩，一格一格爬高，最後跳下來落地
    if (k < 3.1) {
      const e = Math.min(1, k / .4), ph = Math.max(0, k - .3) * Math.PI * 2.2, s = Math.sin(ph) * e;   // 每拍換一隻手
      A0.set(e * (2.5 + s * .45), 0, -.15); A1.set(e * (2.5 - s * .45), 0, .15);                     // 手：一高一低抓繩子
      L0.set(-e * (.45 + Math.max(0, s) * .75), 0, 0); L1.set(-e * (.45 + Math.max(0, -s) * .75), 0, 0);   // 腳：抬起來往上踩
      const climb = Math.max(0, k - .3) * .16 + Math.abs(Math.sin(ph)) * .04 * e;                         // 越爬越高（約 0.45）
      return { slide: 0, bounce: climb, twist: s * .05, tilt: e * .12 };
    }
    const r = Math.min(1, (k - 3.1) / .35), top = 2.8 * .16 + .04, ta = Math.min(1, Math.max(0, (DANCE_SEC - k) / .3));
    const fall = top * (1 - r * r), land = r >= 1 ? Math.sin(Math.min(1, (k - 3.45) / .25) * Math.PI) : 0;   // 跳下來，膝蓋彎一下
    L0.set(-.3 - land * .6, 0, -.1); L1.set(-.3 - land * .6, 0, .1); A0.set(0, 0, -ta * 1.2); A1.set(0, 0, ta * 1.2);
    return { slide: 0, bounce: fall - land * .1, twist: 0 };
  }
  // 🕺 閃身步：兩拍一組，右腳往外踢＋身體往左滑，再換邊
  const w = k * 9, s = Math.sin(w), c = Math.cos(w * .5);
  L0.set(Math.max(0, s) * -.9, 0, Math.max(0, s) * .35);
  L1.set(Math.max(0, -s) * -.9, 0, Math.max(0, -s) * -.35);
  A0.set(-1.2 + s * .6, 0, .3); A1.set(-1.2 - s * .6, 0, -.3);
  return { slide: c * .14, bounce: Math.abs(s) * .05, twist: Math.sin(w * .5) * .35 };
}

// ------------------------------------------------ 服飾店：服務台島的小攤子
export function createShop(W, opts) {
  const spot = opts.spot || { x: -4, z: 6, face: 0 };
  const g = new THREE.Group(); g.position.set(spot.x, H, spot.z); g.rotation.y = spot.face || 0; W.scene.add(g);
  const wood = m('#c98a4a'), awn = m('#ff6fa5'), wht = m('#ffffff');
  part(g, G.box, wood, 0, .4, 0, 1.6, .8, .6);
  part(g, G.box, wht, 0, .82, 0, 1.7, .06, .7);
  for (const x of [-.8, .8]) part(g, G.cyl, wood, x, 1.2, -.25, .06, 2.4, .06);
  for (let k = 0; k < 6; k++) part(g, G.box, k % 2 ? wht : awn, -.75 + k * .3, 2.42, .05, .3, .05, 1.0, .25);
  // 衣架和小衣服
  part(g, G.cyl, m('#888888', { metalness: .5 }), 0, 1.6, -.25, .03, 1.5, .03, 0, 0, Math.PI / 2);
  const cols = ['#e4532c', '#2f7fd1', '#ffd23a', '#3e9b4f', '#8a5cd0'];
  cols.forEach((c, k) => { part(g, G.box, m(c), -.6 + k * .3, 1.35, -.25, .22, .36, .05); });
  // 檯面上：皇冠和花圈
  const cr = makeAcc('crown'); cr.position.set(-.4, -.55, .05); cr.scale.setScalar(.8); g.add(cr);
  const fl = makeAcc('flower'); fl.position.set(.4, -.55, 0); fl.scale.setScalar(.8); g.add(fl);
  const tex = (() => { const c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const paint = () => { x.fillStyle = '#d23d7a'; x.beginPath(); x.roundRect(4, 4, 312, 88, 20); x.fill(); x.fillStyle = '#fff'; x.font = "900 42px 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👕 服飾店', 160, 52); t.needsUpdate = true; };
    paint(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint); return t; })();
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); sign.scale.set(1.5, .45, 1); sign.position.set(0, 2.85, 0); g.add(sign);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3, 1.2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.4; g.add(hit);
  if (opts.low) g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  const pos = new THREE.Vector3(spot.x, H, spot.z);
  return { pos, pick: (ray) => ray.intersectObject(hit, false).length > 0, avoid: [pos.clone()] };
}
