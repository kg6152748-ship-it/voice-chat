// Room Setting panel (सिर्फ़ room के मालिक के लिए)
let seatMode = 9;

function wireSettings(sock) {
  const q = id => document.getElementById(id);
  let now, pass;
  sock.on('settings', s => {
    now = s;
    seatMode = s.mode;
    document.querySelector('header b').textContent = s.name;
    q('chat').dataset.room = s.name;
    drawSeats();
    q('gear').hidden = !s.host;
    q('gear').onclick = () => openPanel(sock, now);
    q('status').title = s.notice;
    if (s.notice) addMessage({ text: '📢 ' + s.notice });
  });
  sock.on('needpass', () => {
    pass = prompt(pass ? 'गलत password, दोबारा लिखें' : 'Room का password लिखें');
    if (!pass) return leaveRoom('Room पर lock है');
    sock.emit('join', { session, room: roomId, pass });
  });
  sock.on('disconnect', () => {
    seatMode = 9;
    document.querySelector('header b').textContent = 'Dosti Room';
    q('gear').hidden = true;
    q('setbox')?.remove();
  });
}

function openPanel(sock, s) {
  document.getElementById('setbox')?.remove();
  const box = document.createElement('div');
  box.id = 'setbox';
  box.innerHTML = `<style>
    #setbox { position: fixed; left: 0; right: 0; bottom: 0; max-height: 75%; overflow-y: auto; z-index: 50;
      background: #fff; color: #222; border-radius: 20px 20px 0 0; padding: 16px; display: grid; gap: 8px; }
    #setbox input { width: 100%; box-sizing: border-box; padding: 10px; border: 0; border-radius: 20px; background: #eef0f5; color: #222; }
    #setbox button { padding: 12px; border: 0; border-radius: 12px; background: #eef0f5; color: #222; }
    #setbox button.on, #setbox #s_save { background: #00d9d0; color: #fff; }
    #setbox img { width: 80px; height: 80px; border-radius: 12px; object-fit: cover; justify-self: center; background: #eef0f5; }
    #setbox .dots { display: grid; gap: 4px; justify-content: center; margin-top: 4px; }
    #setbox .dots i { width: 14px; height: 14px; border-radius: 50%; background: #8a86b8; }
  </style>
  <b style="text-align:center">Room Setting</b>
  <img id="s_img" alt="Room photo बदलें"><input id="s_file" type="file" accept="image/*" hidden>
  <label>Room Name<input id="s_name" maxlength="30"></label>
  <label>Room Notice<input id="s_notice" maxlength="100"></label>
  <label>Welcome Message<input id="s_welcome" maxlength="100"></label>
  <label>गंदे शब्द (comma से अलग करें)<input id="s_banned" maxlength="200"></label>
  <label>Room password<input id="s_pass" type="password" maxlength="20"></label>
  <label><input id="s_unlock" type="checkbox" style="width:auto"> Lock हटाएँ</label>
  <span>Seat mode</span>
  ${[9, 13, 16, 21].map(m => `<button data-m="${m}"><b>${m} लोग</b><br>👑<span class="dots" style="grid-template-columns:repeat(${m > 13 ? 5 : 4},14px)">${'<i></i>'.repeat(m - 1)}</span></button>`).join('')}
  <button id="s_save">Save</button><button id="s_close">बंद करें</button>`;
  document.body.append(box);
  const q = id => box.querySelector('#s_' + id);
  for (const k of ['name', 'notice', 'welcome', 'banned']) q(k).value = s[k];
  q('pass').placeholder = s.locked ? 'Lock चालू है, बदलने के लिए नया लिखें' : 'खाली = कोई lock नहीं';
  if (s.photo) q('img').src = s.photo;
  let mode = s.mode, photo;
  const modes = box.querySelectorAll('[data-m]');
  const mark = () => modes.forEach(b => b.className = +b.dataset.m === mode ? 'on' : '');
  modes.forEach(b => b.onclick = () => { mode = +b.dataset.m; mark(); });
  mark();
  q('img').onclick = () => q('file').click();
  q('file').onchange = async () => {
    const pic = await createImageBitmap(q('file').files[0]);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const side = Math.min(pic.width, pic.height);
    c.getContext('2d').drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, 128, 128);
    q('img').src = photo = c.toDataURL('image/jpeg', 0.7);
  };
  q('close').onclick = () => box.remove();
  q('save').onclick = () => {
    sock.emit('settings', { name: q('name').value, notice: q('notice').value, welcome: q('welcome').value,
      banned: q('banned').value, pass: q('pass').value, unlock: q('unlock').checked, mode, photo });
    box.remove();
  };
}
