const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

io.on('connection', socket => {
  socket.on('join', room => {
    const count = io.sockets.adapter.rooms.get(room)?.size || 0;
    if (count >= 2) return socket.emit('full');
    socket.join(room);
    socket.data.room = room;
    socket.to(room).emit('peer-joined');
  });

  socket.on('signal', data => {
    if (socket.data.room) socket.to(socket.data.room).emit('signal', data);
  });

  socket.on('disconnect', () => {
    if (socket.data.room) socket.to(socket.data.room).emit('peer-left');
  });
});

server.listen(process.env.PORT || 3000);
io.on('connection', socket => {
  socket.on('chat', text => {
    if (socket.data.room) socket.to(socket.data.room).emit('chat', String(text).slice(0, 500));
  });
});
