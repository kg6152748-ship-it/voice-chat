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
