// 🎰 Animal Greedy (free points)
(() => {
const btn = document.createElement('button');
btn.textContent = '🎰';
btn.setAttribute('aria-label', 'Animal Greedy');
btn.style.cssText = 'position:fixed;right:12px;bottom:220px;z-index:5;width:60px;height:60px;border-radius:50%;font-size:30px';
btn.hidden = true;
let box;
const close = () => { box?.remove(); box = null; };
const open = src => {
  close();
  box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:8;background:#1a0707;display:flex;flex-direction:column';
  const x = document.createElement('button');
  x.textContent = '✖ Room में वापस';
  x.onclick = close;
  const f = document.createElement('iframe');
  f.src = src;
  f.style.cssText = 'flex:1;width:100%;border:0';
  box.append(x, f);
  document.body.append(box);
};
btn.onclick = () => open('/greedy.html');
const btn2 = btn.cloneNode();
btn2.textContent = '🐉';
btn2.setAttribute('aria-label', 'Dragon Vault');
btn2.style.bottom = '290px';
btn2.onclick = () => open('/dragon.html');
const btn3 = btn.cloneNode();
btn3.textContent = '🍕';
btn3.setAttribute('aria-label', 'Greedy Pro');
btn3.style.bottom = '360px';
btn3.onclick = () => open('/greedypro.html');
document.body.append(btn, btn2, btn3);
window.getSession = () => session;
const oldConnect = connect, oldLeave = leaveRoom;
connect = () => { oldConnect(); socket.on('rocket', () => { btn.hidden = btn2.hidden = btn3.hidden = false; }); };
leaveRoom = m => { btn.hidden = btn2.hidden = btn3.hidden = true; close(); oldLeave(m); };
})();
