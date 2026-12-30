// Room theme
(() => {
const css = document.createElement('style');
css.textContent = `
body{background:radial-gradient(1.5px 1.5px at 20% 30%,#fff9,#0000),radial-gradient(1px 1px at 70% 18%,#fff8,#0000),radial-gradient(1.5px 1.5px at 85% 48%,#fff7,#0000),radial-gradient(1px 1px at 40% 58%,#fff6,#0000),radial-gradient(120% 22% at 0 100%,#14207a 60%,#0000 61%),radial-gradient(110% 18% at 100% 100%,#1c3c9c 60%,#0000 61%),linear-gradient(#050a2e,#14248a 48%,#2aa7bd)}
header div{background:#0006;border-radius:30px;padding:6px 16px}
#seats{counter-reset:s -1;row-gap:14px}.seat{counter-increment:s}
.seat:not(:first-child) span::before{content:counter(s) " · "}
.seat:first-child .circle{width:78px;height:78px;box-shadow:0 0 16px #7fe7ff}
.circle{background:#ffffff1c}
#chat::before{content:"Dosti Room में स्वागत है। सबका सम्मान करें और अच्छे से बात करें।";display:block;width:80%;color:#3ff0e6;background:#0004;border-radius:16px;padding:10px 14px;margin-bottom:8px}
footer button{width:44px;height:44px;padding:0;border-radius:50%;flex:none;background:#0005}
#rbox{top:0;max-height:none;border-radius:0;padding:10px 10px 20px 78px;background:radial-gradient(70% 12% at 55% 55%,#fff,#a24bff 45%,#0000 70%),linear-gradient(#0a0828,#2a1368 55%,#6b24c9)}
#rclose{display:block;margin-left:auto}
#rtitle{margin:8px;font-style:italic;font-size:22px;text-shadow:0 0 12px #ff5ce1}
#rimg{display:block;margin:20px auto 40px;height:240px!important;animation:rbob 2s ease-in-out infinite alternate}
#rbar{position:absolute;right:12px;top:150px;width:26px;height:230px;margin:0;display:flex;align-items:flex-end;background:#fff2}
#rfill{width:100%!important;height:var(--p,0%)!important;background:linear-gradient(#ff7bf2,#4ff0c4)!important}
#rnum,#rtop{background:#0005;border-radius:14px;padding:10px;margin-top:8px}#rtop:empty{display:none}
#rlv{position:absolute;left:8px;top:120px;display:flex;flex-direction:column-reverse;gap:6px;padding:6px;border-radius:16px;background:#0006}
#rlv div{font-size:11px;border-radius:10px;padding:2px;text-align:center}#rlv img{width:44px!important;height:44px!important;display:block}
#rlv .on{background:#ffb21e;color:#3a1500}`;
document.head.append(css);
const lv = document.createElement('div');
lv.id = 'rlv';
for (let i = 1; i <= 5; i++) {
  const d = document.createElement('div'), img = new Image();
  img.src = '/rocket' + i + '.webp';
  img.alt = '';
  d.append(img, 'Lv.' + i);
  lv.append(d);
}
$('rbox').append(lv);
const sync = () => {
  $('rbar').style.setProperty('--p', $('rfill').style.width || '0%');
  [...lv.children].forEach((d, i) => d.classList.toggle('on', ($('rimg').getAttribute('src') || '').includes('rocket' + (i + 1) + '.')));
};
new MutationObserver(sync).observe($('rfill'), { attributes: true });
new MutationObserver(sync).observe($('rimg'), { attributes: true });
})();
// Rocket screen: round, countdown, reward tabs, Rocket King
(() => {
const css = document.createElement('style');
css.textContent = `#rtitle{display:none}#rimg{margin:6px auto 20px;height:200px!important}
#rhead{text-align:center;font:italic bold 20px sans-serif;text-shadow:0 0 10px #ff5ce1}
#rhead button{padding:4px 14px;margin:6px}#rhead b{display:inline-block;width:42px;line-height:42px;border-radius:50%;background:#a12fd0;font-style:normal}
#rcd{font-size:12px;margin-bottom:8px}#rtabs{display:flex;justify-content:space-around;margin-top:8px}
#rtabs button{font-size:13px;padding:6px 8px}#rtabs .on{background:#ffb21e;color:#3a1500}
#rcards{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
#rcards div{background:#7b2cf0;border:1px solid #fff6;border-radius:12px;padding:10px 2px;font-size:12px}
#rking{background:linear-gradient(90deg,#9b3cf5,#5b1fc0);border-radius:14px;padding:10px;margin-top:8px}`;
document.head.append(css);
const el = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; return d; };
const head = el('rhead', 'Higher Round, Richer Rewards<br><button>«</button><b></b><button>»</button>');
const cd = el('rcd', '');
const tabs = el('rtabs', ''), cards = el('rcards', ''), king = el('rking', '');
$('rimg').before(head);
$('rimg').after(cd);
$('rgifts').before(tabs, cards, king);
let now = { level: 0, round: 1, top: [] }, view = 1, tab = 0;
function paint() {
  head.querySelector('b').textContent = view;
  $('rimg').style.visibility = view === now.round ? 'visible' : 'hidden';
  [...tabs.children].forEach((b, i) => b.classList.toggle('on', i === tab));
  cards.innerHTML = ['⭐ XP', '🖼️ Frame', '🚀 Mini'].map(x => '<div>' + x + '<br>जल्द</div>').join('');
  king.textContent = '👑 Rocket King: ' + (now.top.length ? now.top.map((t, i) => (i + 1) + '. ' + t.name).join('  ') : 'अभी कोई नहीं');
}
['Top1', 'Top2', 'Top3', 'In Room'].forEach((name, i) => {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => { tab = i; paint(); };
  tabs.append(b);
});
const [prev, next] = head.querySelectorAll('button');
prev.onclick = () => { view = view > 1 ? view - 1 : 12; paint(); };
next.onclick = () => { view = view % 12 + 1; paint(); };
setInterval(() => {
  const left = 86400 - Math.floor((Date.now() + 19800000) / 1000) % 86400;
  cd.textContent = 'Reset countdown: ' + [left / 3600, left / 60 % 60, left % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(' : ');
}, 1000);
const old = connect;
connect = () => { old(); socket.on('rocket', v => { now = v; view = v.round; paint(); }); };
paint();
})();
