// 🎠 遊樂園總入口：把市集裡所有「可以玩的東西」集中在一個目錄
//   - 兩大類：🧒 學生攤位（線上版）、🧑‍🏫 老師設計提供
//   - 打開方式：服務台旁的「🎠 遊樂園總入口」牌子、上方工具列「🎠 玩什麼」、服務台介紹裡的按鈕
//   - 點項目：線上小遊戲直接打開；島上設施就呼叫原本的打開方式（鏡頭飛過去／打開介紹）
//   - 學生攤位的清單從 content.json 的 stalls[].game 自動產生；老師設計的清單寫在下面 TEACHER
// 價錢從 content.json 的 economy.prices 讀，老師改價錢這裡會自動跟著變。

// k＝要呼叫的動作（main.js 傳進來的 acts），p＝價目表的名稱（沒有就不顯示價錢）
const TEACHER = [
  {
    h: '🎢 遊樂設施', items: [
      { k: 'pirateShip', icon: '🏴‍☠️', name: '鯉魚海盜船', d: '選座位上船，大擺盪到 55 度', p: 'pirateShip' },
      { k: 'sleigh', icon: '🎅', name: '聖誕雪橇（12 月晚上限定）', d: '坐在聖誕老公公旁邊，飛過五座島上空', p: 'sleigh' },
      { k: 'coaster', icon: '🎢', name: '鯉魚雲霄飛車', d: '繞五座島外緣上空，有大迴圈', p: 'coaster' },
      { k: 'ferris', icon: '🎡', name: '鯉魚摩天輪', d: '服務台島東南邊的海上平台', p: 'ferris' },
      { k: 'carousel', icon: '🎠', name: '鯉魚旋轉木馬', d: '趣味遊戲島西北邊的海上平台，木馬和鯉魚一上一下', p: 'carousel', hot: true },
      { k: 'balloon', icon: '🎈', name: '彩虹熱氣球', d: '從服務台島西南邊的起降坪升空', p: 'balloon' },
      { k: 'boat', icon: '⛵', name: '鯉魚號', d: '繞島一圈的遊船', p: 'boat' },
      { k: 'duck', icon: '🦆', name: '鴨子船', d: '大黃色小鴨腳踏船', p: 'duck' },
      { k: 'bike', icon: '🚲', name: '腳踏車', d: '服務台旁借車，騎環島自行車道', p: 'bike' },
      { k: 'fireworks', icon: '🎆', name: '煙火船', d: '放煙火，全市集都看得到', p: 'firework', p2: 'fireworkShow' },
      { k: 'drones', icon: '🚁', name: '無人機', d: '自己開無人機，或看燈光秀', p: 'drone', p2: 'droneShow' },
      { k: 'cats', icon: '🐾', name: '擼貓', d: '每座島一隻貓，抽號碼牌擼貓', p: 'cat' },
    ],
  },
  {
    h: '🎮 小遊戲', items: [
      { k: 'ring', icon: '⭕', name: '光環反應機模擬器', d: '光環狙擊手、10 秒挑戰、集氣大砲、反應速度王', p: 'game', hot: true },
      { k: 'paddle', icon: '🚣', name: '槳動日月潭・雙人划船賽', d: '1 人對電腦或 2 人對戰', p: 'game' },
      { k: 'shoot', icon: '🎯', name: '射氣球', d: '30 秒內用水槍射氣球' },
      { k: 'fish', icon: '🎣', name: '釣魚', d: '三個釣魚區，收集 6 種圖鑑' },
      { k: 'hide', icon: '🙈', name: '躲貓貓', d: '單人找 5 個小朋友，或多人一起玩' },
      { k: 'mayor', icon: '🏛️', name: '市長任務', d: '幫市集選一個地方立路燈' },
      { k: 'temple', icon: '⛩️', name: '福德祠', d: '拜拜、擲筊' },
    ],
  },
  {
    h: '💼 打工賺鯉魚幣', items: [
      { k: 'jobs', icon: '💼', name: '打工仲介', d: '送貨員、沙灘清潔、回收分類、托嬰、無人機快遞…共 8 種' },
    ],
  },
  {
    h: '🌴 自由玩', items: [
      { k: 'swim', icon: '🏊', name: '海水浴場', d: '循環挖寶島外側的沙灘，走進水裡就會游泳' },
      { k: 'shop', icon: '👕', name: '服飾店・風箏・寵物', d: '換配件、帶寵物、放風箏' },
      { k: 'phone', icon: '📞', name: '遊戲電話', d: '打給同時在線上的同學' },
    ],
  },
];

