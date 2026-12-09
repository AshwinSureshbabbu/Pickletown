'use strict';
/* Pickletown relay server: serves the game and pairs two browsers by a 4-letter room code.
   It never runs game logic; it only forwards messages between the two players in a room. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';          // no I or O, they look like 1 and 0
const MAX_ROOMS = 500;
const rooms = new Map();                             // code -> { host, guest }

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (url === '/' || url === '/index.html') {
    // look for the game in public/index.html first, then index.html next to this file
    const tryFiles = [path.join(PUBLIC, 'index.html'), path.join(__dirname, 'index.html')];
    const load = (i) => fs.readFile(tryFiles[i], (err, data) => {
      if (err) {
        if (i + 1 < tryFiles.length) { load(i + 1); return; }
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Game file missing: upload index.html to the GitHub repo (in the main folder or in a folder named public).');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
    load(0);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

function newCode() {
  for (let n = 0; n < 50; n++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

function leaveRoom(ws) {
  const r = ws.room;
  if (!r) return;
  ws.room = null;
  const other = r.host === ws ? r.guest : r.host;
  if (r.host === ws) r.host = null; else r.guest = null;
  if (other) { send(other, { t: 'left' }); other.room = null; }
  if (!r.host && !r.guest) rooms.delete(r.code);
  else if (!r.host) rooms.delete(r.code);          // host gone: the room is over
}

wss.on('connection', (ws) => {
  ws.alive = true; ws.room = null; ws.tokens = 400; ws.lastFill = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    const now = Date.now();                        // simple rate limit: 400 messages burst, 300 per second
    ws.tokens = Math.min(400, ws.tokens + (now - ws.lastFill) * 0.3); ws.lastFill = now;
    if (--ws.tokens < 0) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'create') {
      leaveRoom(ws);
      if (rooms.size >= MAX_ROOMS) { send(ws, { t: 'err', msg: 'The server is full. Try again in a minute.' }); return; }
      const code = newCode();
      if (!code) { send(ws, { t: 'err', msg: 'Could not make a room. Try again.' }); return; }
      const r = { code, host: ws, guest: null };
      rooms.set(code, r); ws.room = r;
      send(ws, { t: 'created', code });
    } else if (m.t === 'join') {
      leaveRoom(ws);
      const code = String(m.code || '').toUpperCase().slice(0, 4);
      const r = rooms.get(code);
      if (!r || !r.host) { send(ws, { t: 'err', msg: 'No room with that code.' }); return; }
      if (r.guest) { send(ws, { t: 'err', msg: 'That room is already full.' }); return; }
      r.guest = ws; ws.room = r;
      send(ws, { t: 'joined' });
      send(r.host, { t: 'peer' });
    } else if (m.t === 'relay') {
      const r = ws.room;
      if (!r || !r.host || !r.guest) return;
      send(r.host === ws ? r.guest : r.host, { t: 'relay', d: m.d });
    }
  });
  ws.on('close', () => leaveRoom(ws));
  ws.on('error', () => {});
});

setInterval(() => {                                // drop dead connections
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log('Pickletown running on port ' + PORT));
