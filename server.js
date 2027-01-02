const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');

const CLIENT_ID = '301417008269-ok4vgbcqlmf5mhj88q6p04ki7a2k1phd.apps.googleusercontent.com';
const google = new OAuth2Client(CLIENT_ID);

// Database (Upstash Redis). URL और token Render के Environment में डालें, code में नहीं।
const DB_URL = process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const DB_ON = Boolean(DB_URL && DB_TOKEN);
const memory = new Map(); // database न हो तो temporary
if (!DB_ON) console.warn('Database नहीं जुड़ा: restart पर profile मिट जाएगी');

async function db(...cmd) {
  if (!DB_ON) {
    const [c, key, a, b] = cmd;
    if (c === 'SET') memory.set(key, a);
    if (c === 'GET' || c === 'SET') return memory.get(key) ?? null;
    const hash = memory.get(key) || new Map();
    memory.set(key, hash);
    if (c === 'HVALS') return [...hash.values()];
    if (c === 'HGET') return hash.get(a) ?? null;
    if (c === 'HSETNX' && hash.has(a)) return 0;
    if (c === 'HDEL') return Number(hash.delete(a));
    hash.set(a, b);
    return 1;
  }
  const res = await fetch(DB_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + DB_TOKEN },
    body: JSON.stringify(cmd)
  });
  const out = await res.json();
  if (!res.ok || out.error) throw new Error(out.error || 'db error');
  return out.result;
}

const getProfile = async id => JSON.parse(await db('GET', 'user:' + id));
const saveProfile = (id, p) => db('SET', 'user:' + id, JSON.stringify(p));
const getRoom = async id => JSON.parse(await db('HGET', 'rooms', String(id)));
// हर user का अपना 9 अंकों का ID (room ID 6 अंकों का होता है)
const userId = async user => {
  let id = await db('GET', 'uid:' + user);
  // खास ID: सिर्फ़ इसी एक user को 101
  if (String(id) === '323536488') {
    id = '101';
    await db('SET', 'uidof:' + id, user);
    await db('SET', 'uid:' + user, id);
  }
  // खास ID 100
  if (String(id) === '119692931') {
    id = '100';
    await db('SET', 'uidof:' + id, user);
    await db('SET', 'uid:' + user, id);
  }
  if (id) return String(id);
  do id = String(crypto.randomInt(100000000, 1000000000)); while (await db('GET', 'uidof:' + id));
  await db('SET', 'uidof:' + id, user);
  await db('SET', 'uid:' + user, id);
  return id;
};
const isRoomAdmin = (list, uid) => (list || []).includes(uid) || (uid === '101' && (list || []).includes('323536488')) || (uid === '100' && (list || []).includes('119692931'));
// Render के Environment में ADMIN_EMAIL = मालिक का Gmail
const isAdmin = async user => Boolean(process.env.ADMIN_EMAIL) &&
  String(await db('GET', 'email:' + user)) === process.env.ADMIN_EMAIL.trim().toLowerCase();
const myRoom = async user => {
  const id = await db('GET', 'owner:' + user);
  return id ? getRoom(id) : null;
};
const channel = id => 'r:' + id;
const online = id => io.sockets.adapter.rooms.get(channel(id))?.size || 0;
const publicRoom = r => ({ id: r.id, name: r.name, online: online(r.id) }); // owner की ID बाहर नहीं भेजते
const sessionUser = s => (typeof s === 'string' ? db('GET', 'session:' + s) : null);

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

// 🎵 phone से चुना गाना (सिर्फ़ memory में, server restart होने पर हट जाता है)
const tunes = {};
app.get('/music/:id', (req, res) => {
  const t = tunes[req.params.id];
  if (!t) return res.sendStatus(404);
  res.type(t.type).send(t.buf);
});
app.post('/music/:id', express.raw({ type: 'audio/*', limit: '10mb' }), async (req, res) => {
  try {
    const id = req.params.id;
    const user = await sessionUser(req.get('x-session'));
    const r = user && await getRoom(id);
    if (!r || !Buffer.isBuffer(req.body) || !(r.owner === user || isRoomAdmin(r.admins, await userId(user)))) return res.sendStatus(403);
    tunes[id] = { buf: req.body, type: req.get('content-type') };
    r.music = `/music/${id}?v=${Date.now()}`;
    await db('HSET', 'rooms', id, JSON.stringify(r));
    cfg[id] = r;
    for (const sid of io.sockets.adapter.rooms.get(channel(id)) || []) {
      const s = io.sockets.sockets.get(sid);
      s.emit('settings', view(r, s.data.host, s.data.admin));
    }
    res.json({ music: r.music });
  } catch (e) {
    console.error(e);
    res.sendStatus(500);
  }
});
app.use(express.json({ limit: '100kb' }));

