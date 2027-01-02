// वीडियो जैसा profile layout
(() => {
const box = $('profile');
const css = document.createElement('style');
css.textContent = `
#start #profile { padding: 0; overflow: hidden; background: #fff; text-align: left; display: block; }
#start #profile[hidden] { display: none; }
#pcover { height: 130px; background: linear-gradient(160deg, #27a7e0, #8fe3f0 60%, #ffe2a8); }
#phead { display: flex; gap: 12px; align-items: center; padding: 14px; }
#start #profile #preview { width: 72px; height: 72px; margin: 0; border-radius: 50%; object-fit: cover; flex: none; }
#phead b { font-size: 19px; display: block; }
#phead small { color: #8a8fa8; }
#pstats { display: flex; gap: 32px; padding: 0 18px 14px; border-bottom: 1px solid #eef0f5; color: #8a8fa8; font-size: 13px; }
#pstats b { display: block; color: #1b1f3b; font-size: 19px; }
#start #profile .item { display: flex; width: 100%; gap: 14px; align-items: center; background: none; color: #1b1f3b; border-radius: 0; padding: 14px 18px; font-size: 16px; text-align: left; }
.item i { font-style: normal; }
.item em { margin-left: auto; font-style: normal; color: #a0a4b8; font-size: 13px; }
#pedit { display: grid; gap: 8px; padding: 0 18px 12px; }
#pedit[hidden] { display: none; }`;
document.head.append(css);

const add = (tag, id, parent, html = '') => {
  const el = document.createElement(tag);
  if (id) el.id = id;
  el.innerHTML = html;
  parent.append(el);
  return el;
};
const old = [...box.children];
add('div', 'pcover', box);
const head = add('div', 'phead', box);
head.append($('preview'));
const info = add('div', '', head);
const title = add('b', '', info);
const sub = add('small', '', info);
add('div', 'pstats', box, ['Follow', 'Fans', 'Visitors'].map(x => '<span><b>0</b>' + x + '</span>').join(''));
const edit = add('div', 'pedit', box);
edit.hidden = true;
edit.append(...old.filter(el => el.id !== 'preview'));

function item(icon, name, action) {
  const b = add('button', '', box, '<i>' + icon + '</i>' + name + '<em>' + (action ? '›' : 'जल्द ›') + '</em>');
  b.className = 'item';
  b.onclick = action || (() => alert(name + ' जल्द आएगा'));
  return b;
}
const editButton = item('✏️', 'Profile बदलें', () => { edit.hidden = !edit.hidden; });
editButton.after(edit);
item('🏠', 'मेरा Room', () => showPage('home'));
item('🎁', 'दोस्तों को बुलाएँ', async () => {
  try {
    if (navigator.share) await navigator.share({ title: 'Yaro Pro', url: location.origin });
    else { await navigator.clipboard.writeText(location.origin); alert('Link copy हो गया'); }
  } catch (e) {}
});
const wallet = item('👛', 'Wallet', () => loadCoins());
let adding = false;
const addCoins = item('➕', '10M coins जोड़ें', async () => {
  if (adding || !confirm('Wallet में 1 करोड़ (10M) practice coins जोड़ें?')) return;
  adding = true;
  try {
    await post('/wallet', { session, topup: true });
    await loadCoins();
    alert('10M coins जुड़ गए');
  } catch (e) {
    alert('Coins नहीं जुड़े, दोबारा करें');
  }
  adding = false;
});
addCoins.querySelector('em').textContent = '›';
new MutationObserver(() => { addCoins.style.display = window.isAdmin ? '' : 'none'; }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
addCoins.style.display = 'none';
async function loadCoins() {
  try {
    const { coins } = await post('/wallet', { session });
    wallet.querySelector('em').textContent = '🪙 ' + coins.toLocaleString('en-IN');
  } catch (e) {
    wallet.querySelector('em').textContent = 'नहीं खुला, फिर दबाएँ';
  }
}
new MutationObserver(() => { if (!box.hidden) loadCoins(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
for (const [icon, name] of [['🛍️', 'Store'], ['🏅', 'Medal'], ['🛡️', 'Level'], ['👑', 'VIP'], ['⚙️', 'Settings']]) item(icon, name, name === 'Level' ? openLevel : undefined);
item('🚪', 'Logout', async () => {
  if (!confirm('Logout करना है?')) return;
  try { await post('/logout', { session }); } catch (e) {}
  try { localStorage.removeItem('session'); } catch (e) {}
  window.google?.accounts.id.disableAutoSelect();
  location.reload();
});

const paint = () => {
  title.textContent = $('name').value || 'Guest';
  sub.textContent = window.myUid ? 'ID: ' + window.myUid : '';
};
new MutationObserver(paint).observe(box, { attributes: true, attributeFilter: ['hidden'] });
$('save').addEventListener('click', paint);
paint();
})();

// 🛡️ Level और Level reward page
async function openLevel(claim) {
  let d;
  try {
    d = await post('/level', { session, claim: typeof claim === 'number' ? claim : undefined });
  } catch (e) {
    return alert('Level नहीं खुला, दोबारा कोशिश करें');
  }
  if (!document.getElementById('lvcss')) {
    const css = document.createElement('style');
    css.id = 'lvcss';
    css.textContent = `
    #lvpage { position: fixed; inset: 0; z-index: 45; display: flex; flex-direction: column; align-items: stretch; background: #0f1420; color: #fff; }
    #lvpage button { border: 0; border-radius: 30px; background: #ffffff1c; color: #fff; padding: 9px 16px; font-size: 14px; flex: none; }
    #lvpage button.on { background: linear-gradient(90deg, #ffd369, #ffa928); color: #222; font-weight: bold; }
    #lvpage .bar { display: flex; gap: 8px; padding: 10px; overflow-x: auto; flex: none; align-items: center; }
    #lvpage .ranges { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; padding: 0 10px 10px; flex: none; max-height: 74px; overflow-y: auto; }
    #lvpage .ranges button { padding: 7px 0; font-size: 13px; }
    #lvpage .body { flex: 1; overflow-y: auto; padding: 0 12px 20px; }
    #lvpage .box { background: #1c2333; border-radius: 16px; padding: 14px; margin-bottom: 10px; }
    #lvpage .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    #lvpage .gifts { display: flex; gap: 18px; text-align: center; font-size: 13px; }
    #lvpage .gifts b { display: block; font-size: 32px; }
    #lvpage .big { font-size: 56px; font-weight: bold; color: #ffd369; text-align: center; }
    #lvpage .track { height: 10px; margin: 12px 0; border-radius: 10px; overflow: hidden; background: #ffffff1c; }
    #lvpage .track i { display: block; height: 100%; background: #ffd369; }`;
    document.head.append(css);
  }
  const old = document.getElementById('lvpage');
  const keep = old ? { tab: old.dataset.tab, from: +old.dataset.from } : { tab: 'level', from: Math.floor(d.level / 10) * 10 };
  const y = old?.querySelector('.body').scrollTop;
  old?.remove();

  const make = (tag, parent, text = '', cls = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.append(e);
    return e;
  };
  const num = n => n.toLocaleString('en-IN');
  // class 'sheet' से phone का Back button इसे बंद करता है
  const page = make('div', document.body, '', 'sheet');
  page.id = 'lvpage';
  const top = make('div', page, '', 'bar');
  make('button', top, '‹').onclick = () => page.remove();
  const tabs = [['level', 'Level'], ['reward', 'Level reward']].map(([id, name]) => {
    const b = make('button', top, name);
    b.onclick = () => show(id, +page.dataset.from);
    return [id, b];
  });
  const ranges = make('div', page, '', 'ranges');
  const body = make('div', page, '', 'body');

  function show(tab, from) {
    page.dataset.tab = tab;
    page.dataset.from = from;
    for (const [id, b] of tabs) b.className = id === tab ? 'on' : '';
    ranges.textContent = '';
    body.textContent = '';
    ranges.hidden = tab !== 'reward';
    if (tab === 'level') {
      const card = make('div', body, '', 'box');
      make('div', card, 'Lv.' + d.level, 'big');
      const start = (d.level - 1) ** 2 * 10000, next = d.level ** 2 * 10000;
      const fill = make('i', make('div', card, '', 'track'));
      fill.style.width = (d.level >= 200 ? 100 : (d.xp - start) / (next - start) * 100) + '%';
      make('div', card, d.level >= 200 ? 'सबसे ऊँचा level' : 'XP ' + num(d.xp) + ' / ' + num(next) + ' · Lv.' + (d.level + 1) + ' के लिए ' + num(next - d.xp) + ' XP बाकी');
      make('div', body, 'XP रॉकेट के Top 1, 2, 3 को मिलता है। Gift भेजकर रॉकेट भरें।', 'box');
      return;
    }
    for (let f = 0; f <= 200; f += 10) {
      const b = make('button', ranges, f === 200 ? '200' : `${f || 1}-${f + 9}`, '');
      b.onclick = () => {
        for (const x of ranges.children) x.className = x === b ? 'on' : '';
        document.getElementById('lv' + (f || 2)).scrollIntoView();
      };
    }
    for (const r of d.rewards) {
      const card = make('div', body, '', 'box');
      card.id = 'lv' + r.level;
      const head = make('div', card, '', 'head');
      make('span', head, r.level + ' level gifts');
      if (r.level > d.level) make('small', head, '🔒 Not unlocked');
      else if (d.claimed.includes(r.level)) make('small', head, '✅ मिल गया');
      else {
        const b = make('button', head, 'लें', 'on');
        b.onclick = () => { b.disabled = true; openLevel(r.level); };
      }
      const gifts = make('div', card, '', 'gifts');
      const gift = (icon, label) => {
        const g = make('div', gifts);
        make('b', g, icon);
        make('span', g, label);
      };
      gift('🪙', 'x' + num(r.coins));
      if (r.days) gift('👑', 'VIP frame + Entry · ' + r.days + ' दिन');
    }
    body.scrollTop = 0;
  }
  show(keep.tab, keep.from);
  if (y) body.scrollTop = y; // इनाम लेने के बाद list वहीं रहे
}

// 👥 User page: Follow, Relationship
const REL = { Couple: '💞', Bro: '🤝', Sister: '🌸', Friend: '⭐' };
async function userApi(id, action, type) {
  const res = await fetch('/user', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, id, action, type }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'नहीं खुला, दोबारा कोशिश करें');
  return data;
}

async function openUser(id, action, type) {
  let d;
  try {
    d = await userApi(id, action, type);
  } catch (e) {
    return alert(e.message);
  }
  if (action === 'invite') alert('Invite भेज दिया। वो Accept करें तो रिश्ता बनेगा।');
  if (!document.getElementById('upcss')) {
    const css = document.createElement('style');
    css.id = 'upcss';
    css.textContent = `
    #upage { position: fixed; inset: 0; z-index: 46; display: block; overflow-y: auto; background: #f3f6ff; color: #1b1f3b; text-align: center; }
    #upage button { border: 0; border-radius: 30px; background: #00d9d0; color: #fff; font-size: 14px; padding: 9px 16px; }
    #upage button.grey { background: #e3e6f5; color: #1b1f3b; }
    #upage .cover { aspect-ratio: auto; height: 110px; border-radius: 0; display: block; text-align: left; padding: 10px; background: linear-gradient(160deg, #6a4cff, #19c6d1); }
    #upage .ava { width: 84px; height: 84px; flex: none; margin: 0 auto; border-radius: 50%; border: 3px solid #fff; background: #ff8a3d center / cover; color: #fff; font-size: 34px; line-height: 78px; text-align: center; }
    #upage .wrap101 { position: relative; width: 180px; height: 166px; margin: -70px auto 0; }
    #upage .wrap101 img { position: absolute; left: 0; top: -6px; width: 180px; height: 180px; pointer-events: none; }
    #upage .wrap101 .ava { position: absolute; left: 49px; top: 41px; width: 83px; height: 83px; margin: 0; border: 0; line-height: 83px; }
    #upage .cover + .ava { margin-top: -46px; position: relative; }
    #upage h3 { margin: 6px 14px 2px; }
    #upage .idline { display: flex; justify-content: center; gap: 18px; color: #8a8fa8; font-size: 13px; }
    #upage .badges { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin: 8px 10px 0; }
    #upage .badges b { padding: 4px 12px; border-radius: 20px; font-size: 13px; color: #fff; border: 2px solid #ffd76a; box-shadow: 0 2px 6px #0003; }
    #upage .badges .lv { background: linear-gradient(90deg, #1c6fd1, #19c6d1); }
    #upage .badges .vp { background: linear-gradient(90deg, #f5a300, #ff6a00); }
    #upage .box { margin: 10px; padding: 12px; background: #fff; border-radius: 16px; }
    #upage .stats { display: flex; justify-content: space-around; font-size: 13px; color: #8a8fa8; }
    #upage .stats b { display: block; font-size: 19px; color: #1b1f3b; }
    #upage .line { display: flex; gap: 8px; align-items: center; justify-content: center; margin-top: 10px; flex-wrap: wrap; }
    #upage .person { display: flex; gap: 10px; align-items: center; text-align: left; padding: 8px 0; border-top: 1px solid #eef0f5; }
    #upage .person .ava { width: 46px; height: 46px; margin: 0; font-size: 20px; line-height: 40px; }
    #upage .person span { flex: 1; min-width: 0; overflow: hidden; }
    #upage .person small { display: block; color: #8a8fa8; }
    #upage .actions { position: fixed; left: 0; right: 0; bottom: 0; display: flex; justify-content: center; gap: 20px; padding: 12px 16px calc(14px + env(safe-area-inset-bottom)); background: #fff; box-shadow: 0 -4px 16px #0001; }
    #upage .actions button { flex: 1; max-width: 200px; font-size: 17px; font-weight: bold; padding: 13px; border: 2px solid #00d9d0; }
    #upage .actions button.fol { background: #fff; color: #00bdb5; }
    #upage input, #upage select { min-width: 0; padding: 10px; border: 1px solid #d5daf0; border-radius: 14px; font-size: 15px; }
    #upage input { flex: 1; }
    `;
    document.head.append(css);
  }
  document.getElementById('upage')?.remove();
  const make = (tag, parent, text = '', cls = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.append(e);
    return e;
  };
  const ava = (parent, u) => {
    const a = make('div', parent, u.photo ? '' : u.name[0], 'ava');
    if (u.photo) a.style.backgroundImage = `url("${u.photo}")`;
    return a;
  };
  // class 'sheet' से phone का Back button इसे बंद करता है
  const page = make('div', document.body, '', 'sheet');
  page.id = 'upage';
  const cover = make('div', page, '', 'cover');
  make('button', cover, '‹', 'grey').onclick = () => page.remove();
  const face = ava(page, d);
  const name = make('h3', page, d.name);
  // ID 101: frame, सुनहरा नाम, Official tag
  if (d.uid === '101' || d.uid === '100') {
    const wrap = document.createElement('div');
    wrap.className = 'wrap101';
    face.replaceWith(wrap);
    wrap.append(face);
    make('img', wrap).src = `/frame${d.uid}.png`;
    name.style.color = '#b8860b';
    make('i', page, '✔ Official', 'off101').style.cssText = 'display:table;margin:2px auto 6px';
  }
  // ID के नीचे: ID, followers और level के badge
  const line = make('div', page, '', 'idline');
  const copy = make('span', line, 'ID: ' + d.uid + ' ⧉');
  copy.onclick = () => navigator.clipboard?.writeText(d.uid).then(() => { copy.textContent = 'ID copy हो गई ✅'; }).catch(() => {});
  if (d.uid === '101' && window.myUid === '101') make('button', page, '🪙 Coin Add करें').onclick = coinBox;
  make('span', line, d.followers + ' followers');
  const badges = make('div', page, '', 'badges');
  make('b', badges, '🛡️ LV.' + d.level, 'lv').onclick = () => { if (d.mine) { page.remove(); openLevel(); } };
  if (d.vip) make('b', badges, '👑 VIP', 'vp');

  const stats = make('div', make('div', page, '', 'box'), '', 'stats');
  for (const [n, label] of [[d.following, 'Following'], [d.followers, 'Followers']]) {
    const s = make('span', stats);
    make('b', s, n);
    s.append(label);
  }
  if (!d.mine) {
    page.style.paddingBottom = '90px';
    const line = make('div', page, '', 'actions');
    make('button', line, d.isFollowing ? '✓ Following' : '＋ Follow', 'fol').onclick = () => openUser(d.uid, d.isFollowing ? 'unfollow' : 'follow');
    make('button', line, '💬 Chat').onclick = () => openChat(d.uid);
  }

  if (d.invites.length) {
    const box = make('div', page, '', 'box');
    make('b', box, '💌 आपके लिए invite');
    for (const u of d.invites) {
      const row = make('div', box, '', 'person');
      ava(row, u);
      const who = make('span', row, u.name);
      make('small', who, REL[u.type] + ' ' + u.type + ' · ID ' + u.uid);
      make('button', row, 'Accept').onclick = () => openUser(u.uid, 'accept');
      make('button', row, '✖', 'grey').onclick = () => openUser(u.uid, 'reject');
    }
  }

  cpSection(page, d, make, ava);
  cpLayout(page, d, make, ava);
}

// 💞 Couple CP और 🤝 Friend CP
function cpSection(page, d, make, ava) {
  if (!document.getElementById('cpcss')) {
    const css = make('style', document.head, `
    #upage .cpicons{display:flex;gap:12px;margin:12px}
    #upage .cpicons button{flex:1;border:0;border-radius:18px;padding:12px;color:#fff;font-weight:bold;font-size:15px;background:linear-gradient(135deg,#ff5c8a,#a445e8)}
    #upage .cpicons button+button{background:linear-gradient(135deg,#2bb8f5,#5b5fe8)}
    #upage .cpicons i{display:block;font-size:30px;font-style:normal}
    #upage .couple{margin:12px;padding:18px 8px;border-radius:20px;border:3px solid #ffd369;background:linear-gradient(160deg,#7b3fd1,#d64f9d);color:#fff;display:flex;align-items:center;justify-content:space-around;text-align:center}
    #upage .couple>div{width:35%;font-size:13px;overflow:hidden}
    #upage .couple .ava,#upage .fgrid .ava{margin:0 auto 6px;width:64px;height:64px;line-height:64px;border-radius:50%;border:3px solid #ffe7a3;background-size:cover;background-position:center}
    #upage .couple em{font-style:normal;font-size:38px}
    #upage .fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px}
    #upage .fgrid>div{position:relative;min-width:0;min-height:130px;padding:10px 4px;border-radius:14px;background:linear-gradient(#ffc2dc,#ff86b5);color:#4a1030;text-align:center;font-size:12px;overflow:hidden}
    #upage .fgrid .empty{background:#f1eefb;font-size:36px;line-height:110px;color:#a48bd8}
    #upage .fgrid button{position:absolute;top:2px;right:2px;border:0;background:none;padding:4px}`);
    css.id = 'cpcss';
  }
  const friends = Object.keys(REL).filter(t => t !== 'Couple');
  const invite = types => d.mine ? cpSearch(types) : cpSearch(types, d.uid);
  const icons = make('div', page, '', 'cpicons');
  for (const [icon, label, types] of [['💞', 'Couple CP', ['Couple']], ['🤝', 'Friend CP', friends]]) {
    const b = make('button', icons, label);
    b.prepend(make('i', b, icon));
    b.onclick = () => invite(types);
  }
  const person = (box, u) => {
    ava(box, u).onclick = () => openUser(u.uid);
    make('div', box, u.name);
  };
  const remove = (box, u) => {
    if (d.mine) make('button', box, '✖').onclick = () => confirm(u.name + ' से रिश्ता हटाएँ?') && openUser(u.uid, 'remove');
  };
  const partner = d.relations.find(u => u.type === 'Couple');
  make('h4', page, 'Couple');
  const card = make('div', page, '', 'couple');
  const left = make('div', card);
  ava(left, d);
  make('div', left, d.name);
  const mid = make('div', card);
  make('em', mid, '💍');
  make('div', mid, partner ? partner.days + ' दिन' : 'Couple CP');
  const right = make('div', card);
  if (partner) {
    person(right, partner);
    remove(right, partner);
  } else {
    make('div', right, '＋', 'ava').onclick = () => invite(['Couple']);
    make('div', right, 'खाली जगह');
  }
  const section = (title, types, min) => {
    const list = d.relations.filter(u => types.includes(u.type));
    make('h4', page, title);
    const grid = make('div', page, '', 'fgrid');
    for (const u of list) {
      const box = make('div', grid);
      person(box, u);
      make('div', box, REL[u.type] + ' ' + u.type + ' · ' + u.days + ' दिन');
      remove(box, u);
    }
    for (let n = list.length; n < Math.max(min, Math.ceil(list.length / 3) * 3); n++) make('div', grid, '＋', 'empty').onclick = () => invite(types);
  };
  section('Relationships', ['Bro', 'Sister'], 3);
  section('Friend', ['Friend'], 6);
}

// ऊपर cover + दो photo, फिर Profile / Intimacy tab
function cpLayout(page, d, make, ava) {
  if (!document.getElementById('laycss')) {
    make('style', document.head, `
    #upage .cover{height:230px;position:relative;background:radial-gradient(circle at 50% 35%,#ffd1e3,#e2558f 55%,#5b2a86)}
    #upage .hero{position:absolute;left:14px;bottom:30px;display:flex;align-items:center}
    #upage .hero>.ava,#upage .hero>.wrap101{margin:0}
    #upage .hero .mate{margin:0 0 0 -8px;width:70px;height:70px;line-height:64px}
    #upage h3{margin:-22px 0 0;padding:16px 18px 2px;border-radius:22px 22px 0 0;background:#f3f6ff;position:relative;text-align:left}
    #upage .idline,#upage .badges{justify-content:flex-start;padding:0 8px}
    #upage .tabs{display:flex;gap:26px;padding:14px 18px 0}
    #upage .tabs button{background:none;color:#999;font-size:18px;padding:4px 0;border-radius:0;border-bottom:3px solid transparent}
    #upage .tabs button.on{color:#1b1f3b;font-weight:bold;border-color:#00d9d0}
    #upage h4{margin:14px 14px 0;text-align:left;font-size:17px}`).id = 'laycss';
  }
  const cover = page.querySelector('.cover');
  const hero = make('div', cover, '', 'hero');
  hero.append(page.querySelector('.wrap101') || page.querySelector('#upage > .ava'));
  const partner = d.relations.find(u => u.type === 'Couple');
  if (partner) {
    const mate = ava(hero, partner);
    mate.classList.add('mate');
    mate.onclick = () => openUser(partner.uid);
  }
  const bar = make('div', page, '', 'tabs');
  const panes = [make('div', page), make('div', page)];
  const stats = page.querySelector('.stats').parentElement;
  for (const e of [...page.children]) {
    if (e.matches('.box, .cpicons, .couple, .fgrid, h4')) panes[e === stats ? 0 : 1].append(e);
  }
  const show = i => {
    window.cpTab = i;
    panes.forEach((p, n) => { p.hidden = n !== i; bar.children[n].className = n === i ? 'on' : ''; });
  };
  ['Profile', 'Intimacy'].forEach((t, i) => { make('button', bar, t).onclick = () => show(i); });
  show(d.invites.length ? 1 : window.cpTab || 0);
}

// ID search करके invite
function cpSearch(types, fixed) {
  const el = (tag, parent, text = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    parent.append(e);
    return e;
  };
  const back = el('div', document.body);
  back.className = 'sheet';
  back.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:flex-start;justify-content:center;padding-top:80px';
  back.onclick = e => { if (e.target === back) back.remove(); };
  const box = el('div', back);
  box.style.cssText = 'background:#fff;color:#222;border-radius:18px;padding:16px;width:86%;max-width:340px;display:flex;flex-direction:column;gap:10px;text-align:center';
  el('b', box, types[0] === 'Couple' ? '💞 Couple CP invite' : '🤝 Friend CP invite');
  const input = el('input', box);
  input.placeholder = '🔍 User की ID डालें';
  input.inputMode = 'numeric';
  const kind = el('select', box);
  for (const t of types) el('option', kind, REL[t] + ' ' + t).value = t;
  input.style.cssText = kind.style.cssText = 'font-size:16px;padding:11px;border:1px solid #ccc;border-radius:22px;background:#fff;color:#222';
  const find = el('button', box, 'Search');
  const out = el('div', box);
  find.style.cssText = 'border:0;border-radius:22px;padding:11px;background:#00d9d0;color:#fff;font-weight:bold';
  const api = async body => {
    const r = await fetch('/user', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, ...body }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    return j;
  };
  find.onclick = async () => {
    const id = fixed || input.value.trim();
    if (!id) return;
    out.textContent = '...';
    try {
      const u = await api({ id });
      out.textContent = '';
      el('p', out, u.name + ' · ID ' + u.uid);
      const send = el('button', out, '💌 Invite भेजें');
      send.style.cssText = find.style.cssText;
      send.onclick = async () => {
        send.disabled = true;
        try {
          await api({ id: u.uid, action: 'invite', type: kind.value });
          out.textContent = '✅ Invite भेज दिया';
        } catch (e) {
          out.textContent = '❌ ' + e.message;
        }
      };
    } catch (e) {
      out.textContent = '❌ ' + e.message;
    }
  };
  if (fixed) {
    input.hidden = find.hidden = true;
    find.onclick();
  }
}

// Profile tab: असली गिनती और Relationship का रास्ता
(() => {
  const box = $('profile');
  const item = document.createElement('button');
  item.className = 'item';
  item.innerHTML = '<i>❤️</i>Relationship / Following<em>›</em>';
  item.onclick = () => openUser();
  $('pstats').after(item);
  $('pstats').onclick = () => openUser();
  new MutationObserver(async () => {
    if (box.hidden || !session) return;
    try {
      const d = await userApi();
      const [following, fans] = $('pstats').querySelectorAll('b');
      following.textContent = d.following;
      fans.textContent = d.followers;
      // ID 101 को Profile टैब पर ही coin add बटन
      if (d.uid === '101' && !document.getElementById('coinadd')) {
        const c = document.createElement('button');
        c.id = 'coinadd';
        c.className = 'item';
        c.innerHTML = '<i>🪙</i>Coin Add करें<em>›</em>';
        c.onclick = coinBox;
        item.after(c);
      }
      let badges = document.getElementById('mybadges');
      if (!badges) {
        badges = document.createElement('div');
        badges.id = 'mybadges';
        $('phead').lastElementChild.append(badges);
      }
      badges.textContent = '';
      for (const [text, color] of [['🛡️ LV.' + d.level, '#1c6fd1'], ...(d.vip ? [['👑 VIP', '#f08c00']] : [])]) {
        const b = document.createElement('small');
        b.textContent = text;
        b.style.cssText = 'display:inline-block;margin:4px 4px 0 0;padding:2px 9px;border-radius:12px;font-weight:bold;color:#fff;border:1px solid #ffd76a;background:' + color;
        badges.append(b);
      }
      item.querySelector('em').textContent = d.invites.length ? '💌 ' + d.invites.length + ' ›' : '›';
    } catch (e) {}
  }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
})();

// seat वाले card में "Profile" button
$('seats').addEventListener('click', e => {
  const p = seats[[...$('seats').children].indexOf(e.target.closest('#seats > *'))];
  if (!p?.uid) return;
  setTimeout(() => {
    const row = document.querySelector('.sheet .card2 .row');
    if (!row) return;
    const b = document.createElement('button');
    b.textContent = '👤 Profile';
    b.onclick = () => { row.closest('.sheet').remove(); openUser(p.uid); };
    row.prepend(b);
  });
}, true);

// 💬 Inbox और private chat
async function dmApi(body = {}) {
  const res = await fetch('/dm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, ...body }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'नहीं खुला, दोबारा कोशिश करें');
  return data;
}

function dmPage(title, back) {
  if (!document.getElementById('dmcss')) {
    const css = document.createElement('style');
    css.id = 'dmcss';
    css.textContent = `
    #dmpage { position: fixed; inset: 0; z-index: 47; display: flex; flex-direction: column; align-items: stretch; background: #f3f6ff; color: #1b1f3b; }
    #dmpage button { border: 0; border-radius: 30px; background: #e3e6f5; color: #1b1f3b; font-size: 14px; padding: 9px 14px; flex: none; }
    #dmpage .top, #dmpage .send { display: flex; gap: 8px; align-items: center; padding: 10px; background: #fff; flex: none; }
    #dmpage .top b { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; }
    #dmpage .body { flex: 1; overflow-y: auto; padding: 10px; }
    #dmpage .msg { width: fit-content; max-width: 80%; margin-bottom: 8px; padding: 8px 12px; border-radius: 16px; background: #fff; overflow-wrap: anywhere; white-space: pre-wrap; }
    #dmpage .msg.mine { margin-left: auto; background: #00d9d0; color: #fff; }
    #dmpage .msg small { display: block; font-size: 10px; opacity: .6; text-align: right; }
    #dmpage .person { display: flex; gap: 10px; align-items: center; padding: 10px; margin-bottom: 8px; background: #fff; border-radius: 16px; }
    #dmpage .person .ava { width: 46px; height: 46px; flex: none; border-radius: 50%; background: #ff8a3d center / cover; color: #fff; text-align: center; line-height: 46px; }
    #dmpage .person span { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    #dmpage .person small { display: block; color: #8a8fa8; overflow: hidden; text-overflow: ellipsis; }
    #dmpage .person em { font-style: normal; background: #ff4d6d; color: #fff; border-radius: 12px; padding: 2px 8px; font-size: 12px; }
    #dmpage input { flex: 1; min-width: 0; padding: 11px 14px; border: 1px solid #d5daf0; border-radius: 30px; font-size: 16px; }
    #dmpage .send button { background: #00d9d0; color: #fff; }`;
    document.head.append(css);
  }
  document.getElementById('dmpage')?.remove();
  // class 'sheet' से phone का Back button इसे बंद करता है
  const page = document.createElement('div');
  page.className = 'sheet';
  page.id = 'dmpage';
  page.innerHTML = '<div class="top"><button>‹</button><b></b></div><div class="body"></div>';
  page.querySelector('b').textContent = title;
  page.querySelector('button').onclick = () => { page.remove(); back?.(); };
  document.body.append(page);
  return page;
}

const when = at => new Date(at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

async function openInbox() {
  let chats;
  try {
    ({ chats } = await dmApi());
  } catch (e) {
    return alert(e.message);
  }
  const body = dmPage('💬 Inbox').querySelector('.body');
  if (!chats.length) body.textContent = 'अभी कोई message नहीं। किसी की profile खोलकर 💬 Chat दबाएँ।';
  for (const c of chats) {
    const row = document.createElement('div');
    row.className = 'person';
    const ava = document.createElement('div');
    ava.className = 'ava';
    if (c.photo) ava.style.backgroundImage = `url("${c.photo}")`;
    else ava.textContent = c.name[0];
    const who = document.createElement('span');
    who.textContent = c.name;
    const last = document.createElement('small');
    last.textContent = c.text;
    who.append(last);
    row.append(ava, who);
    if (c.unread) {
      const n = document.createElement('em');
      n.textContent = c.unread;
      row.append(n);
    }
    row.onclick = () => openChat(c.uid, openInbox);
    body.append(row);
  }
}

async function openChat(uid, back) {
  let d;
  try {
    d = await dmApi({ id: uid });
  } catch (e) {
    return alert(e.message);
  }
  const page = dmPage(d.name + ' · ID ' + d.uid, back);
  const body = page.querySelector('.body');
  const block = document.createElement('button');
  page.querySelector('.top').append(block);
  const send = document.createElement('div');
  send.className = 'send';
  send.innerHTML = '<input maxlength="500" placeholder="Message लिखें"><button>➤</button>';
  page.append(send);
  const input = send.querySelector('input');

  let shown = '';
  const draw = data => {
    d = data;
    block.textContent = d.blocked ? 'Unblock' : 'Block';
    const key = d.messages.length + ':' + (d.messages.at(-1)?.at || 0);
    if (key === shown) return;
    shown = key;
    body.replaceChildren(...d.messages.map(m => {
      const e = document.createElement('div');
      e.className = 'msg' + (m.mine ? ' mine' : '');
      e.textContent = m.text;
      const t = document.createElement('small');
      t.textContent = when(m.at);
      e.append(t);
      return e;
    }));
    body.scrollTop = body.scrollHeight;
  };
  draw(d);

  block.onclick = async () => {
    if (!d.blocked && !confirm(d.name + ' को block करें? वो आपको message नहीं भेज पाएँगे।')) return;
    try { draw(await dmApi({ id: uid, block: !d.blocked })); } catch (e) { alert(e.message); }
  };
  let sending = false;
  const post = async () => {
    const text = input.value.trim();
    if (!text || sending) return;
    sending = true;
    try {
      draw(await dmApi({ id: uid, text }));
      input.value = '';
    } catch (e) {
      alert(e.message);
    }
    sending = false;
  };
  send.querySelector('button').onclick = post;
  input.onkeydown = e => { if (e.key === 'Enter') post(); };

  // खुली chat में नए message हर 4 सेकंड में
  const poll = async () => {
    if (!page.isConnected) return;
    if (!document.hidden) try { draw(await dmApi({ id: uid })); } catch (e) {}
    setTimeout(poll, 4000);
  };
  setTimeout(poll, 4000);
}

// Profile tab में Inbox, नए message की गिनती के साथ
(() => {
  const box = $('profile');
  const item = document.createElement('button');
  item.className = 'item';
  item.innerHTML = '<i>💬</i>Inbox<em>›</em>';
  item.onclick = () => openInbox();
  $('pstats').after(item);
  const count = async () => {
    if (box.hidden || !session) return;
    try {
      const { chats } = await dmApi();
      const n = chats.reduce((sum, c) => sum + c.unread, 0);
      item.querySelector('em').textContent = n ? '🔴 ' + n + ' नए ›' : '›';
    } catch (e) {}
  };
  new MutationObserver(count).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(() => { if (!document.hidden && !$('start').hidden) count(); }, 15000);
})();

// 🪙 ID 101 का coin add बटन (server भी ID जाँचता है)
function coinBox() {
  const back = make('div', document.body);
  back.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center';
  const box = make('div', back);
  box.style.cssText = 'background:#fff;color:#222;border-radius:16px;padding:18px;width:82%;max-width:320px;display:flex;flex-direction:column;gap:12px';
  back.onclick = e => { if (e.target === back) back.remove(); };
  make('b', box, '🪙 Wallet में Coin Add करें');
  const id = make('input', box);
  id.placeholder = 'User की ID डालें';
  id.inputMode = 'numeric';
  const amt = make('select', box);
  for (const m of [5, 10, 15, 20, 25, 30, 50, 80, 100]) make('option', amt, m + 'M').value = m;
  id.style.cssText = amt.style.cssText = 'font-size:16px;padding:10px;border:1px solid #ccc;border-radius:8px;background:#fff;color:#222';
  const btn = make('button', box, 'Add करें');
  const msg = make('div', box);
  btn.onclick = async () => {
    const to = id.value.trim();
    if (!to || !confirm('ID ' + to + ' में ' + amt.value + 'M coins डालें?')) return;
    btn.disabled = true;
    try {
      const r = await fetch('/addcoins', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session, id: to, amount: Number(amt.value) }) });
      const j = await r.json();
      msg.textContent = r.ok ? '✅ ' + j.name + ' का balance: ' + j.coins.toLocaleString('en-IN') : '❌ ' + j.error;
    } catch (e) {
      msg.textContent = '❌ Network error';
    }
    btn.disabled = false;
  };
}
