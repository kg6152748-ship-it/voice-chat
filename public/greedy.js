// 🎰 Animal Greedy (free points)
(() => {
const btn = document.createElement('button');
btn.textContent = '🎰';
btn.setAttribute('aria-label', 'Animal Greedy');
btn.style.cssText = 'position:fixed;right:12px;bottom:220px;z-index:5;width:60px;height:60px;border-radius:50%;font-size:30px';
btn.hidden = true;
let box;
const close = () => { box?.remove(); box = null; };
btn.onclick = () => {
  close();
  box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:8;background:#1a0707;display:flex;flex-direction:column';
  const x = document.createElement('button');
  x.textContent = '✖ Room में वापस';
  x.onclick = close;
  const f = document.createElement('iframe');
  f.src = '/greedy.html';
  f.style.cssText = 'flex:1;width:100%;border:0';
  box.append(x, f);
  document.body.append(box);
};
document.body.append(btn);
window.getSession = () => session;
const oldConnect = connect, oldLeave = leaveRoom;
connect = () => { oldConnect(); socket.on('rocket', () => { btn.hidden = false; }); };
leaveRoom = m => { btn.hidden = true; close(); oldLeave(m); };
})();
