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
for (const [icon, name] of [['🛍️', 'Store'], ['🏅', 'Medal'], ['🛡️', 'Level'], ['👑', 'VIP'], ['⚙️', 'Settings']]) item(icon, name);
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
