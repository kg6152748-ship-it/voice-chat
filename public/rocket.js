(() => {
const IMG = [1, 2, 3, 4, 5].map(n => '/rocket' + n + '.webp');
const REWARDS = [[4000, 60000, true], [2000, 30000, true], [1000, 10000, false]];
const css = document.createElement('style');
css.textContent = `
#rfloat{position:fixed;right:8px;bottom:120px;z-index:5;width:72px;padding:4px;background:none;border:0}
#rfloat img{display:block;width:64px;height:64px;object-fit:contain}
#rmini{display:block;height:8px;margin-top:4px;border-radius:8px;overflow:hidden;background:#0008}#rmini i{display:block;height:100%;width:0;background:#4ff0c4}
#rfloat[hidden],#rbox[hidden]{display:none}
#rbox{position:fixed;inset:0;z-index:35;overflow:auto;padding:12px;text-align:center;color:#fff;background:linear-gradient(#12063a,#3a1478 55%,#6a1fd0)}
#rbox button{border:0;border-radius:20px;padding:8px 14px;background:#a23be8;color:#fff}
#rbox h2{margin:6px 0;color:#ffe3a3;font-style:italic}
#rround{display:inline-block;width:48px;line-height:48px;border-radius:50%;border:3px solid #ff8be8;font-size:24px}
#rstage{display:grid;grid-template-columns:62px 1fr 44px;align-items:center;gap:6px;margin-top:8px}
#rlv div{font-size:11px;opacity:.5}#rlv div.on{opacity:1;color:#ffd369}#rlv img{width:42px;height:42px;object-fit:contain}
#rimg{width:100%;height:220px;object-fit:contain;filter:drop-shadow(0 20px 25px #8ff)}
#rtube{position:relative;height:200px;width:26px;margin:auto;border:3px solid #ddd;border-radius:20px;overflow:hidden}
#rfill{position:absolute;bottom:0;left:0;right:0;height:0;background:linear-gradient(#ff8be8,#7b2cff)}
.rcards{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0;min-height:80px}
.rcards div{background:#7b2cff;border:2px solid #d9b3ff;border-radius:12px;padding:8px;min-width:68px;font-size:12px}.rcards b{display:block;font-size:30px}
#rtabs button.on{background:#ffb52e;color:#3a2500}
#rking{display:flex;justify-content:space-around;align-items:flex-end;background:#0004;border-radius:16px;padding:10px;font-size:12px}
.rava{width:48px;height:48px;margin:auto;border-radius:50%;border:3px solid #ffd369;background:#ff8a3d center/cover;line-height:48px;font-size:22px}
#seats .circle.vip{border:3px solid #ffd369!important;box-shadow:0 0 14px 4px #ffb52e}
#rfly{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden;background:linear-gradient(#1a0b4ecc,#0b2a55ee);color:#ffd369;text-align:center}
#rfly *{position:absolute}
#rfly .rship{left:10%;width:80%;top:22%;height:52%;animation:rin3d 2s ease-out,rshake .12s 2s 33 alternate,rgo 1.5s 6s ease-in forwards}
#rfly .rship img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 22px #7df)}
#rfly .flame{left:43%;top:90%;width:14%;height:45%;border-radius:50%;background:linear-gradient(#fff,#4cf,transparent);filter:blur(6px);animation:rfl .15s infinite alternate}
#rfly .ring{left:5%;top:35%;width:90%;height:18%;border-radius:50%;border:6px solid #fff;box-shadow:0 0 18px 6px #8df;opacity:0;animation:rring 1.2s ease-in 2}
#rfly .ray{top:-40%;width:3px;height:40%;background:linear-gradient(transparent,#cff,transparent);animation:rray .8s linear infinite}
#rfly .cnt{top:6%;width:100%;font:bold 80px serif;text-shadow:0 0 20px #fa0;animation:rpop 1s}
#rfly .gift{top:-12%;font-size:46px;animation:rfall 2s ease-in forwards}
#rfly .puff{bottom:-60px;width:110px;height:110px;border-radius:50%;background:radial-gradient(#fff,#8cf8 45%,transparent 70%);animation:rpuff 1.6s ease-out infinite}
#rfly .spark{bottom:0;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 10px 3px #fc4;animation:rspark 1.2s ease-out infinite}
@keyframes rpuff{from{transform:scale(.4);opacity:.9}to{transform:translate(var(--x),-90px) scale(2);opacity:0}}
@keyframes rspark{to{transform:translate(var(--x),-45dvh);opacity:0}}
#rfly b{z-index:1;bottom:3%;left:12px;right:12px;font-size:16px}
@keyframes rin3d{from{transform:translateY(80%) scale(.3) rotateY(720deg)}}
@keyframes rshake{from{translate:-2px 0}to{translate:2px 0}}
@keyframes rgo{to{transform:translateY(-140dvh)}}
@keyframes rfl{to{transform:scaleY(1.4)}}
@keyframes rring{0%{opacity:1;transform:translateY(-30dvh) scale(.4)}100%{opacity:0;transform:translateY(40dvh) scale(1.4)}}
@keyframes rray{to{transform:translateY(360%)}}
@keyframes rpop{from{transform:scale(2.5);opacity:0}}
@keyframes rfall{to{transform:translateY(125dvh) rotate(360deg)}}
#rentry{position:fixed;left:12px;right:12px;top:30%;z-index:44;padding:14px;border-radius:30px;text-align:center;color:#3a2500;font-weight:bold;background:linear-gradient(90deg,#ffd369,#fff2c2,#ffb52e);animation:rin 3s forwards;pointer-events:none}
@keyframes rin{0%{transform:translateX(110%)}15%,85%{transform:translateX(0)}100%{transform:translateX(-110%)}}`;
document.head.append(css);
const box = document.createElement('div');
box.id = 'rbox';
box.hidden = true;
box.innerHTML = `<div style="display:flex;justify-content:space-between"><button id="rclose">✖</button>
  <span><button id="rrec">Record ›</button> <button id="rset">⚙️</button> <button id="rhelp">?</button></span></div>
  <h2>Higher Round,<br>Richer Rewards</h2><span id="rround"></span>
  <div id="rstage"><div id="rlv"></div><img id="rimg" alt="रॉकेट"><div><div id="rtube"><div id="rfill"></div></div><span id="rpct"></span></div></div>
  <div id="rnum"></div><div>Reset countdown: <b id="rtime"></b></div>
  <div id="rtabs"></div><div class="rcards" id="rcards"></div>
  <h3 style="color:#ffd369;margin:6px">Rocket King</h3><div id="rking"></div><div id="rmine"></div>`;
document.body.append(box);
$('rocketBtn').remove();
const float = document.createElement('button');
float.id = 'rfloat';
float.hidden = true;
float.setAttribute('aria-label', 'रॉकेट खोलें');
float.innerHTML = '<img alt=""><span id="rmini"><i></i></span>';
document.body.append(float);

const make = (tag, parent, text = '', cls = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  parent.append(e);
  return e;
};
const num = n => n.toLocaleString('en-IN');
let v, tab = 0, anim = true, lastTop = [];
try { anim = localStorage.getItem('rocketAnim') !== 'off'; } catch (e) {}

function cards() {
  const c = $('rcards');
  c.textContent = '';
  [...$('rtabs').children].forEach((b, i) => { b.className = i === tab ? 'on' : ''; });
  if (!v) return;
  if (tab === 3) {
    if (!v.top.length) make('p', c, 'अभी किसी ने gift नहीं भेजा');
    v.top.forEach((t, i) => make('div', c, `${i + 1}. ${t.name} · ${num(t.coins)}`));
    return;
  }
  const [coins, xp, vip] = REWARDS[tab];
  const list = [['🪙', 'x' + num(coins * (v.level + 1))], ['⭐', 'XP ' + num(xp * (v.level + 1))]];
  if (vip) list.push(['🖼️', 'Frame 1 दिन'], ['🚘', 'Entry 1 दिन']);
  for (const [icon, label] of list) {
    const d = make('div', c);
    make('b', d, icon);
    make('span', d, label);
  }
}
['Top1', 'Top2', 'Top3', 'In Room'].forEach((name, i) => { make('button', $('rtabs'), name).onclick = () => { tab = i; cards(); }; });

function draw(view) {
  v = view;
  const pct = Math.min(100, Math.floor(v.n / v.goal * 100)) + '%';
  $('rround').textContent = v.round;
  $('rimg').src = IMG[v.level];
  $('rfill').style.height = pct;
  $('rpct').textContent = pct;
  $('rnum').textContent = num(v.n) + ' / ' + num(v.goal) + ' coins';
  const lv = $('rlv');
  lv.textContent = '';
  for (let i = 4; i >= 0; i--) {
    const d = make('div', lv, '', i === v.level ? 'on' : '');
    make('img', d).src = IMG[i];
    make('div', d, 'Lv.' + (i + 1));
  }
  const king = $('rking');
  king.textContent = '';
  for (const i of [1, 0, 2]) {
    const t = (v.top.length ? v.top : lastTop)[i]; // नए round में पिछले विजेता
    const d = make('div', king);
    make('div', d, '👑' + (i + 1));
    const a = make('div', d, t?.photo ? '' : t ? t.name[0] : '?', 'rava');
    if (t?.photo) a.style.backgroundImage = `url("${t.photo}")`;
    make('div', d, t ? t.name : 'खाली');
    make('div', d, t ? num(t.coins) : '');
  }
  cards();
  float.hidden = false;
  float.firstChild.src = IMG[v.level];
  float.querySelector('i').style.width = pct;
}

function popup(title, lines) {
  const d = make('div', box);
  d.style.cssText = 'position:fixed;inset:15% 16px;overflow:auto;background:#2a0f5c;border:2px solid #d9b3ff;border-radius:18px;padding:16px';
  make('h3', d, title);
  for (const line of lines) make('p', d, line);
  make('button', d, 'बंद करें').onclick = () => d.remove();
  return d;
}
$('rrec').onclick = () => socket?.emit('rinfo', ({ log }) => popup('रॉकेट Record', log.length ? log.map(l =>
  `${new Date(l.at).toLocaleString('hi-IN')} · Round ${l.round} Lv.${l.level + 1} · ` +
  l.top.map((t, i) => `Top${i + 1} ${t.name} (+${num(t.win)} coins)`).join(', ')) : ['अभी कोई रॉकेट नहीं उड़ा']));
$('rset').onclick = () => {
  const d = popup('Setting', []);
  const b = make('button', d);
  const label = () => { b.textContent = 'रॉकेट animation: ' + (anim ? 'चालू' : 'बंद'); };
  b.onclick = () => {
    anim = !anim;
    try { localStorage.setItem('rocketAnim', anim ? 'on' : 'off'); } catch (e) {}
    label();
  };
  label();
};
$('rhelp').onclick = () => popup('नियम', [
  'Gift भेजने से रॉकेट भरता है। 100% होने पर उड़ता है।',
  'Top1 और Top2: coins, XP, frame और entry। Top3: coins और XP।',
  'हर रात 12 बजे रॉकेट reset होता है।']);
const open = () => {
  box.hidden = false;
  socket?.emit('rinfo', ({ perk }) => { $('rmine').textContent = 'आपका XP: ' + num(perk.xp); });
};
float.onclick = open;
$('rclose').onclick = () => { box.hidden = true; };
setInterval(() => {
  const s = 86400 - Math.floor((Date.now() + 19800000) / 1000) % 86400;
  $('rtime').textContent = [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(' : ');
}, 1000);

function launch({ level, top }) {
  lastTop = top;
  if (v) draw(v);
  const text = '🚀 रॉकेट उड़ा! ' + top.map((t, i) => `Top${i + 1} ${t.name}: +${num(t.win)} coins, ${num(t.xp)} XP${t.vip ? ', Frame, Entry' : ''}`).join(' · ');
  addMessage({ text });
  if (anim) show(level, text);
}
// आवाज़: कोई audio फ़ाइल नहीं चाहिए
let ac;
const audioOn = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); };
addEventListener('pointerdown', audioOn);
function tone(type, f1, f2, at, len, vol) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + len);
}
function whoosh(at, len, f1, f2, vol) {
  const buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate);
  buf.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
  n.buffer = buf;
  f.frequency.setValueAtTime(f1, t);
  f.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(.001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + len / 3);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  n.connect(f).connect(g).connect(ac.destination);
  n.start(t);
}
function show(level, text) {
  $('rfly')?.remove();
  const fly = make('div', document.body);
  fly.id = 'rfly';
  for (let i = 0; i < 14; i++) {
    const r = make('i', fly, '', 'ray');
    r.style.left = Math.random() * 100 + '%';
    r.style.animationDelay = -Math.random() + 's';
  }
  const ship = make('div', fly, '', 'rship');
  make('i', ship, '', 'flame');
  make('img', ship).src = IMG[level];
  make('i', fly, '', 'ring');
  for (let i = 0; i < 50; i++) {
    const e = make('i', fly, '', i < 20 ? 'puff' : 'spark');
    e.style.left = i < 20 ? `calc(${i * 5}% - 40px)` : 30 + Math.random() * 40 + '%';
    e.style.setProperty('--x', (Math.random() - .5) * 240 + 'px');
    e.style.animationDelay = Math.random() * 1.5 + 's';
  }
  make('b', fly, text);
  const sound = typeof soundOn === 'undefined' || soundOn;
  if (sound) try {
    audioOn();
    tone('sawtooth', 50, 220, 0, 6, .12); // engine
    for (let i = 0; i < 6; i++) tone('sine', 880, 870, i, .25, .3); // beep
    whoosh(0, 6, 150, 600, .3); // गड़गड़ाहट
    whoosh(5.8, 2.5, 300, 6000, .6); // उड़ान की सरसराहट
    for (let i = 0; i < 24; i++) tone('sine', 2000 + Math.random() * 2000, 1500, 6 + Math.random() * 2.5, .2, .08); // चमक
    tone('sawtooth', 120, 1600, 6, 1.4, .25); // उड़ान
    [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 6.2 + i * .15, .6, .25));
  } catch (e) {}
  const cnt = make('div', fly);
  for (let i = 0; i < 6; i++) setTimeout(() => {
    if (!fly.isConnected) return;
    const n = make('div', cnt, String(6 - i), 'cnt');
    setTimeout(() => n.remove(), 950);
    if (sound && window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(String(6 - i)));
  }, i * 1000);
  setTimeout(() => {
    for (let i = 0; i < 16; i++) {
      const g = make('i', fly, '🎁', 'gift');
      g.style.left = Math.random() * 88 + '%';
      g.style.animationDelay = Math.random() + 's';
    }
  }, 5500);
  setTimeout(() => fly.remove(), 8800);
}
function entry(name) {
  const d = make('div', document.body, '🚘 ' + name + ' की शानदार Entry!');
  d.id = 'rentry';
  setTimeout(() => d.remove(), 3000);
}
const oldDraw = drawSeats;
drawSeats = () => {
  oldDraw();
  for (const [n, p] of Object.entries(seats)) if (p.vip) $('seats').children[n]?.querySelector('.circle')?.classList.add('vip');
};
const oldConnect = connect, oldLeave = leaveRoom;
connect = () => { oldConnect(); socket.on('rocket', draw); socket.on('launch', launch); socket.on('entry', entry); };
leaveRoom = m => { box.hidden = true; float.hidden = true; oldLeave(m); };
$('leave').onclick = () => { if (socket) leaveRoom(); };
})();
