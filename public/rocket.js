(() => {
const IMG = ['/rocket1.webp', '/rocket2.webp', '/rocket3.webp', '/rocket4.webp', '/rocket5.webp'];
const css = document.createElement('style');
css.textContent = `#rfloat{position:fixed;right:8px;bottom:120px;z-index:5;width:72px;padding:4px;background:none;border:0}
#rfloat img{display:block;width:64px;height:64px;object-fit:contain;animation:rbob 2s ease-in-out infinite alternate}
#rmini{display:block;height:8px;margin-top:4px;border-radius:8px;overflow:hidden;background:#0008}#rmini i{display:block;height:100%%;width:0;background:#4ff0c4}
#rfloat[hidden]{display:none}@keyframes rbob{to{transform:translateY(-8px)}}
#rbox{position:fixed;left:0;right:0;bottom:0;max-height:85dvh;overflow:auto;z-index:6;background:#08263a;border-radius:20px 20px 0 0;padding:14px;text-align:center}
#rbox img,#rfly img{height:200px;max-width:100%;object-fit:contain}
#rbar{height:18px;border:2px solid #fff;border-radius:20px;overflow:hidden;margin:8px 0}#rfill{height:100%;background:#4ff0c4;width:0}
#rgifts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
#rfly{position:fixed;inset:0;z-index:9;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:#0009}
#rfly img{height:45dvh;animation:rup 3.5s ease-in forwards}#rfly b{font-size:20px;color:#ffc84a;padding:20px;text-align:center}
@keyframes rup{30%{transform:translateY(0)}100%{transform:translateY(-130dvh)}}`;
document.head.append(css);
const box = document.createElement('div');
box.id = 'rbox';
box.hidden = true;
box.innerHTML = '<button id="rclose">✖ बंद करें</button><h3 id="rtitle"></h3><img id="rimg" alt="रॉकेट"><div id="rbar"><div id="rfill"></div></div><div id="rnum"></div><div id="rtop"></div><div id="rgifts"></div>';
document.body.append(box);
$('rocketBtn').remove();
const float = document.createElement('button');
float.id = 'rfloat';
float.hidden = true;
float.setAttribute('aria-label', 'रॉकेट खोलें');
float.innerHTML = '<img alt=""><span id="rmini"><i></i></span>';
float.onclick = () => { box.hidden = false; };
document.body.append(float);
['🌹 10k', '💎 50k', '👑 1 लाख', '🏰 10 लाख'].forEach((label, i) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = () => socket?.emit('gift', i);
  $('rgifts').append(b);
});
const names = top => top.map((t, i) => 'Top ' + (i + 1) + ': ' + t.name + ' (' + t.coins.toLocaleString('en-IN') + ')').join(' · ');
function draw(v) {
  $('rtitle').textContent = 'राउंड ' + v.round + '/12 · Lv.' + (v.level + 1);
  $('rimg').src = IMG[v.level];
  $('rfill').style.width = Math.min(100, v.n / v.goal * 100) + '%';
  $('rnum').textContent = v.n.toLocaleString('en-IN') + ' / ' + v.goal.toLocaleString('en-IN') + ' practice coins';
  $('rtop').textContent = names(v.top);
  float.hidden = false;
  float.firstChild.src = IMG[v.level];
  float.querySelector('i').style.width = $('rfill').style.width;
}
function launch({ level, top }) {
  const fly = document.createElement('div');
  fly.id = 'rfly';
  const img = document.createElement('img');
  img.src = IMG[level];
  const text = document.createElement('b');
  text.textContent = '🚀 रॉकेट उड़ा! ' + names(top);
  fly.append(img, text);
  document.body.append(fly);
  setTimeout(() => fly.remove(), 4000);
}
const oldConnect = connect, oldLeave = leaveRoom;
connect = () => { oldConnect(); socket.on('rocket', draw); socket.on('launch', launch); };
leaveRoom = m => { box.hidden = true; float.hidden = true; oldLeave(m); };
$('leave').onclick = () => { if (socket) leaveRoom(); };
$('rclose').onclick = () => { box.hidden = true; };
})();
