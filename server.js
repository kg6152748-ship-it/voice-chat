const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');

const CLIENT_ID = '301417008269-ok4vgbcqlmf5mhj88q6p04ki7a2k1phd.apps.googleusercontent.com';
const google = new OAuth2Client(CLIENT_ID);
const sessions = new Map(); // login के बाद की पहचान (reconnect के लिए)

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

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
    let session = data.session;
    let name = sessions.get(session);
    if (!name) {
      try {
        const ticket = await google.verifyIdToken({ idToken: String(data.token), audience: CLIENT_ID });
        const user = ticket.getPayload();
        name = String(data.name || user.given_name || user.name || 'Guest').slice(0, 20);
        session = crypto.randomUUID();
        sessions.set(session, name);
      } catch (e) {
        joining = false;
        return socket.emit('authfail');
      }
    }
    joining = false;
    if (!socket.connected) return;
    socket.emit('session', session);
    const peers = [...(io.sockets.adapter.rooms.get(ROOM) || [])];
    if (peers.length >= 9) return socket.emit('full');
    socket.data.name = name;
    socket.join(ROOM);
    socket.emit('welcome', peers);
    sendSeats();
    io.to(ROOM).emit('count', peers.length + 1);
    io.to(ROOM).emit('chat', { text: socket.data.name + ' room में आए' });
  });

  socket.on('seat', n => {
    if (!inRoom() || !Number.isInteger(n) || n < 0 || n > 8 || seats[n]) return;
    freeSeat();
    seats[n] = { id: socket.id, name: socket.data.name };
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