export function createHub({ C, $, esc, openDlg, acts, bikeBlocksFacility }) {
  const P = () => (C.economy && C.economy.prices) || {};
  const coin = (it) => {
    const pr = P(); if (!it.p || pr[it.p] == null) return '';
    return `<span class="hub-coin">🪙 ${pr[it.p]}${it.p2 && pr[it.p2] != null ? `／${pr[it.p2]}` : ''}</span>`;
  };
  const card = (it, attr) => `<li><button type="button" class="hub-item${it.hot ? ' hot' : ''}" ${attr}>
      <span class="hub-ic" aria-hidden="true">${it.icon}</span>
      <span class="hub-tx"><b>${esc(it.name)}${it.hot ? ' <em class="hub-new">新</em>' : ''}</b><small>${esc(it.d)}</small></span>${coin(it)}</button></li>`;

  function studentHTML() {
    const list = C.stalls.filter((s) => s.game && s.game.ready);
    const games = list.filter((s) => s.game.stamp !== false), tools = list.filter((s) => s.game.stamp === false);
    const row = (s, ic) => card({ icon: ic, name: s.game.title.replace(/（線上版）|線上版$/, ''), d: `第 ${String(s.no).padStart(2, '0')} 攤・${s.name}`, p: s.game.stamp !== false ? 'game' : null }, `data-hub-game="${s.no}"`);
    return `<section class="hub-cat" aria-labelledby="hubStu"><h3 id="hubStu" class="hub-h stu">🧒 學生攤位（線上版）<span>${list.length} 款</span></h3>
      <p class="foot">同學把自己的攤位改寫成可以在網站上玩的版本。過關會蓋「線上通關章」，12/12 到現場再挑戰！</p>
      <h4 class="hub-sub">🏆 攤位小遊戲（過關蓋章）</h4><ul class="hub-grid">${games.map((s) => row(s, '🎮')).join('')}</ul>
      <h4 class="hub-sub">🎨 創作小工具（完成可以存圖）</h4><ul class="hub-grid">${tools.map((s) => row(s, '🖍️')).join('')}</ul></section>`;
  }
  function teacherHTML() {
    const n = TEACHER.reduce((a, g) => a + g.items.length, 0);
    return `<section class="hub-cat" aria-labelledby="hubTch"><h3 id="hubTch" class="hub-h tch">🧑‍🏫 老師設計提供<span>${n} 項</span></h3>
      <p class="foot">老師幫市集加的遊樂設施和小遊戲，很多是同學在許願池許的願望。</p>
      ${TEACHER.map((g) => `<h4 class="hub-sub">${esc(g.h)}</h4><ul class="hub-grid">${g.items.map((it) => card(it, `data-hub="${it.k}"`)).join('')}</ul>`).join('')}</section>`;
  }
  let tab = 'stu';
  function render() {
    $('#hubBody').innerHTML = `<div class="hub-tabs" role="tablist">
        <button type="button" role="tab" data-hub-tab="stu" aria-selected="${tab === 'stu'}">🧒 學生攤位</button>
        <button type="button" role="tab" data-hub-tab="tch" aria-selected="${tab === 'tch'}">🧑‍🏫 老師設計</button>
        <button type="button" role="tab" data-hub-tab="all" aria-selected="${tab === 'all'}">全部</button></div>
      ${tab !== 'tch' ? studentHTML() : ''}${tab !== 'stu' ? teacherHTML() : ''}
      <p class="foot">${C.economy ? `線上鯉魚幣每天 ${C.economy.start} 枚；🪙 是一次的價錢。` : ''}沒有標價的項目免費。</p>`;
  }
  $('#hubBody').addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null; if (!t) return;
    const tb = t.closest('[data-hub-tab]'); if (tb) { tab = tb.dataset.hubTab; render(); return; }
    const g = t.closest('[data-hub-game]'), h = t.closest('[data-hub]');
    if (!g && !h) return;
    if (h?.dataset.hub !== 'bike' && bikeBlocksFacility()) { $('#hubDlg').close(); return; }
    $('#hubDlg').close();
    if (g) acts.game(+g.dataset.hubGame); else if (acts[h.dataset.hub]) acts[h.dataset.hub]();
  });
  return { open(which) { if (which) tab = which; render(); openDlg('#hubDlg'); }, teacher: TEACHER };
}
