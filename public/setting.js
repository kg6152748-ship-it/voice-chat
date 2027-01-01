// Room Setting panel (सिर्फ़ room के मालिक के लिए)
let seatMode = 9;

// Theme और Music
const THEMES = { night: 'linear-gradient(#000,#1b1b3a)', pink: 'linear-gradient(#3a0a2e,#c0397b)', green: 'linear-gradient(#04231a,#138a66)' };
let song, songBtn;
function roomMusic(url) {
  if (song?.dataset.url === url) return;
  song?.pause(); songBtn?.remove(); song = songBtn = null;
  if (!url) return;
  song = new Audio(url);
  song.dataset.url = url;
  song.loop = true;
  song.volume = 0.3;
  songBtn = document.createElement('button');
  songBtn.style.cssText = 'position:fixed;right:12px;bottom:90px;z-index:5;width:52px;height:52px;border:0;border-radius:50%;font-size:24px';
  const show = () => songBtn.textContent = song.paused ? '🔇' : '🎵';
  song.onplay = song.onpause = show;
  songBtn.onclick = () => song.paused ? song.play().catch(show) : song.pause();
  show();
  document.body.append(songBtn);
  song.play().catch(show);
}

function wireSettings(sock) {
  sock.on('seatask', a => sock.emit('seatok', { id: a.id, ok: confirm(`${a.name} seat ${a.n + 1} पर जाना चाहते हैं। Permission दें?`) }));
  const q = id => document.getElementById(id);
  let now, pass;
  sock.on('settings', s => {
    now = s;
    seatMode = s.mode;
    document.body.style.background = THEMES[s.theme] || '';
    roomMusic(s.music);
    document.querySelector('header b').textContent = s.name + ' · ' + s.type;
    document.body.classList.toggle('fxoff', s.fxoff);
    q('chat').dataset.room = s.name;
    drawSeats();
    q('gear').hidden = !s.host;
    q('gear').onclick = () => openPanel(sock, now);
    q('status').title = s.notice;
    if (s.notice) addMessage({ text: '📢 ' + s.notice });
  });
  sock.on('clear', () => q('chat').replaceChildren());
  sock.on('needpass', () => {
    pass = prompt(pass ? 'गलत password, दोबारा लिखें' : 'Room का password लिखें');
    if (!pass) return leaveRoom('Room पर lock है');
    sock.emit('join', { session, room: roomId, pass });
  });
  sock.on('disconnect', () => {
    seatMode = 9;
    document.body.style.background = '';
    roomMusic('');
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
    #setbox select { width: 100%; padding: 10px; }
    #setbox input[type=checkbox] { width: auto; }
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
  <label>Room Type<select id="s_type"><option>Chat</option><option>Music</option><option>Friends</option><option>Game</option></select></label>
  <label>Mic mode<select id="s_micmode"><option value="open">Open (कोई भी बैठे)</option><option value="ask">Permission से</option></select></label>
  <label><input id="s_chatoff" type="checkbox"> Public chat बंद करें</label>
  <label><input id="s_fxoff" type="checkbox"> Gift effect बंद करें</label>
  <button id="s_clear">🧹 Clear screen</button>
  <label>Room password<input id="s_pass" type="password" maxlength="20"></label>
  <label><input id="s_unlock" type="checkbox" style="width:auto"> Lock हटाएँ</label>
  <label>Theme<select id="s_theme" style="width:100%;padding:10px"><option value="">Default</option><option value="night">Night</option><option value="pink">Pink</option><option value="green">Green</option></select></label>
  <label>Phone से गाना चुनें (10 MB तक)<input id="s_song" type="file" accept="audio/*"></label>
  <label>Music (mp3 का https link)<input id="s_music" maxlength="300"></label>
  <label id="s_adminrow">Administrator (9 अंकों की ID, comma से)<input id="s_admins" inputmode="text" maxlength="110"></label>
  <span>Seat mode</span>
  ${[9, 13, 16, 21].map(m => `<button data-m="${m}"><b>${m} लोग</b><br>👑<span class="dots" style="grid-template-columns:repeat(${m > 13 ? 5 : 4},14px)">${'<i></i>'.repeat(m - 1)}</span></button>`).join('')}
  <button id="s_save">Save</button><button id="s_close">बंद करें</button>`;
  document.body.append(box);
  const q = id => box.querySelector('#s_' + id);
  for (const k of ['name', 'notice', 'welcome', 'banned', 'theme', 'music', 'admins', 'type', 'micmode']) q(k).value = s[k];
  for (const k of ['chatoff', 'fxoff']) q(k).checked = s[k];
  q('clear').onclick = () => { sock.emit('clear'); box.remove(); };
  q('pass').placeholder = s.locked ? 'Lock चालू है, बदलने के लिए नया लिखें' : 'खाली = कोई lock नहीं';
  if (!s.owner) for (const e of [q('adminrow'), q('pass').parentElement, q('unlock').parentElement]) e.hidden = true;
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
  q('song').onchange = async () => {
    const f = q('song').files[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return alert('गाना 10 MB से छोटा चुनें');
    const res = await fetch('/music/' + roomId, { method: 'POST', headers: { 'Content-Type': f.type || 'audio/mpeg', 'x-session': session }, body: f }).catch(() => null);
    if (!res?.ok) return alert('गाना upload नहीं हुआ');
    q('music').value = (await res.json()).music;
    alert('गाना लग गया');
  };
  q('close').onclick = () => box.remove();
  q('save').onclick = () => {
    sock.emit('settings', { name: q('name').value, notice: q('notice').value, welcome: q('welcome').value,
      banned: q('banned').value, pass: q('pass').value, unlock: q('unlock').checked, mode, photo,
      theme: q('theme').value, music: q('music').value, admins: q('admins').value,
      type: q('type').value, micmode: q('micmode').value, chatoff: q('chatoff').checked, fxoff: q('fxoff').checked });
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
  .fxoff .gfly, .fxoff .gshow { display: none; }
  .gshow { position: fixed; inset: 0; z-index: 59; pointer-events: none; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #fff; background: radial-gradient(circle, #7b2cbfcc, #10072bcc 70%); animation: gfade 3.5s forwards; }
  .gshow b { font-size: 130px; animation: gpop 1s cubic-bezier(.2,1.6,.4,1), gswing 1.2s 1s ease-in-out infinite alternate; }
  .gshow span { font-size: 20px; font-weight: bold; padding: 0 16px; text-shadow: 0 2px 6px #000; }
  .gshow i { position: absolute; bottom: -40px; font-size: 28px; font-style: normal; animation: grise 2.6s linear forwards; }
  .lvup b { font-size: 80px; }
  .lvtag { display: block; font-size: 10px; color: #ffd369; font-weight: bold; }
  @keyframes gfade { 0%, 100% { opacity: 0; } 10%, 85% { opacity: 1; } }
  @keyframes gpop { from { transform: scale(0) rotate(-40deg); } }
  @keyframes gswing { to { transform: translateY(-18px) scale(1.08); } }
  @keyframes grise { to { transform: translateY(-110vh) rotate(360deg); } }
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

    // आवाज़: छोटी धुन + बोलकर बताना
    let ac;
    const sound = text => {
      if (document.querySelector('.fxoff')) return;
      try {
        ac ||= new (window.AudioContext || window.webkitAudioContext)();
        ac.resume();
        [523, 659, 784, 1047].forEach((f, i) => {
          const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.12;
          o.frequency.value = f;
          g.gain.setValueAtTime(0.2, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
          o.connect(g).connect(ac.destination);
          o.start(t);
          o.stop(t + 0.4);
        });
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'hi-IN';
        speechSynthesis.speak(u);
      } catch (e) {}
    };
    const banner = (icon, text, cls, extra) => {
      if (document.querySelector('.fxoff')) return;
      const s = make('div', document.body, '', 'gshow ' + cls);
      make('b', s, icon);
      make('span', s, text);
      for (let i = 0; i < 24; i++) {
        const p = make('i', s, extra[i % extra.length]);
        p.style.left = Math.random() * 95 + '%';
        p.style.animationDelay = Math.random() * 1.2 + 's';
      }
      setTimeout(() => s.remove(), 3600);
    };
    sock.on('levelup', ({ name, level }) => {
      banner('🏅', name + ' अब Level ' + level + ' पर!', 'lvup', ['⭐', '✨', '🎉']);
      sound('बधाई हो ' + name + ', आप लेवल ' + level + ' पर पहुँच गए');
    });

    sock.on('gifted', ({ icon, to, label, price, qty, from, target }) => {
      if (label) {
        if (price * qty >= 5000) banner(icon, from + ' ने ' + (target || 'सबको') + ' ' + label + ' ×' + qty + ' भेजा', '', [icon, '✨', '💖']);
        sound(from + ' ने ' + (target || 'सबको') + ' ' + label + ' भेजा');
      }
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
  button[aria-label="Animal Greedy"], button[aria-label="Dragon Vault"], button[aria-label="Greedy Pro"] { display: none; }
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
  const showPeople = () => socket?.emit('people', list => {
    const items = [];
    for (const p of list) {
      if (p.id === socket.id) continue;
      if (!window.isHost) { items.push([p.name, () => {}]); continue; }
      items.push(['निकालें: ' + p.name, () => socket.emit('kick', { id: p.id })]);
      items.push(['Block: ' + p.name, () => confirm(p.name + ' को block करें?') && socket.emit('kick', { id: p.id, block: true })]);
    }
    if (window.isHost) items.push(['सब Block हटाएँ', () => socket.emit('kick', { unblock: true })]);
    menu(items.length ? items : [['अभी और कोई नहीं है', () => {}]]);
  });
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
    ['👥 लोग', () => showPeople()],
    ['🚀 रॉकेट', () => document.getElementById('rfloat').click()],
    ['🧧 Lucky Pocket', () => menu([[10000, '10K'], [50000, '50K'], [500000, '500K'], [1000000, '1M']]
      .map(([n, label]) => ['🧧 ' + label, () => socket?.emit('pocket', n)]))]
  ]));
  add('🎮', () => menu([
    ['🎰 Animal Greedy', () => game('Animal Greedy')],
    ['🍕 Greedy Pro', () => game('Greedy Pro')],
    ['🐉 Dragon Vault', () => game('Dragon Vault')]
  ]));
  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    foot.append($('gopen'));
    sock.on('settings', s => { window.isHost = s.host; });
    sock.on('kicked', why => { leaveRoom(why); alert(why); });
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
    el('small', card, (n ? 'Seat ' + n : 'Host') + (p.uid ? ' · ID: ' + p.uid : '') + (p.level ? ' · Lv.' + p.level : ''));
    const row = el('div', card, '', 'row');
    if (p.id === socket.id) button(row, 'Mic छोड़ें', () => { micOn = false; socket.emit('unseat'); });
    if (p.id === socket.id) button(row, 'Mic चालू / बंद', () => $('mic').click());
    if (window.isHost && p.id !== socket.id) {
      button(row, 'निकालें', () => socket.emit('kick', { id: p.id }));
      button(row, 'Block', () => confirm(p.name + ' को block करें?') && socket.emit('kick', { id: p.id, block: true }));
    }
    button(row, '🎁 Gift', () => {
      wanted = p.id;
      $('gopen').click();
    });
  }, true);
});

// 🏅 seat पर level
addEventListener('DOMContentLoaded', () => {
  const old = drawSeats;
  drawSeats = () => {
    old();
    for (const [n, p] of Object.entries(seats)) {
      const seat = $('seats').children[n];
      if (!seat || !p.level) continue;
      const tag = document.createElement('small');
      tag.className = 'lvtag';
      tag.textContent = 'Lv.' + p.level;
      seat.append(tag);
    }
  };
});

// 🧧 Lucky Bag: पूरे app में पट्टी, room में Open box, फिर details
addEventListener('DOMContentLoaded', () => {
  const css = document.createElement('style');
  css.textContent = `
  #bags { position: fixed; left: 8px; right: 8px; top: 74px; z-index: 50; display: grid; gap: 6px; }
  #bags button { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border: 2px solid #ffc97a; border-radius: 40px; color: #fff; text-align: left; background: linear-gradient(90deg, #a3122f, #ff5a6e); }
  #bags span { flex: 1; min-width: 0; font-size: 13px; } #bags b { display: block; color: #ffe27a; font-size: 15px; }
  #bags em { font-style: normal; font-weight: bold; padding: 8px 18px; border-radius: 30px; color: #b3122f; background: linear-gradient(#ffe9b0, #ffc34d); }
  .lava { width: 44px; height: 44px; flex: none; border-radius: 50%; border: 2px solid #ffd369; background: #ff8a3d center/cover; display: flex; align-items: center; justify-content: center; color: #fff; }
  .lbag { position: fixed; inset: 0; z-index: 55; display: flex; align-items: center; justify-content: center; background: #000a; }
  .lcard { width: 78%; max-width: 320px; text-align: center; color: #fff; border-radius: 22px; padding: 26px 16px 14px; background: linear-gradient(#ff8a70, #ff3d66); border: 2px solid #ffd9a0; box-shadow: 0 0 40px #ffb34d; animation: lpop .35s cubic-bezier(.2,1.6,.4,1); }
  .lcard .lava { width: 74px; height: 74px; margin: 0 auto 10px; font-size: 30px; } .lcard h3 { color: #ffe27a; margin: 6px; }
  .lcard .open { width: 70%; margin: 34px 0 12px; padding: 14px; border: 0; border-radius: 40px; font-size: 22px; font-weight: bold; color: #d0123c; background: linear-gradient(#fff0c4, #ffc34d); }
  .lcard .more, .ltop button { border: 0; background: none; color: #ffe; }
  .lpage { position: absolute; inset: 0; overflow: auto; background: #fff; color: #222; text-align: center; }
  .ltop { height: 110px; text-align: left; padding: 12px; background: linear-gradient(#ff5a6e, #ff8a80); border-radius: 0 0 50% 50% / 0 0 45px 45px; }
  .ltop button { font-size: 28px; }
  .lpage .lava { margin: -24px auto 8px; } .lbig { font-size: 52px; font-weight: bold; color: #c8871a; margin: 10px; }
  .lrow { display: flex; align-items: center; gap: 12px; padding: 10px 16px; text-align: left; border-top: 1px solid #eee; }
  .lrow .lava { margin: 0; } .lrow span { flex: 1; } .lrow small { display: block; color: #999; }
  @keyframes lpop { from { transform: scale(.3); } }
  .lcard { position: relative; }
  .lcard .flap { position: absolute; left: -2px; right: -2px; top: -2px; height: 45%; z-index: 0; border-radius: 22px 22px 50% 50%; background: linear-gradient(#ffb08a, #ff6a70); border-bottom: 4px solid #ffd369; transform-origin: top; }
  .lcard > :not(.flap):not(.coin) { position: relative; z-index: 1; }
  .coin { position: absolute; left: 50%; top: 45%; z-index: 2; font-size: 30px; font-style: normal; pointer-events: none; animation: lfloat 2s ease-in-out infinite alternate; }
  .lcard.opening { animation: lshake .45s; }
  .lcard.opening .flap { animation: lflap .6s .45s forwards; }
  .lcard.opening .open { animation: lspin .5s linear infinite; }
  .lcard.opening .coin { animation: lburst 1.1s .5s ease-out forwards; }
  @keyframes lfloat { to { translate: 0 -14px; } }
  @keyframes lshake { 20%, 60% { rotate: -7deg; } 40%, 80% { rotate: 7deg; } }
  @keyframes lflap { to { transform: rotateX(160deg); } }
  @keyframes lspin { to { rotate: y 360deg; } }
  @keyframes lburst { to { transform: translate(var(--x), var(--y)) scale(1.8) rotate(360deg); opacity: 0; } }`;
  document.head.append(css);
  const el = (tag, parent, text = '', cls = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    parent.append(e);
    return e;
  };
  const ava = (parent, name, photo) => {
    const a = el('div', parent, photo ? '' : (name || '?')[0], 'lava');
    if (photo) a.style.backgroundImage = `url("${photo}")`;
    return a;
  };
  const strip = el('div', document.body);
  strip.id = 'bags';
  const photos = {}, done = new Set(), shown = new Set();
  let wanted = null, joined = false, live = [];

  const close = () => document.querySelector('.lbag')?.remove();
  const modal = () => { close(); return el('div', document.body, '', 'sheet lbag'); };

  function details(d, id) {
    const page = el('div', modal(), '', 'lpage');
    const top = el('div', page, '', 'ltop');
    el('button', top, '‹').onclick = close;
    ava(page, d.name, d.photo);
    el('div', page, 'Lucky Bag from ' + d.name);
    const mine = d.list.find(x => x.me);
    el('div', page, mine ? mine.coins.toLocaleString('en-IN') + ' 🪙' : d.error || '', 'lbig');
    el('small', page, `${d.list.length}/${d.slots} को मिला, कुल ${d.sum.toLocaleString('en-IN')}/${d.amount.toLocaleString('en-IN')} coins`);
    for (const x of d.list) {
      const row = el('div', page, '', 'lrow');
      ava(row, x.name, x.photo);
      const who = el('span', row, x.name);
      el('small', who, new Date(x.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      el('b', row, x.coins.toLocaleString('en-IN') + ' 🪙');
    }
  }

  function box(bag) {
    shown.add(bag.id);
    const card = el('div', modal(), '', 'lcard');
    el('div', card, '', 'flap');
    // चारों तरफ़ तैरते सिक्के, जो खुलने पर उछलते हैं
    for (let i = 0; i < 14; i++) {
      const c = el('i', card, i % 3 ? '🪙' : '✨', 'coin');
      const a = i / 14 * Math.PI * 2;
      c.style.marginLeft = Math.cos(a) * 140 - 15 + 'px';
      c.style.marginTop = Math.sin(a) * 150 + 'px';
      c.style.animationDelay = i * .12 + 's';
      c.style.setProperty('--x', Math.cos(a) * 120 + 'px');
      c.style.setProperty('--y', Math.sin(a) * 200 - 80 + 'px');
    }
    ava(card, bag.name, photos[bag.id]);
    el('h3', card, bag.name);
    el('div', card, 'sent you a lucky bag');
    const grab = e => {
      e.target.disabled = true;
      card.classList.add('opening');
      card.querySelectorAll('.coin').forEach(c => { c.style.animationDelay = ''; });
      const started = Date.now();
      socket?.emit('grab', bag.id, d => setTimeout(() => {
        done.add(bag.id);
        draw();
        if (!card.isConnected) return;
        if (d.list) return details(d, bag.id);
        close();
        alert(d.error);
      }, Math.max(0, 1600 - (Date.now() - started))));
    };
    el('button', card, 'Open', 'open').onclick = grab;
    el('button', card, 'बाद में', 'more').onclick = close;
  }

  // पट्टी दबाने पर उस room में जाओ
  function go(bag) {
    if (socket && joined && roomId === bag.room) return box(bag);
    wanted = bag;
    if (socket) leaveRoom();
    enterRoom(bag.room);
  }

  function draw() {
    strip.textContent = '';
    for (const bag of live.filter(b => !done.has(b.id)).slice(-2)) {
      const b = el('button', strip);
      ava(b, bag.name, photos[bag.id]);
      const t = el('span', b);
      el('b', t, bag.name);
      el('span', t, `🧧 sent you a lucky bag · ${bag.amount.toLocaleString('en-IN')}`);
      el('em', b, 'open');
      b.onclick = () => go(bag);
    }
  }

  async function poll() {
    if (session && !document.hidden) {
      try {
        live = await post('/pockets', { have: Object.keys(photos).map(Number) });
        for (const b of live) if (b.photo !== undefined) photos[b.id] = b.photo;
        draw();
        // इसी room का नया bag हो, तो box अपने-आप
        const here = live.find(b => joined && b.room === roomId && !shown.has(b.id));
        if (here && !document.querySelector('.lbag')) box(here);
      } catch (e) {}
    }
    setTimeout(poll, 4000);
  }
  poll();

  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    sock.on('settings', () => {
      joined = true;
      if (wanted?.room === roomId) box(wanted);
      wanted = null;
    });
    sock.on('disconnect', () => { joined = false; });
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

// खाली seat का menu: On mic, Invite, Lock, Mute
addEventListener('DOMContentLoaded', () => {
  let flags = {};
  const css = document.createElement('style');
  css.textContent = `
  .smenu { width: 100%; background: #fff; border-radius: 22px 22px 0 0; }
  .smenu button { display: block; width: 100%; padding: 18px; border: 0; background: none; color: #222; font-size: 18px; }
  .smenu button:last-child { border-top: 1px solid #eee; color: #999; }`;
  document.head.append(css);
  const menu = items => {
    document.querySelector('.sheet')?.remove();
    const s = document.createElement('div');
    s.className = 'sheet';
    const card = document.createElement('div');
    card.className = 'smenu';
    for (const [label, action] of [...items, ['Cancel', () => {}]]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => { s.remove(); action(); };
      card.append(b);
    }
    s.onclick = e => { if (e.target === s) s.remove(); };
    s.append(card);
    document.body.append(s);
  };

  const draw = drawSeats;
  drawSeats = () => {
    draw();
    [...$('seats').children].forEach((d, n) => {
      const f = flags[n];
      if (!f) return;
      if (f.lock && !seats[n]) d.querySelector('.circle').textContent = '🔒';
      if (f.mute) d.querySelector('span').textContent += ' 🔇';
    });
  };
  const mic = updateMic;
  updateMic = () => {
    mic();
    const n = Object.keys(seats).find(k => seats[k].id === socket?.id);
    if (!flags[n]?.mute) return;
    stream?.getAudioTracks().forEach(t => t.enabled = false);
    $('mic').textContent = '🔇';
  };

  $('seats').addEventListener('click', e => {
    const n = [...$('seats').children].indexOf(e.target.closest('#seats > *'));
    if (n < 0 || seats[n] || !socket) return;
    e.stopPropagation();
    const f = flags[n] || {};
    const items = [['On mic', () => { micOn = true; socket.emit('seat', n); }]];
    if (window.isHost) items.push(
      ['Invite', () => socket.emit('people', list => {
        const others = list.filter(p => p.id !== socket.id);
        menu(others.map(p => [p.name, () => socket.emit('invite', { id: p.id, n })]));
      })],
      [f.lock ? 'Unlock' : 'Lock', () => socket.emit('seatflag', { n, key: 'lock' })],
      [f.mute ? 'Unmute' : 'Mute', () => socket.emit('seatflag', { n, key: 'mute' })]);
    menu(items);
  }, true);

  const base = wireSettings;
  wireSettings = sock => {
    base(sock);
    sock.on('flags', x => { flags = x; drawSeats(); updateMic(); });
    sock.on('invited', a => {
      if (!confirm(`${a.name} ने आपको seat ${a.n + 1} पर बुलाया है। बैठें?`)) return;
      micOn = true;
      sock.emit('accept');
    });
    sock.on('disconnect', () => { flags = {}; });
  };
});


// 👑 सिर्फ़ ID 101: YARO Super Admin frame, Official tag, सुनहरा नाम
addEventListener('DOMContentLoaded', () => {
  const VIP = '101';
  const css = document.createElement('style');
  css.textContent = `
  .fr101 { --f: 92px; position: relative; flex: none; width: var(--f); height: calc(var(--f) * .92); left: 50%; transform: translateX(-50%); }
  .fr101 > img.f101 { position: absolute; left: 0; top: calc(var(--f) * -.035); width: var(--f); height: var(--f); max-width: none; border-radius: 0; object-fit: contain; z-index: 2; pointer-events: none; }
  #seats .fr101 > .circle, #seats[data-m] .seat .fr101 > .circle { position: absolute; left: 27%; top: calc(var(--f) * .23); width: calc(var(--f) * .46); height: calc(var(--f) * .46); margin: 0; border: 0; box-shadow: none !important; }
  #seats .circle.vip:where(.fr101 > *) { border: 0 !important; }
  #seats .seat:first-child .fr101 { --f: 130px; }
  #seats[data-m="16"] .seat:not(:first-child) .fr101, #seats[data-m="21"] .seat:not(:first-child) .fr101 { --f: 76px; }
  .gold101 { color: #ffd700 !important; opacity: 1 !important; font-weight: bold; text-shadow: 0 0 6px #ff9d00, 0 1px 2px #000; }
  .off101 { display: inline-block; margin-top: 2px; padding: 1px 7px; border-radius: 10px; font-size: 10px; font-weight: bold; font-style: normal; color: #fff; background: linear-gradient(90deg, #f5a300, #ff6a00); white-space: nowrap; }
  .card2 .off101 { display: table; margin: 4px auto 6px; }
  #phead .off101 { display: table; margin-top: 4px; }
  .card2 .fr101 { --f: 200px; margin: -95px 0 4px; }
  .card2 .fr101 > .pic { position: absolute; left: 27%; top: calc(var(--f) * .23); width: calc(var(--f) * .46); height: calc(var(--f) * .46); margin: 0; border: 0; line-height: calc(var(--f) * .46); }
  .card2 h3.gold101, #profile.p101 #phead b { color: #b8860b !important; text-shadow: 0 1px 0 #ffe9a0, 0 0 8px #ffd70088; }
  #profile .fr101 { --f: 130px; left: 0; transform: none; margin: -40px -14px 0 -12px; }
  #start #profile .fr101 > #preview { position: absolute; left: 27%; top: calc(var(--f) * .23); width: calc(var(--f) * .46); height: calc(var(--f) * .46); }`;
  document.head.append(css);

  const tag = () => {
    const t = document.createElement('i');
    t.className = 'off101';
    t.textContent = '✔ Official';
    return t;
  };
  // photo के चारों तरफ़ frame लगाओ
  const frame = el => {
    const wrap = document.createElement('div');
    wrap.className = 'fr101';
    el.replaceWith(wrap);
    const img = document.createElement('img');
    img.className = 'f101';
    img.src = '/frame101.png';
    img.alt = '';
    wrap.append(el, img);
    return wrap;
  };

  // seat पर
  const draw = drawSeats;
  drawSeats = () => {
    draw();
    for (const [n, p] of Object.entries(seats)) {
      const seat = $('seats').children[n];
      if (!seat || p.uid !== VIP) continue;
      frame(seat.querySelector('.circle'));
      seat.querySelector('span').classList.add('gold101');
      seat.append(tag());
    }
  };

  // seat दबाने पर खुलने वाले profile card में
  $('seats').addEventListener('click', e => {
    const p = seats[[...$('seats').children].indexOf(e.target.closest('#seats > *'))];
    const card = document.querySelector('.sheet .card2');
    if (p?.uid !== VIP || !card) return;
    frame(card.querySelector('.pic'));
    const name = card.querySelector('h3');
    name.classList.add('gold101');
    name.after(tag());
  }, true);

  // Profile page पर
  const open = enter;
  enter = p => {
    open(p);
    if (p.uid !== VIP || $('profile').classList.contains('p101')) return;
    $('profile').classList.add('p101');
    frame($('preview'));
    $('phead').lastElementChild.append(tag());
  };
});
