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
    if (cmd[0] === 'SET') memory.set(cmd[1], cmd[2]);
    return memory.get(cmd[1]) ?? null;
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
const sessionUser = s => (typeof s === 'string' ? db('GET', 'session:' + s) : null);

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));
app.use(express.json({ limit: '100kb' }));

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
    res.json({ session, ...profile, saved: DB_ON });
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

const ROOM = 'room1';
const seats = {};

io.on('connection', socket => {
  const inRoom = () => socket.rooms.has(ROOM);
  const sendSeats = () => io.to(ROOM).emit('seats', seats);
  const freeSeat = () => {
    for (const n in seats) if (seats[n].id === socket.id) delete seats[n];
  };

  let joining = false;
  socket.on('join', async data => {
    if (inRoom() || joining || !data) return;
    joining = true;
    let profile;
    try {
      const id = await sessionUser(data.session);
      profile = id && await getProfile(id);
    } catch (e) {
      console.error(e);
    }
    if (!profile) {
      joining = false;
      return socket.emit('authfail');
    }
    joining = false;
    if (!socket.connected) return;
    const peers = [...(io.sockets.adapter.rooms.get(ROOM) || [])];
    if (peers.length >= 9) return socket.emit('full');
    socket.data.name = profile.name;
    socket.data.photo = profile.photo;
    socket.join(ROOM);
    socket.emit('welcome', peers);
    sendSeats();
    io.to(ROOM).emit('count', peers.length + 1);
    io.to(ROOM).emit('chat', { text: socket.data.name + ' room में आए' });
  });

  socket.on('seat', n => {
    if (!inRoom() || !Number.isInteger(n) || n < 0 || n > 8 || seats[n]) return;
    freeSeat();
    seats[n] = { id: socket.id, name: socket.data.name, photo: socket.data.photo };
    sendSeats();
  });

  socket.on('signal', msg => {
    if (!inRoom() || !msg || !io.sockets.adapter.rooms.get(ROOM).has(msg.to)) return;
    io.to(msg.to).emit('signal', { from: socket.id, sdp: msg.sdp, candidate: msg.candidate });
  });

  socket.on('chat', text => {
    if (inRoom()) io.to(ROOM).emit('chat', { name: socket.data.name, text: String(text).slice(0, 300) });
  });

  socket.on('disconnect', () => {
    if (!socket.data.name) return;
    freeSeat();
    sendSeats();
    io.to(ROOM).emit('left', socket.id);
    io.to(ROOM).emit('count', io.sockets.adapter.rooms.get(ROOM)?.size || 0);
  });
});

server.listen(process.env.PORT || 3000);
io.on('connection', socket => {
  socket.on('react', i => {
    if (!socket.rooms.has(ROOM) || !Number.isInteger(i) || i < 0 || i > 9) return;
    const dice = 1 + Math.floor(Math.random() * 6);
    io.to(ROOM).emit('react', { id: socket.id, i, dice });
  });
});
