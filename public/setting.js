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
    document.querySelector('header b').textContent = 'Yaro Pro';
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

// 🎁 Gift box
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #gopen { position: fixed; left: 12px; bottom: 90px; z-index: 5; width: 52px; height: 52px; border: 0; border-radius: 50%; font-size: 28px; }
  #gbox { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; max-height: 62%; display: flex; flex-direction: column; gap: 10px; padding: 12px; background: #10172b; color: #fff; border-radius: 20px 20px 0 0; }
  #gbox button, #gbox select { border: 1px solid transparent; border-radius: 16px; padding: 6px 12px; background: #222c47; color: #fff; }
  #gbox .row { display: flex; gap: 8px; align-items: center; overflow-x: auto; flex: none; }
  #gbox .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; overflow-y: auto; }
  #gbox .grid button { font-size: 12px; padding: 6px 2px; background: none; }
  #gbox .grid b { display: block; font-size: 34px; }
  #gbox button.on { border-color: #00d9d0; background: #1d3a50; }
  #gbox #gsend { background: #00d9d0; margin-left: auto; }
  .gfly { position: fixed; z-index: 60; font-size: 96px; pointer-events: none; transform: translate(-50%, -50%); }`;
  document.head.append(css);
  const short = n => n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? +(n / 1e3).toFixed(1) + 'K' : n;
  const make = (tag, parent, text = '', cls = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.append(e);
    return e;
  };

  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    let taken = {}, box, money;
    const open = make('button', document.body, '🎁');
    open.id = 'gopen';
    const close = () => { box?.remove(); box = null; };
    const show = n => { if (money) money.textContent = '🪙 ' + n.toLocaleString('en-IN'); };
    sock.on('seats', s => { taken = s; });
    sock.on('wallet', show);
    sock.on('disconnect', () => { close(); open.remove(); });

    open.onclick = () => sock.emit('gifts', tabs => {
      close();
      box = make('div', document.body);
      box.id = 'gbox';
      const top = make('div', box, '', 'row');
      make('span', top, 'किसे:');
      const to = make('select', top);
      to.add(new Option('सबको (All)', 'all'));
      for (const [n, p] of Object.entries(taken)) to.add(new Option((+n ? 'Seat ' + n : 'Host') + ': ' + p.name, n));
      const x = make('button', top, '✖');
      x.style.marginLeft = 'auto';
      x.onclick = close;
      const bar = make('div', box, '', 'row');
      const grid = make('div', box, '', 'grid');
      let pick;
      const showTab = name => {
        pick = null;
        for (const b of bar.children) b.className = b.textContent === name ? 'on' : '';
        grid.textContent = '';
        tabs[name].forEach(([icon, label, price], i) => {
          const b = make('button', grid);
          make('b', b, icon);
          make('div', b, label);
          make('small', b, '🪙 ' + short(price));
          b.onclick = () => {
            for (const c of grid.children) c.className = '';
            b.className = 'on';
            pick = { tab: name, i };
          };
        });
      };
      for (const name of Object.keys(tabs)) make('button', bar, name).onclick = () => showTab(name);
      const foot = make('div', box, '', 'row');
      money = make('span', foot);
      post('/wallet', { session }).then(r => show(r.coins)).catch(() => {});
      const qty = make('select', foot);
      for (const n of [1, 10, 99]) qty.add(new Option('×' + n, n));
      const send = make('button', foot, 'Send');
      send.id = 'gsend';
      send.onclick = () => {
        if (!pick) return alert('पहले gift चुनें');
        sock.emit('sendgift', { ...pick, qty: +qty.value, to: to.value === 'all' ? 'all' : +to.value });
      };
      showTab(Object.keys(tabs)[0]);
    });

    sock.on('gifted', ({ icon, to }) => {
      const e = make('div', document.body, icon, 'gfly');
      const r = to === 'all' ? null : $('seats').children[to]?.getBoundingClientRect();
      const end = { left: r ? r.left + r.width / 2 + 'px' : '50%', top: r ? r.top + r.height / 2 + 'px' : '35%' };
      e.animate([
        { left: '50%', top: '100%', scale: '0.3' },
        { left: '50%', top: '50%', scale: '1.5', offset: 0.5 },
        { ...end, scale: r ? '0.5' : '1.8' }
      ], { duration: 1800, fill: 'forwards' });
      setTimeout(() => e.remove(), 2200);
    });
  };
})();
