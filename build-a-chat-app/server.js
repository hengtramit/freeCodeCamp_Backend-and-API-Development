import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 3001;

// const http = require('http');
// const fs = require('fs');

function broadcast(wss, payload) {
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

const server = http.createServer((req, res) => {
  const filePath = path.join(import.meta.dirname, 'public', 'index.html');
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(content);
  });
});

const wss = new WebSocketServer({ server });

wss.on('connection', (socket, req) => {
  const username =
    new URL(req.url, 'http://localhost').searchParams.get('username') ||
    'Anonymous';

  broadcast(wss, {
    type: 'system',
    text: `${username} joined`,
  });

  socket.on('message', (rawData) => {
    const parsed = JSON.parse(rawData.toString());
    broadcast(wss, {
      type: 'chat',
      username: parsed.username ?? username,
      text: parsed.text,
    });
  });

  socket.on('close', () => {
    broadcast(wss, {
      type: 'system',
      text: `${username} left`,
    });
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});