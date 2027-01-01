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
let wanted = null; // profile card से चुना user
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
    let box, money;
    const open = make('button', document.body, '🎁');
    open.id = 'gopen';
    const close = () => { box?.remove(); box = null; };
    const show = n => { if (money) money.textContent = '🪙 ' + n.toLocaleString('en-IN'); };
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
      sock.emit('people', list => {
        for (const p of list) to.add(new Option(p.id === sock.id ? p.name + ' (मैं)' : p.name, p.id));
        if (wanted) to.value = wanted;
        wanted = null;
      });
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
        sock.emit('sendgift', { ...pick, qty: +qty.value, to: to.value });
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

// Room setup: नीचे की पट्टी, ⏻ menu, profile card
addEventListener('DOMContentLoaded', () => {
  const css = document.createElement('style');
  css.textContent = `
  button[aria-label="Animal Greedy"], button[aria-label="Dragon Vault"] { display: none; }
  footer { display: flex; align-items: center; gap: 4px; padding-left: 8px; padding-right: 8px; }
  footer #text { flex: 1 1 80px; width: 80px; min-width: 0; padding: 10px; }
  footer button, footer #gopen { position: static; flex: none; width: 38px; height: 38px; padding: 0; border-radius: 50%; font-size: 18px; }
  footer #mic, footer #rocketBtn { display: none; }
  footer #gopen { background: linear-gradient(135deg, #5ee8a0, #19a8f0); }
  footer #send { display: none; }
  footer.typing button { display: none; }
  footer.typing #send { display: block; }
  .sheet { position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; background: #0008; }
  .sheet.top { align-items: flex-start; justify-content: space-around; padding-top: 40px; }
  .sheet.top button, #back { width: 72px; height: 72px; border: 0; border-radius: 50%; background: #ffffff30; color: #fff; font-size: 30px; }
  .sheet .card2 { width: 100%; background: #fff; color: #222; border-radius: 22px 22px 0 0; overflow: hidden; text-align: center; padding-bottom: 16px; }
  .sheet .pcov { height: 130px; background: linear-gradient(#27a7e0, #8fe3f0 65%, #ffe2a8); }
  .sheet .pic { width: 100px; height: 100px; margin: -50px auto 8px; border-radius: 50%; border: 4px solid #e9b949; background: #ff8a3d center / cover; color: #fff; font-size: 42px; line-height: 100px; }
  .sheet .row { display: flex; gap: 10px; justify-content: center; padding: 14px 16px 0; flex-wrap: wrap; }
  .sheet .row button { border: 0; border-radius: 30px; padding: 14px 22px; background: #00d9d0; color: #fff; font-size: 16px; }
  #back { position: fixed; right: 14px; bottom: 90px; z-index: 30; background: #6a4cff; }`;
  document.head.append(css);

  const el = (tag, parent, text = '', cls = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.append(e);
    return e;
  };
  const sheet = cls => {
    const s = el('div', document.body, '', 'sheet ' + cls);
    s.onclick = e => { if (e.target === s) s.remove(); };
    return s;
  };
  const button = (parent, label, action) => {
    const b = el('button', parent, label);
    b.onclick = () => { b.closest('.sheet')?.remove(); action(); };
    return b;
  };
  const menu = items => {
    const card = el('div', sheet(''), '', 'card2');
    const row = el('div', card, '', 'row');
    items.forEach(([label, action]) => button(row, label, action));
  };
  const game = name => document.querySelector(`[aria-label="${name}"]`)?.click();

  const foot = document.querySelector('footer');
  const text = $('text');
  text.placeholder = 'Say Hi';
  foot.prepend(text);
  text.addEventListener('input', () => foot.classList.toggle('typing', !!text.value));
  $('send').addEventListener('click', () => foot.classList.remove('typing'));
  const add = (icon, action) => {
    const b = el('button', foot, icon);
    b.onclick = action;
    return b;
  };
  add('🔔', () => alert($('status').title || 'कोई नया notice नहीं'));
  add('▦', () => menu([
    ['⚙️ Settings', () => $('gear').hidden ? alert('Settings सिर्फ़ मालिक के लिए है') : $('gear').click()],
    ['🚀 रॉकेट', () => document.getElementById('rfloat').click()],
    ['🧧 Lucky Pocket', () => menu([[10000, '10K'], [50000, '50K'], [500000, '500K'], [1000000, '1M']]
      .map(([n, label]) => ['🧧 ' + label, () => socket?.emit('pocket', n)]))]
  ]));
  add('🎮', () => menu([
    ['🎰 Animal Greedy', () => game('Animal Greedy')],
    ['🐉 Dragon Vault', () => game('Dragon Vault')]
  ]));
  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    foot.append($('gopen'));
  };

  // ⏻: छोटा करें या बाहर निकलें
  const back = el('button', document.body, '🎙️');
  back.id = 'back';
  back.hidden = true;
  const restore = () => { back.hidden = true; if (socket) $('start').hidden = true; };
  back.onclick = restore;
  $('leave').textContent = '⏻';
  const exit = () => { if (socket) leaveRoom(); };
  $('leave').onclick = () => {
    const s = sheet('top');
    button(s, '↙', () => { $('start').hidden = false; back.hidden = false; }).title = 'छोटा करें';
    button(s, '⏻', exit).title = 'बाहर निकलें';
  };
  // छोटा किए room के रहते दूसरा room खोलें, तो पहला छोड़ दें
  $('start').addEventListener('click', e => {
    if (!back.hidden && e.target.closest('#list, #enter, #create, #join')) { back.hidden = true; exit(); }
  }, true);

  // भरी seat दबाने पर profile card
  $('seats').addEventListener('click', e => {
    const seat = e.target.closest('#seats > *');
    const n = [...$('seats').children].indexOf(seat);
    const p = seats[n];
    if (!p || !socket) return;
    e.stopPropagation();
    const card = el('div', sheet(''), '', 'card2');
    el('div', card, '', 'pcov');
    const pic = el('div', card, '', 'pic');
    if (!p.photo) pic.textContent = (p.name || '?')[0];
    if (p.photo) pic.style.backgroundImage = `url("${p.photo}")`;
    el('h3', card, p.name);
    el('small', card, (n ? 'Seat ' + n : 'Host') + (p.uid ? ' · ID: ' + p.uid : ''));
    const row = el('div', card, '', 'row');
    if (p.id === socket.id) button(row, 'Mic छोड़ें', () => { micOn = false; socket.emit('unseat'); });
    if (p.id === socket.id) button(row, 'Mic चालू / बंद', () => $('mic').click());
    button(row, '🎁 Gift', () => {
      wanted = p.id;
      $('gopen').click();
    });
  }, true);
});