// सभी rooms की list और अपना room
app.post('/rooms', async (req, res) => {
  try {
    const user = await sessionUser(req.body?.session);
    if (!user) return res.status(401).json({ error: 'login' });
    const mine = await myRoom(user);
    const all = (await db('HVALS', 'rooms')).map(x => JSON.parse(x));
    all.sort((a, b) => online(b.id) - online(a.id) || (b.created || 0) - (a.created || 0));
    const rooms = await Promise.all(all.slice(0, 40).map(async r => {
      const p = await getProfile(r.owner); // card पर मालिक का नाम और photo
      return { ...publicRoom(r), created: r.created || 0, owner: p?.name || 'Guest', photo: r.photo || p?.photo || '' };
    }));
    res.json({ mine: mine && publicRoom(mine), rooms });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// अपना room बनाएँ या उसका नाम बदलें (हर user का एक room)
app.post('/room', async (req, res) => {
  try {
    const user = await sessionUser(req.body?.session);
    if (!user) return res.status(401).json({ error: 'login' });
    const name = String(req.body.name || '').trim().slice(0, 30);
    if (!name) return res.status(400).json({ error: 'bad' });
    let room = await myRoom(user);
    if (room) {
      room.name = name;
      await db('HSET', 'rooms', room.id, JSON.stringify(room));
    } else {
      let added = 0;
      for (let i = 0; i < 5 && !added; i++) {
        room = { id: String(crypto.randomInt(100000, 1000000)), name, owner: user, created: Date.now() };
        added = await db('HSETNX', 'rooms', room.id, JSON.stringify(room));
      }
      if (!added) throw new Error('room id नहीं बनी');
      await db('SET', 'owner:' + user, room.id);
    }
    res.json(publicRoom(room));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// पहले से login है? (refresh या app दोबारा खोलने पर)
app.post('/me', async (req, res) => {
  try {
    const session = req.body?.session;
    const user = await sessionUser(session);
    if (!user) return res.status(401).json({ error: 'login' });
    await db('SET', 'session:' + session, user, 'EX', 2592000); // 30 दिन फिर से
    res.json({ session, ...await getProfile(user), uid: await userId(user), admin: await isAdmin(user), saved: DB_ON });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

app.post('/logout', async (req, res) => {
  try {
    if (await sessionUser(req.body?.session)) await db('SET', 'session:' + req.body.session, '', 'EX', 60);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// Google login: हर Google account की अपनी profile
app.post('/login', async (req, res) => {
  let user;
  try {
    const ticket = await google.verifyIdToken({ idToken: String(req.body?.token), audience: CLIENT_ID });
    user = ticket.getPayload();
  } catch (e) {
    return res.status(401).json({ error: 'login' });
  }
  try {
    let profile = await getProfile(user.sub);
    if (!profile) {
      profile = { name: String(user.given_name || user.name || 'Guest').slice(0, 20), photo: '' };
      await saveProfile(user.sub, profile);
    }
    const session = crypto.randomUUID();
    await db('SET', 'session:' + session, user.sub, 'EX', 2592000); // 30 दिन
    if (user.email_verified) await db('SET', 'email:' + user.sub, String(user.email).toLowerCase());
    res.json({ session, ...profile, uid: await userId(user.sub), admin: await isAdmin(user.sub), saved: DB_ON });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

app.post('/profile', async (req, res) => {
  try {
    const { session, name, photo } = req.body || {};
    const id = await sessionUser(session);
    if (!id) return res.status(401).json({ error: 'login' });
    const clean = String(name || '').trim().slice(0, 20);
    const okPhoto = photo === '' || (typeof photo === 'string' && photo.length < 60000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo));
    if (!clean || !okPhoto) return res.status(400).json({ error: 'bad' });
    await saveProfile(id, { name: clean, photo });
    res.json({ name: clean, photo });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// practice coins: हर user को शुरू में 1 करोड़ (10M)
const balance = async u => Number(await db('GET', 'coins:' + u) ?? 10000000);
app.post('/wallet', async (req, res) => {
  try {
    const user = await sessionUser(req.body?.session);
    if (!user) return res.status(401).json({ error: 'login' });
    let coins = await balance(user);
    if (req.body.topup) {
      if (!await isAdmin(user)) return res.status(403).json({ error: 'admin' });
      coins += 10000000;
      await db('SET', 'coins:' + user, coins);
    }
    const delta = req.body.delta;
    if (Number.isSafeInteger(delta) && delta) {
      coins = Math.max(0, coins + delta); // game की जीत-हार
      await db('SET', 'coins:' + user, coins);
    }
    res.json({ coins });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// 🛡️ Level के इनाम: हर level पर coins, हर 20वें level पर VIP (frame + entry)
const levelCoins = l => l <= 100 ? l * 10000 : l <= 120 ? 1000000 + (l - 100) * 100000 : 3000000 + (l - 120) * 200000;
const levelDays = l => l === 200 ? 110 : l % 20 ? 0 : 14;
app.post('/level', async (req, res) => {
  try {
    const user = await sessionUser(req.body?.session);
    if (!user) return res.status(401).json({ error: 'login' });
    const perk = await getPerk(user);
    const level = levelOf(perk.xp);
    const n = req.body.claim;
    if (n !== undefined) {
      if (!Number.isInteger(n) || n < 2 || n > level) return res.status(400).json({ error: 'bad' });
      // HSETNX: एक level का इनाम सिर्फ़ एक बार
      if (await db('HSETNX', 'lvclaim:' + user, String(n), String(n))) {
        await addCoins(user, levelCoins(n));
        if (levelDays(n)) {
          perk.until = Math.max(Date.now(), perk.until) + levelDays(n) * 86400000;
          await db('SET', 'perk:' + user, JSON.stringify(perk));
        }
      }
    }
    const claimed = (await db('HVALS', 'lvclaim:' + user)).map(Number);
    const rewards = Array.from({ length: 199 }, (_, i) => ({ level: i + 2, coins: levelCoins(i + 2), days: levelDays(i + 2) }));
    res.json({ xp: perk.xp, level, claimed, rewards });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// 👥 Follow, Relationship
const RELATIONS = ['Couple', 'Bro', 'Sister', 'Friend'];
const list = async key => (await db('HVALS', key)).map(x => JSON.parse(x));
const card = async user => {
  const p = await getProfile(user);
  return { uid: await userId(user), name: p?.name || 'Guest', photo: p?.photo || '' };
};
const userPage = async (me, user) => {
  const mine = me === user;
  const followers = await list('fans:' + user);
  return {
    ...await card(user), mine,
    level: levelOf((await getPerk(user)).xp),
    vip: (await getPerk(user)).until > Date.now(),
    followers: followers.length,
    following: (await list('following:' + user)).length,
    isFollowing: followers.some(f => f.user === me),
    relations: await Promise.all((await list('rel:' + user)).map(async r =>
      ({ ...await card(r.user), type: r.type, days: Math.floor((Date.now() - r.since) / 86400000) + 1 }))),
    invites: mine ? await Promise.all((await list('inv:' + user)).map(async r => ({ ...await card(r.user), type: r.type }))) : []
  };
};

// action: खाली = सिर्फ़ देखना
// 🪙 सिर्फ़ ID 101 किसी भी user के wallet में coins डाल सकती है
app.post('/addcoins', async (req, res) => {
  try {
    const { session, id, amount } = req.body || {};
    const me = await sessionUser(session);
    if (!me) return res.status(401).json({ error: 'login' });
    if (await userId(me) !== '101') return res.status(403).json({ error: 'सिर्फ़ ID 101 ऐसा कर सकती है' });
    if (![5, 10, 15, 20, 25, 30, 50, 80, 100].includes(amount)) return res.status(400).json({ error: 'गलत amount' });
    const user = await db('GET', 'uidof:' + String(id).trim());
    if (!user) return res.status(404).json({ error: 'इस ID का कोई user नहीं मिला' });
    await addCoins(user, amount * 1000000);
    res.json({ coins: await balance(user), name: (await getProfile(user))?.name || '' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});
app.post('/user', async (req, res) => {
  try {
    const { session, id, action, type } = req.body || {};
    const me = await sessionUser(session);
    if (!me) return res.status(401).json({ error: 'login' });
    const user = id ? await db('GET', 'uidof:' + String(id).trim()) : me;
    if (!user) return res.status(404).json({ error: 'इस ID का कोई user नहीं मिला' });
    const fail = error => res.status(400).json({ error });
    if (action) {
      if (user === me) return fail('अपनी ही ID पर ये नहीं हो सकता');
      const mine = await list('rel:' + me);
      const full = async (u, t) => {
        const all = await list('rel:' + u);
        return all.length >= 30 || (t === 'Couple' && all.some(r => r.type === 'Couple'));
      };
      if (action === 'follow') {
        await db('HSET', 'following:' + me, user, JSON.stringify({ user }));
        await db('HSET', 'fans:' + user, me, JSON.stringify({ user: me }));
      } else if (action === 'unfollow') {
        await db('HDEL', 'following:' + me, user);
        await db('HDEL', 'fans:' + user, me);
      } else if (action === 'invite') {
        if (!RELATIONS.includes(type)) return fail('रिश्ता चुनें');
        if (mine.some(r => r.user === user)) return fail('इस user से पहले से रिश्ता है');
        if (await full(me, type)) return fail('आपकी जगह भरी है (Couple सिर्फ़ एक)');
        await db('HSET', 'inv:' + user, me, JSON.stringify({ user: me, type }));
      } else if (action === 'accept') {
        const raw = await db('HGET', 'inv:' + me, user);
        if (!raw) return fail('यह invite अब नहीं है');
        const t = JSON.parse(raw).type;
        if (await full(me, t) || await full(user, t)) return fail('जगह भरी है (Couple सिर्फ़ एक)');
        const since = Date.now();
        await db('HSET', 'rel:' + me, user, JSON.stringify({ user, type: t, since }));
        await db('HSET', 'rel:' + user, me, JSON.stringify({ user: me, type: t, since }));
        await db('HDEL', 'inv:' + me, user);
        await db('HDEL', 'inv:' + user, me);
      } else if (action === 'reject') {
        await db('HDEL', 'inv:' + me, user);
      } else if (action === 'remove') {
        await db('HDEL', 'rel:' + me, user);
        await db('HDEL', 'rel:' + user, me);
      } else return fail('bad');
    }
    // invite, accept, reject के बाद अपना ही page लौटाओ
    const show = ['accept', 'reject'].includes(action) ? me : user;
    res.json(await userPage(me, show));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

// 💬 Inbox: दो users के बीच private message
const lastDm = {};
app.post('/dm', async (req, res) => {
  try {
    const { session, id, text, block } = req.body || {};
    const me = await sessionUser(session);
    if (!me) return res.status(401).json({ error: 'login' });
    const inbox = () => list('inbox:' + me);
    // id के बिना: मेरा पूरा inbox
    if (!id) {
      const all = (await inbox()).sort((a, b) => b.at - a.at).slice(0, 50);
      return res.json({ chats: await Promise.all(all.map(async c => ({ ...await card(c.user), text: c.text, at: c.at, unread: c.unread }))) });
    }
    const user = await db('GET', 'uidof:' + String(id).trim());
    if (!user) return res.status(404).json({ error: 'इस ID का कोई user नहीं मिला' });
    if (user === me) return res.status(400).json({ error: 'खुद को message नहीं भेज सकते' });
    const room = 'dm:' + [me, user].sort().join(':'); // सिर्फ़ इन दोनों की बातचीत
    if (typeof block === 'boolean') await db(block ? 'HSET' : 'HDEL', 'dmblock:' + me, user, ...(block ? ['1'] : []));
    const blocked = Boolean(await db('HGET', 'dmblock:' + me, user));
    const clean = String(text || '').trim().slice(0, 500);
    if (clean) {
      if (blocked) return res.status(403).json({ error: 'पहले Unblock करें' });
      if (await db('HGET', 'dmblock:' + user, me)) return res.status(403).json({ error: 'इस user को message नहीं भेज सकते' });
      if (Date.now() - (lastDm[me] || 0) < 1000) return res.status(429).json({ error: 'थोड़ा रुक कर भेजें' });
      lastDm[me] = Date.now();
      const at = Date.now();
      await db('HSET', room, at + '-' + crypto.randomUUID(), JSON.stringify({ from: me, text: clean, at }));
      const theirs = JSON.parse(await db('HGET', 'inbox:' + user, me)) || { unread: 0 };
      await db('HSET', 'inbox:' + user, me, JSON.stringify({ user: me, text: clean, at, unread: theirs.unread + 1 }));
      await db('HSET', 'inbox:' + me, user, JSON.stringify({ user, text: clean, at, unread: 0 }));
    }
    const mine = JSON.parse(await db('HGET', 'inbox:' + me, user));
    if (mine?.unread) await db('HSET', 'inbox:' + me, user, JSON.stringify({ ...mine, unread: 0 }));
    const messages = (await list(room)).sort((a, b) => a.at - b.at).slice(-100)
      .map(m => ({ mine: m.from === me, text: m.text, at: m.at }));
    res.json({ ...await card(user), blocked, messages });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'db' });
  }
});

const allSeats = {}; // हर room की अपनी seats
const seatFlags = {}; // हर room की locked/muted seats
const cfg = {}; // हर room की settings
const tries = {}; // गलत password की गिनती
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const view = (r, owner, admin) => { const host = owner || Boolean(admin); return { host, owner, theme: r.theme || '', music: r.music || '', admins: owner ? (r.admins || []).join(', ') : '', name: r.name, photo: r.photo || '', notice: r.notice || '', welcome: r.welcome || '',
  banned: host ? r.banned || '' : '', mode: r.mode || 9, type: r.type || 'Chat', micmode: r.micmode || 'open', chatoff: Boolean(r.chatoff), fxoff: Boolean(r.fxoff), locked: Boolean(r.pass) }; };

// 🚀 रॉकेट (practice coins, सिर्फ़ memory में)
const rockets = {};
const GIFTS = [10000, 50000, 100000, 1000000];
const TABS = {
  Premium: [['🌅', 'Taj Mahal Love', 299999], ['🚅', 'Love Train', 149999], ['🐘', 'Elephant', 99999], ['🦁', 'Royal Lion', 199999], ['🛸', 'Spaceship', 349999], ['💑', 'ForeverLove', 499999], ['💒', 'A-List Wedding', 999999], ['🌹', 'Love of Red Roses', 199999], ['💍', 'Proposal', 259999], ['🎂', 'Happy Birthday', 399999], ['🗼', 'Eiffel Tower', 300000], ['🏎️', 'Romantic Gift', 229999], ['🏮', 'Taj Love Lane', 159999]],
  Lovely: [['🧺', 'Fruit Basket', 599], ['🐰', 'Rabbit', 3999], ['🦢', 'Love Swan', 5999], ['📻', 'Music Box', 8999], ['🌷', 'Tulip', 9000], ['🏰', 'Shining Castle', 9999], ['🐬', 'Happy Dolphin', 9999], ['🎤', 'Music Party', 11999], ['🦚', 'Peacock', 12999], ['💞', 'Love Wings', 15999], ['👼', 'Angel', 19999], ['🕯️', 'Romantic Dinner', 39999], ['🐳', 'Sea Whale', 49999], ['💝', 'Ring', 69999]],
  Gift: [['🌹', 'Rose', 1000], ['🍓', 'Strawberry', 5000], ['🥭', 'Mango', 50000], ['👑', 'Crown', 100000], ['🦁', 'Lion', 500000], ['🏰', 'Throne', 1000000]],
  Special: [['❄️', 'Snowball', 500000], ['🚀', 'Spacewalk', 899999], ['🐉', 'Dragon', 2000000], ['🧙', 'Mystic Mage', 5000000]],
  Prank: [['🥚', 'Egg', 5000], ['🫏', 'Donkey', 5000], ['🍳', 'Pan', 5000], ['🌵', 'Cactus', 5000], ['☕', 'Coffee', 5000], ['😠', 'Angry', 5000]],
  Country: [['🇮🇳', 'India', 200000]]
};
// रॉकेट के इनाम: Top1, Top2, Top3 (level के हिसाब से गुना)
const REWARDS = [{ coins: 4000, xp: 60000, vip: true }, { coins: 2000, xp: 30000, vip: true }, { coins: 1000, xp: 10000 }];
const getPerk = async u => JSON.parse(await db('GET', 'perk:' + u)) || { xp: 0, until: 0 };
// XP से level: Lv.2 = 10,000 XP, Lv.3 = 40,000, Lv.4 = 90,000 ...
const levelOf = xp => Math.min(200, Math.floor(Math.sqrt(xp / 10000)) + 1);
const getLog = async id => JSON.parse(await db('GET', 'rlog:' + id)) || [];

const rocketState = id => {
  const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10); // रात 12 बजे (भारत) reset
  if (rockets[id]?.day !== day) rockets[id] = { day, level: 0, round: 1, n: 0, pts: new Map() };
  const r = rockets[id];
  const goal = [400000, 600000, 3000000, 8000000, 12000000][r.level] +
    [200000, 200000, 300000, 400000, 1000000][r.level] * (r.round - 1);
  const top = [...r.pts.values()].sort((a, b) => b.coins - a.coins).slice(0, 3);
  return { r, view: { level: r.level, round: r.round, n: r.n, goal, top } };
};

// 🧧 Lucky Pocket: 5 लोग लूट सकते हैं, 60 सेकंड बाद बचे coins भेजने वाले को वापस
const pockets = {};
let pocketId = 0;
const SLOTS = 30, LIFE = 120000; // 30 लोग, 2 मिनट
// पूरे app के लिए चालू bags (database से कुछ नहीं पढ़ता)
app.post('/pockets', (req, res) => {
  const have = Array.isArray(req.body?.have) ? req.body.have : [];
  res.json(Object.entries(pockets).filter(([, p]) => p.list.length < SLOTS).map(([id, p]) =>
    ({ id: +id, room: p.room, name: p.name, amount: p.amount, photo: have.includes(+id) ? undefined : p.photo })));
});
const addCoins = async (user, n) => db('SET', 'coins:' + user, await balance(user) + n);

io.on('connection', socket => {
  const room = () => socket.data.room;
  const inRoom = () => Boolean(room()) && socket.rooms.has(channel(room()));
  const toRoom = () => io.to(channel(room()));
  const seats = () => (allSeats[room()] ||= {});
  const sendSeats = () => toRoom().emit('seats', seats());
  const freeSeat = () => {
    for (const n in seats()) if (seats()[n].id === socket.id) delete seats()[n];
  };

  let joining = false;
  socket.on('join', async data => {
    if (inRoom() || joining || !data) return;
    joining = true;
    let user, profile, target;
    try {
      user = await sessionUser(data.session);
      profile = user && await getProfile(user);
      if (profile) profile.uid = await userId(user);
      target = profile && await getRoom(data.room);
    } catch (e) {
      console.error(e);
    }
    joining = false;
    if (!profile) return socket.emit('authfail');
    if (!target) return socket.emit('noroom');
    if (!socket.connected) return;
    const peers = [...(io.sockets.adapter.rooms.get(channel(target.id)) || [])];
    if (peers.length >= (target.mode || 9)) return socket.emit('full');
    if (target.pass && target.owner !== user) {
      const t = tries[user + target.id] ||= { n: 0, at: Date.now() };
      if (Date.now() - t.at > 600000) Object.assign(t, { n: 0, at: Date.now() });
      if (t.n >= 5) return socket.emit('noroom');
      if (!data.pass || hash(data.pass) !== target.pass) {
        if (data.pass) t.n++;
        return socket.emit('needpass');
      }
    }
    if (target.blocked?.includes(user)) return socket.emit('kicked', 'इस room के मालिक ने आपको block किया है');
    cfg[target.id] = target;
    socket.data = { user, uid: profile.uid, name: profile.name, photo: profile.photo, room: target.id, host: target.owner === user, admin: isRoomAdmin(target.admins, profile.uid) };
    socket.join(channel(target.id));
    socket.emit('welcome', peers);
    socket.emit('flags', seatFlags[target.id] || {});
    socket.emit('settings', view(target, socket.data.host, socket.data.admin));
    if (target.welcome) socket.emit('chat', { text: target.welcome });
    sendSeats();
    socket.emit('rocket', rocketState(target.id).view);
    try {
      const mine = await getPerk(user);
      socket.data.level = levelOf(mine.xp);
      if (mine.until > Date.now()) {
        socket.data.vip = true; // फ्रेम और entry
        io.to(channel(target.id)).emit('entry', profile.name);
      }
    } catch (e) {
      console.error(e);
    }
    toRoom().emit('count', peers.length + 1);
    toRoom().emit('chat', { text: profile.name + ' room में आए' });
  });

  socket.on('seat', n => {
    if (!inRoom() || !Number.isInteger(n) || n < 0 || n >= (cfg[room()]?.mode || 9) || seats()[n]) return;
    if (n === 0 && !socket.data.host) return; // Host seat सिर्फ़ room के मालिक की
    if (seatFlags[room()]?.[n]?.lock && !socket.data.host && !socket.data.admin)
      return socket.emit('chat', { text: 'यह seat lock है' });
    // seat बदलने के लिए मालिक/admin की permission
    if ((socket.data.sat || cfg[room()]?.micmode === 'ask') && !socket.data.host && !socket.data.admin) {
      const bosses = [...(io.sockets.adapter.rooms.get(channel(room())) || [])]
        .filter(id => { const d = io.sockets.sockets.get(id)?.data; return d?.host || d?.admin; });
      if (!bosses.length) return socket.emit('chat', { text: 'Seat बदलने की permission देने वाला कोई room में नहीं है' });
      socket.data.want = n;
      for (const id of bosses) io.to(id).emit('seatask', { id: socket.id, name: socket.data.name, n });
      return socket.emit('chat', { text: 'Permission माँगी गई है' });
    }
    takeSeat(socket, n);
  });

  function takeSeat(who, n) {
    if (seats()[n]) return;
    for (const k in seats()) if (seats()[k].id === who.id) delete seats()[k];
    const d = who.data;
    d.sat = true;
    seats()[n] = { id: who.id, uid: d.uid, name: d.name, photo: d.photo, vip: d.vip, level: d.level };
    sendSeats();
  }

  socket.on('seatok', a => {
    if (!inRoom() || !(socket.data.host || socket.data.admin) || !a) return;
    const who = io.sockets.sockets.get(a.id);
    if (!who?.rooms.has(channel(room())) || !Number.isInteger(who.data.want)) return;
    const n = who.data.want;
    delete who.data.want;
    if (!a.ok) return who.emit('chat', { text: 'Seat बदलने की permission नहीं मिली' });
    if (n < (cfg[room()]?.mode || 9)) takeSeat(who, n);
  });

  socket.on('seatflag', a => {
    if (!inRoom() || !(socket.data.host || socket.data.admin) || !a) return;
    if (!Number.isInteger(a.n) || a.n < 0 || a.n > 20 || !['lock', 'mute'].includes(a.key)) return;
    const all = seatFlags[room()] ||= {};
    const f = all[a.n] ||= {};
    f[a.key] = !f[a.key];
    toRoom().emit('flags', all);
  });

  socket.on('invite', a => {
    if (!inRoom() || !(socket.data.host || socket.data.admin) || !a) return;
    const who = io.sockets.sockets.get(a.id);
    if (!who?.rooms.has(channel(room())) || !Number.isInteger(a.n) || a.n < 1 || a.n >= (cfg[room()]?.mode || 9)) return;
    who.data.invite = { room: room(), n: a.n };
    who.emit('invited', { name: socket.data.name, n: a.n });
  });

  socket.on('accept', () => {
    const i = inRoom() && socket.data.invite;
    delete socket.data.invite;
    if (i && i.room === room() && i.n < (cfg[room()]?.mode || 9)) takeSeat(socket, i.n);
  });

  socket.on('unseat', () => {
    if (!inRoom()) return;
    freeSeat();
    sendSeats();
  });

  socket.on('signal', msg => {
    if (!inRoom() || !msg || !io.sockets.adapter.rooms.get(channel(room())).has(msg.to)) return;
    io.to(msg.to).emit('signal', { from: socket.id, sdp: msg.sdp, candidate: msg.candidate });
  });

  socket.on('chat', text => {
    if (!inRoom()) return;
    if (cfg[room()]?.chatoff && !socket.data.host && !socket.data.admin) return socket.emit('chat', { text: 'Chat अभी बंद है' });
    let clean = String(text).slice(0, 300);
    for (const w of (cfg[room()]?.banned || '').split(',').map(x => x.trim()).filter(Boolean))
      clean = clean.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '***');
    toRoom().emit('chat', { name: socket.data.name, text: clean });
  });

  socket.on('clear', () => {
    if (inRoom() && (socket.data.host || socket.data.admin)) toRoom().emit('clear');
  });

  socket.on('settings', async d => {
    if (!inRoom() || !(socket.data.host || socket.data.admin) || !d) return;
    try {
      const id = room();
      const r = await getRoom(id);
      const cut = (v, n) => String(v || '').trim().slice(0, n);
      r.name = cut(d.name, 30) || r.name;
      r.notice = cut(d.notice, 100);
      r.welcome = cut(d.welcome, 100);
      r.banned = cut(d.banned, 200);
      r.type = ['Chat', 'Music', 'Friends', 'Game'].includes(d.type) ? d.type : 'Chat';
      r.micmode = d.micmode === 'ask' ? 'ask' : 'open';
      r.chatoff = d.chatoff === true;
      r.fxoff = d.fxoff === true;
      r.mode = [9, 13, 16, 21].includes(d.mode) ? d.mode : 9;
      if (typeof d.photo === 'string' && d.photo.length < 30000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.photo)) r.photo = d.photo;
      r.theme = ['night', 'pink', 'green'].includes(d.theme) ? d.theme : '';
      const music = String(d.music || '').trim();
      r.music = /^(https:\/\/\S{1,300}|\/music\/\d+\?v=\d+)$/.test(music) ? music : '';
      // lock और admin सिर्फ़ मालिक बदल सकता है
      if (socket.data.host) {
        if (d.unlock) delete r.pass;
        else if (d.pass) r.pass = hash(cut(d.pass, 20));
        r.admins = (String(d.admins || '').match(/\b(\d{9}|101|100)\b/g) || []).slice(0, 10);
      }
      await db('HSET', 'rooms', id, JSON.stringify(r));
      cfg[id] = r;
      for (const n in seats()) if (n >= r.mode) delete seats()[n];
      sendSeats();
      for (const sid of io.sockets.adapter.rooms.get(channel(id)) || []) {
        const s = io.sockets.sockets.get(sid);
        s.data.admin = isRoomAdmin(r.admins, s.data.uid);
        s.emit('settings', view(r, s.data.host, s.data.admin));
      }
      socket.emit('chat', { text: 'Settings save हो गईं' });
    } catch (e) {
      console.error(e);
      socket.emit('chat', { text: 'Settings save नहीं हुईं' });
    }
  });

  socket.on('react', i => {
    if (!inRoom() || !Number.isInteger(i) || i < 0 || i > 9) return;
    toRoom().emit('react', { id: socket.id, i, dice: 1 + Math.floor(Math.random() * 6) });
  });

  let lastGift = 0;
  // gift के coins से रॉकेट भरता और उड़ता है
  const addRocket = coins => {
    const { r, view } = rocketState(room());
    const me = r.pts.get(socket.data.user) || { name: socket.data.name, photo: socket.data.photo, coins: 0 };
    me.coins += coins;
    r.pts.set(socket.data.user, me);
    r.n += coins;
    if (r.n >= view.goal) {
      reward(room(), r.level, r.round, [...r.pts].sort((a, b) => b[1].coins - a[1].coins).slice(0, 3))
        .catch(console.error);
      r.n = 0;
      r.pts.clear();
      if (++r.level > 4) { r.level = 0; r.round = (r.round % 12) + 1; }
    }
    toRoom().emit('rocket', rocketState(room()).view);
  };

  const reward = async (at, level, round, winners) => {
    const top = [];
    for (const [i, [user, p]] of winners.entries()) {
      const g = REWARDS[i];
      const coins = g.coins * (level + 1), xp = g.xp * (level + 1);
      await addCoins(user, coins);
      const perk = await getPerk(user);
      const before = levelOf(perk.xp);
      perk.xp += xp;
      const now = levelOf(perk.xp);
      for (const id of io.sockets.adapter.rooms.get(channel(at)) || []) {
        const s = io.sockets.sockets.get(id);
        if (s.data.user !== user) continue;
        s.data.level = now;
        for (const seat of Object.values(allSeats[at] || {})) if (seat.id === id) seat.level = now;
      }
      if (now > before) io.to(channel(at)).emit('levelup', { name: p.name, level: now });
      if (g.vip) perk.until = Date.now() + 86400000; // 1 दिन
      await db('SET', 'perk:' + user, JSON.stringify(perk));
      if (g.vip) {
        for (const id of io.sockets.adapter.rooms.get(channel(at)) || []) {
          const s = io.sockets.sockets.get(id);
          if (s.data.user !== user) continue;
          s.data.vip = true;
          for (const seat of Object.values(allSeats[at] || {})) if (seat.id === id) seat.vip = true;
        }
      }
      top.push({ name: p.name, photo: p.photo, coins: p.coins, win: coins, xp, vip: Boolean(g.vip) });
    }
    await db('SET', 'rlog:' + at, JSON.stringify([{ at: Date.now(), level, round, top }, ...await getLog(at)].slice(0, 10)));
    io.to(channel(at)).emit('seats', allSeats[at] || {});
    io.to(channel(at)).emit('launch', { level, top });
  };

  socket.on('rinfo', async done => {
    if (!inRoom() || typeof done !== 'function') return;
    try {
      done({ log: await getLog(room()), perk: await getPerk(socket.data.user) });
    } catch (e) {
      console.error(e);
    }
  });

  // मालिक किसी को निकाले या block करे
  socket.on('kick', async d => {
    if (!inRoom() || !socket.data.host || !d) return;
    try {
      const id = room();
      const r = await getRoom(id);
      if (d.unblock) {
        delete r.blocked;
      } else {
        const s = io.sockets.adapter.rooms.get(channel(id))?.has(d.id) && io.sockets.sockets.get(d.id);
        if (!s || s.data.user === socket.data.user) return;
        if (d.block) r.blocked = [...new Set([...(r.blocked || []), s.data.user])].slice(-200);
        toRoom().emit('chat', { text: `${s.data.name} को room से ${d.block ? 'block कर दिया गया' : 'निकाला गया'}` });
        s.emit('kicked', d.block ? 'आपको block कर दिया गया है' : 'मालिक ने आपको room से निकाला');
        s.disconnect(true);
      }
      await db('HSET', 'rooms', id, JSON.stringify(r));
      cfg[id] = r;
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('people', done => {
    if (!inRoom() || typeof done !== 'function') return;
    done([...io.sockets.adapter.rooms.get(channel(room())) || []]
      .map(id => ({ id, name: io.sockets.sockets.get(id)?.data.name })));
  });

  let lastPocket = 0;
  socket.on('pocket', async amount => {
    if (!inRoom() || ![10000, 50000, 500000, 1000000].includes(amount) || Date.now() - lastPocket < 3000) return;
    lastPocket = Date.now();
    const at = room(), sender = socket.data.user, name = socket.data.name;
    try {
      const have = await balance(sender);
      if (have < amount) return socket.emit('chat', { text: 'Wallet में coins कम हैं' });
      await db('SET', 'coins:' + sender, have - amount);
      const id = ++pocketId;
      pockets[id] = { room: at, name, photo: socket.data.photo || '', amount, left: amount, list: [], got: new Set() };
      socket.emit('chat', { text: 'Lucky Bag भेज दिया, पूरे app में पट्टी दिखेगी' });
      setTimeout(async () => {
        const rest = pockets[id].left;
        delete pockets[id];
        if (rest) await addCoins(sender, rest).catch(console.error);
      }, LIFE);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('grab', async (id, done) => {
    const p = Object.hasOwn(pockets, id) && pockets[id];
    if (typeof done !== 'function') return;
    if (!inRoom() || !p || p.room !== room()) return done({ error: 'यह bag ख़त्म हो गया' });
    const user = socket.data.user;
    const view = () => ({ name: p.name, photo: p.photo, amount: p.amount, slots: SLOTS, sum: p.amount - p.left,
      list: p.list.map(({ user: u, ...x }) => ({ ...x, me: u === user })) });
    if (p.got.has(user)) return done(view());
    const slots = SLOTS - p.list.length;
    if (!slots) return done({ ...view(), error: 'Bag खाली हो गया' });
    // आख़िरी वाले को सारा बचा हुआ, बाक़ी को random हिस्सा
    const share = slots === 1 ? p.left : Math.max(1, Math.floor(Math.random() * (p.left / slots) * 2));
    p.got.add(user);
    p.left -= share;
    p.list.push({ user, name: socket.data.name, photo: socket.data.photo || '', coins: share, at: Date.now() });
    try {
      await addCoins(user, share);
      toRoom().emit('chat', { text: `🧧 ${socket.data.name} ने ${p.name} का Lucky Bag लूटा` });
      done(view());
    } catch (e) {
      console.error(e);
      done({ error: 'Coins नहीं जुड़े' });
    }
  });

  // 🎁 gift box
  socket.on('gifts', done => typeof done === 'function' && done(TABS));
  let lastBox = 0;
  socket.on('sendgift', async d => {
    const g = Object.hasOwn(TABS, d?.tab) && Number.isInteger(d.i) && TABS[d.tab][d.i];
    if (!inRoom() || !g || ![1, 10, 99].includes(d.qty) || Date.now() - lastBox < 500) return;
    lastBox = Date.now();
    const here = io.sockets.adapter.rooms.get(channel(room()));
    const to = d.to !== 'all' && here?.has(d.to) ? io.sockets.sockets.get(d.to)?.data : null;
    if (d.to !== 'all' && !to) return socket.emit('chat', { text: 'वह user room में नहीं है' });
    const seat = Object.keys(seats()).find(n => seats()[n].id === d.to);
    try {
      const have = await balance(socket.data.user);
      const cost = g[2] * d.qty;
      if (have < cost) return socket.emit('chat', { text: 'Wallet में coins कम हैं' });
      await db('SET', 'coins:' + socket.data.user, have - cost);
      socket.emit('wallet', have - cost);
      toRoom().emit('gifted', { icon: g[0], to: seat ?? 'all', label: g[1], price: g[2], qty: d.qty, from: socket.data.name, target: to ? to.name : '' });
      toRoom().emit('chat', { text: `${socket.data.name} ने ${to ? to.name : 'सबको'} ${g[0]} ${g[1]} ×${d.qty} भेजा` });
      addRocket(cost);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('gift', async i => {
    if (!inRoom() || !GIFTS[i] || Date.now() - lastGift < 500) return;
    lastGift = Date.now();
    try {
      const have = await balance(socket.data.user);
      if (have < GIFTS[i]) return socket.emit('chat', { text: 'Wallet में coins कम हैं' });
      await db('SET', 'coins:' + socket.data.user, have - GIFTS[i]);
    } catch (e) {
      return console.error(e);
    }
    addRocket(GIFTS[i]);
  });

  socket.on('disconnect', () => {
    if (!room()) return;
    freeSeat();
    sendSeats();
    toRoom().emit('left', socket.id);
    toRoom().emit('count', online(room()));
    if (!online(room())) delete allSeats[room()];
  });
});

server.listen(process.env.PORT || 3000);
