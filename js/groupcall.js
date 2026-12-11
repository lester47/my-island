// 👥 群組電話：最多 4 個人一起講電話（發起人＋邀請 3 位）。說話方式跟一對一電話一樣：現成短句、表情、自己打字（最多 30 字）。
// 資料（Firebase，規則見 docs/wish-log.md「群組電話」）：
//   market/groupCalls/{房間}/members/{uid} = { name, t }          在房間裡的人（離線時伺服器自動移除）
//   market/groupCalls/{房間}/invites/{uid} = { from, name, t }    邀請（from＝邀請人 uid、name＝邀請人暱稱）
//   market/groupCalls/{房間}/msgs/{id}     = { from, n, t, k 或 x, w }   說的話（只能新增）
// 房間 id＝發起人 uid＋「_」＋時間。最後一個人離開時把房間清掉。
// db 跟 phone.js 用同一個小轉接頭（真的 Firebase，或測試用的假資料庫）。
export const GROUP_MAX = 4;
const RING_SEC = 25;              // 邀請多久沒人接就收回
const TEXT_GAP = 2500;            // 兩句話至少隔幾毫秒
const SHOW_MSGS = 6;              // 通話卡上顯示最近幾句

export function createGroupCall(db, ui) {
  // ui: { name(), where(), toast, chime(soft), render(state), canUse(), busy() → 一對一電話中, check(text, max) → 錯誤訊息或空字串, textMax, phrases }
  let me = null, all = {}, room = null, invite = null, lastText = 0, joinedOthers = false, myInvites = {}, t0 = 0;
  const now = () => db.now();
  const base = (r) => `market/groupCalls/${r}`;
  const nm = () => String(ui.name() || '同學').slice(0, 16);
  const emit = () => ui.render(api.state());
  const cleanMsg = (m) => {
    if (!m || typeof m !== 'object' || typeof m.t !== 'number' || typeof m.from !== 'string') return null;
    const n = typeof m.n === 'string' ? m.n.slice(0, 16) : '同學';
    if (typeof m.x === 'string') { const x = m.x.slice(0, ui.textMax || 30), bad = ui.check ? ui.check(x) : ''; return { from: m.from, n, t: m.t, x: bad ? '（這句話有不適當的內容，被擋下來了）' : x }; }
    if (typeof m.k === 'number') return { from: m.from, n, t: m.t, k: m.k, where: typeof m.w === 'string' ? m.w.slice(0, 20) : '' };
    return null;
  };

  function start() {
    me = db.uid(); if (!me) { setTimeout(start, 400); return; }
    db.on('market/groupCalls', (v) => {
      const prevMsgs = room ? room.msgs.length : 0;
      all = (v && typeof v === 'object') ? v : {};
      // 邀請我的
      if (!room && !invite) {
        for (const [rid, r] of Object.entries(all)) {
          const iv = r && r.invites && r.invites[me];
          if (iv && typeof iv === 'object' && now() - (iv.t || 0) < RING_SEC * 1000 && !(ui.busy && ui.busy())) {
            invite = { room: rid, fromName: String(iv.name || '同學').slice(0, 16), t: iv.t || now() }; ui.chime && ui.chime(); break;
          }
        }
      } else if (invite && !(all[invite.room] && all[invite.room].invites && all[invite.room].invites[me])) {
        invite = null; ui.toast('👥 群組電話的邀請被收回了');
      }
      if (room) {
        const r = all[room.id] || {};
        const mem = (r.members && typeof r.members === 'object') ? r.members : {};
        if (!mem[me]) { endLocal('你已經離開群組電話'); return; }
        room.members = Object.entries(mem).filter(([, m]) => m && typeof m.name === 'string').map(([id, m]) => ({ id, name: m.name.slice(0, 16) }));
        if (room.members.length > 1) joinedOthers = true;
        else if (joinedOthers) { ui.toast('👥 大家都掛斷了'); api.leave(true); return; }
        room.waiting = Object.keys((r.invites && typeof r.invites === 'object') ? r.invites : {}).length;
        const ms = Object.values((r.msgs && typeof r.msgs === 'object') ? r.msgs : {}).map(cleanMsg).filter(Boolean).filter((m) => m.t >= t0 - 1000).sort((a, b) => a.t - b.t);
        room.msgs = ms.slice(-SHOW_MSGS);
        if (ms.length > prevMsgs && ms.length && ms[ms.length - 1].from !== me) ui.chime && ui.chime(true);
      }
      emit();
    });
  }
  function endLocal(why) { room = null; joinedOthers = false; myInvites = {}; if (why) ui.toast('👥 ' + why); emit(); }
  function joinAs(rid) {
    const p = `${base(rid)}/members/${me}`;
    db.onDisconnectRemove(p);
    return db.set(p, { name: nm(), t: now() });
  }

  const api = {
    start,
    // 開群組電話：peers＝[{id,name}]，最多 GROUP_MAX-1 位
    create(peers) {
      if (!ui.canUse()) return false;
      if (room || invite) { ui.toast('👥 你已經在群組電話裡'); return false; }
      if (ui.busy && ui.busy()) { ui.toast('📞 先掛掉現在的電話'); return false; }
      peers = (peers || []).filter((p) => p && p.id && p.id !== me).slice(0, GROUP_MAX - 1);
      if (peers.length < 2) { ui.toast('👥 群組電話要勾 2～3 位同學（只打給 1 位就用「📞 打給他」）'); return false; }
      const rid = `${me}_${now().toString(36)}`;
      t0 = now();
      room = { id: rid, host: true, members: [{ id: me, name: nm() }], msgs: [], waiting: peers.length };
      joinedOthers = false; myInvites = {};
      const fail = () => { if (room && room.id === rid) { endLocal('群組電話還沒開通（要等老師更新網站設定）'); db.remove(base(rid)); } };
      joinAs(rid).then(() => {
        for (const p of peers) { myInvites[p.id] = now(); db.set(`${base(rid)}/invites/${p.id}`, { from: me, name: nm(), t: now() }).catch(() => {}); }
      }).catch(fail);
      ui.toast(`👥 正在邀請 ${peers.map((p) => p.name).join('、')}…`);
      emit(); return true;
    },
    answer(ok) {
      if (!invite) return;
      const rid = invite.room, ip = `${base(rid)}/invites/${me}`;
      invite = null;
      if (!ok) { db.remove(ip); emit(); return; }
      if (ui.busy && ui.busy()) { ui.toast('📞 先掛掉現在的電話'); db.remove(ip); emit(); return; }
      t0 = now();
      room = { id: rid, host: false, members: [{ id: me, name: nm() }], msgs: [], waiting: 0 };
      joinedOthers = false;
      joinAs(rid).then(() => db.remove(ip)).catch(() => { if (room && room.id === rid) endLocal('加入失敗（要等老師更新網站設定）'); });
      emit();
    },
    say(k) {
      if (!room || !(k >= 0 && k < (ui.phrases || []).length)) return;
      const msg = { from: me, n: nm(), t: now(), k };
      if (String(ui.phrases[k]).includes('{where}')) msg.w = String(ui.where() || '市集').slice(0, 20);
      api._send(msg);
    },
    sayText(text) {
      if (!room) return '還沒加入群組電話';
      const t = String(text || '').trim();
      const bad = ui.check ? ui.check(t) : (t ? '' : '還沒有打字喔'); if (bad) return bad;
      if (now() - lastText < TEXT_GAP) return '說慢一點，等一下再送';
      lastText = now();
      api._send({ from: me, n: nm(), t: now(), x: t });
      return '';
    },
    _send(msg) {
      const id = `${msg.t.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      db.set(`${base(room.id)}/msgs/${id}`, msg).catch(() => ui.toast('👥 這句話沒有送出去（伺服器擋下來了）'));
    },
    // 離開：最後一個人把整個房間清掉
    leave(quiet) {
      if (invite) { db.remove(`${base(invite.room)}/invites/${me}`); invite = null; emit(); return; }
      if (!room) return;
      const rid = room.id, r = all[rid] || {}, others = Object.keys(r.members || {}).filter((id) => id !== me);
      if (room.host) for (const id of Object.keys(myInvites)) db.remove(`${base(rid)}/invites/${id}`);
      endLocal(quiet ? null : '你離開了群組電話');
      if (!others.length) db.remove(`${base(rid)}/msgs`).then(() => db.remove(`${base(rid)}/members/${me}`));
      else db.remove(`${base(rid)}/members/${me}`);
    },
    tick() {
      if (invite && now() - invite.t > RING_SEC * 1000) { const n = invite.fromName; invite = null; ui.toast(`👥 錯過 ${n} 的群組電話`); emit(); }
      if (room && room.host) {
        for (const [id, t] of Object.entries(myInvites)) if (now() - t > RING_SEC * 1000) { delete myInvites[id]; db.remove(`${base(room.id)}/invites/${id}`); }
        if (!joinedOthers && !Object.keys(myInvites).length && room.members.length <= 1) { ui.toast('👥 沒有人接群組電話'); api.leave(true); }
      }
    },
    state() {
      return {
        invite: invite ? { ...invite, left: Math.max(0, Math.ceil(RING_SEC - (now() - invite.t) / 1000)) } : null,
        room: room ? { id: room.id, members: room.members, msgs: room.msgs, waiting: room.waiting || 0, me } : null,
      };
    },
    active: () => !!(room || invite),
  };
  setInterval(() => api.tick(), 1000);
  return api;
}