// 🧧 Lucky Pocket आने पर खोलने का button
addEventListener('DOMContentLoaded', () => {
  const list = document.createElement('div');
  list.style.cssText = 'position:fixed;left:12px;right:12px;top:80px;z-index:25;display:grid;gap:8px';
  document.body.append(list);
  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    sock.on('pocket', ({ id, name, amount }) => {
      const b = document.createElement('button');
      b.dataset.id = id;
      b.textContent = `🧧 ${name} का ${amount.toLocaleString('en-IN')} वाला Lucky Pocket · खोलें`;
      b.style.cssText = 'padding:14px;border:2px solid #ffd369;border-radius:30px;background:#d92b3a;color:#fff;font-size:15px';
      b.onclick = () => { b.remove(); sock.emit('grab', id); };
      list.append(b);
    });
    sock.on('pocketend', id => list.querySelector(`[data-id="${id}"]`)?.remove());
    sock.on('disconnect', () => list.replaceChildren());
  };
});

// फ़ोन का Back button: app से बाहर फेंकने के बजाय एक कदम पीछे
(() => {
  const guard = () => { if (!history.state?.guard) history.pushState({ guard: 1 }, ''); };
  // Chrome तभी मानता है जब user के tap के बाद जोड़ा जाए
  addEventListener('click', guard, true);

  function goBack() {
    const shown = id => { const e = document.getElementById(id); return e && !e.hidden ? e : null; };
    const over = document.querySelector('.sheet') || shown('gbox') || shown('setbox');
    if (over) return over.remove(), true;
    const frame = document.querySelector('iframe[src$=".html"]');
    if (frame) return frame.parentElement.querySelector('button').click(), true;
    const rocket = shown('rbox');
    if (rocket) return rocket.hidden = true, true;
    if (typeof socket !== 'undefined' && socket && shown('start') === null) return $('leave').click(), true;
    if (shown('login') === null && shown('joinbox') === null) return $('navRooms').click(), true;
    return false;
  }

  addEventListener('popstate', () => {
    if (history.state?.guard) return;
    if (goBack()) return guard();
    const tip = document.createElement('div');
    tip.textContent = 'बाहर जाने के लिए Back दोबारा दबाएँ';
    tip.style.cssText = 'position:fixed;left:24px;right:24px;bottom:100px;z-index:60;padding:12px;border-radius:24px;text-align:center;background:#000c;color:#fff';
    document.body.append(tip);
    setTimeout(() => tip.remove(), 2000);
  });
})();
